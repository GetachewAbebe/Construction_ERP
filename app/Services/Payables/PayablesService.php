<?php

declare(strict_types=1);

namespace App\Services\Payables;

use App\Enums\PurchaseOrderStatus;
use App\Enums\SupplierInvoiceStatus;
use App\Models\InventoryItem;
use App\Models\PurchaseOrder;
use App\Models\PurchaseOrderItem;
use App\Models\SupplierCreditNote;
use App\Models\SupplierCreditNoteItem;
use App\Models\SupplierInvoice;
use App\Models\SupplierInvoiceItem;
use App\Models\SupplierPayment;
use App\Models\User;
use App\Services\Approvals\ApprovalException;
use App\Services\InventoryService;
use App\Services\Ledger\Ledger;
use App\Services\Ledger\Postings\PayablePostings;
use DateTimeInterface;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

/**
 * Supplier invoice lifecycle: three-way match on entry, independent approval
 * (posts the payable), payments (post cash out), and rejection (releases the
 * matched quantities so a corrected invoice can be entered).
 *
 * @phpstan-type InvoiceData array{purchase_order_id: int|string, vendor_invoice_no: string, invoice_date: string, due_date?: string|null, tax_rate?: float|int|string|null, withholding_rate?: float|int|string|null, notes?: string|null, items: array<int, array{purchase_order_item_id: int|string, quantity: float|int|string, unit_price: float|int|string}>}
 * @phpstan-type SupplierPaymentData array{amount: float|int|string, payment_date: string, payment_method: string, bank_name?: string|null, reference?: string|null, notes?: string|null}
 * @phpstan-type CreditNoteData array{type: string, credit_date: string, reason: string, vendor_credit_note_no?: string|null, subtotal?: float|int|string|null, items?: array<int, array{supplier_invoice_item_id: int|string, quantity: float|int|string}>}
 */
class PayablesService
{
    public function __construct(
        private readonly PayablePostings $payablePostings,
        private readonly InventoryService $stock,
    ) {}

    /**
     * Record a supplier invoice against a PO. Each line is matched against what was
     * received and not yet invoiced (quantity) and the PO price (tolerance). The matched
     * quantity is reserved immediately so two invoices cannot bill the same delivery.
     *
     * @param  InvoiceData  $data
     */
    public function createInvoice(array $data, User $submitter): SupplierInvoice
    {
        return DB::transaction(function () use ($data, $submitter) {
            /** @var PurchaseOrder $po */
            $po = PurchaseOrder::with('vendor')->lockForUpdate()->findOrFail((int) $data['purchase_order_id']);
            if (! in_array($po->status, PurchaseOrderStatus::invoiceable(), true)) {
                throw ValidationException::withMessages(['purchase_order_id' => "PO {$po->po_no} is {$po->status->label()} and cannot be invoiced."]);
            }

            $vendorInvoiceNo = trim($data['vendor_invoice_no']);
            $duplicate = SupplierInvoice::where('vendor_id', $po->vendor_id)
                ->whereRaw('LOWER(vendor_invoice_no) = ?', [mb_strtolower($vendorInvoiceNo)])
                ->where('status', '!=', SupplierInvoiceStatus::Rejected)
                ->first();
            if ($duplicate) {
                throw ValidationException::withMessages(['vendor_invoice_no' => "Invoice {$vendorInvoiceNo} from this supplier is already recorded as {$duplicate->invoice_no}."]);
            }

            $tolerance = (float) config('payables.price_tolerance_percent', 2);
            $lines = [];
            $subtotalCents = 0;
            $varianceCents = 0;

            foreach ($data['items'] as $i => $row) {
                $qty = round((float) $row['quantity'], 2);
                if ($qty <= 0) {
                    continue;
                }

                /** @var PurchaseOrderItem|null $poItem */
                $poItem = PurchaseOrderItem::where('purchase_order_id', $po->id)
                    ->whereKey((int) $row['purchase_order_item_id'])
                    ->lockForUpdate()
                    ->first();
                if (! $poItem) {
                    throw ValidationException::withMessages(["items.{$i}.purchase_order_item_id" => "Line does not belong to PO {$po->po_no}."]);
                }

                $invoiceable = $poItem->invoiceableQuantity();
                if ($qty > $invoiceable + 0.001) {
                    throw ValidationException::withMessages(["items.{$i}.quantity" => sprintf(
                        '%s: invoiced quantity %s exceeds received-but-not-invoiced quantity %s.',
                        $poItem->item_name, $this->num($qty), $this->num($invoiceable)
                    )]);
                }

                $poPrice = (float) $poItem->unit_price;
                $price = round((float) $row['unit_price'], 2);
                $allowed = round($poPrice * $tolerance / 100, 2);
                if (abs($price - $poPrice) > $allowed + 0.001) {
                    throw ValidationException::withMessages(["items.{$i}.unit_price" => sprintf(
                        '%s: invoice price %s differs from PO price %s by more than the %s%% tolerance.',
                        $poItem->item_name, number_format($price, 2), number_format($poPrice, 2), $this->num($tolerance)
                    )]);
                }

                $lineTotal = Ledger::toCents(round($qty * $price, 2));
                $subtotalCents += $lineTotal;
                $varianceCents += $lineTotal - Ledger::toCents(round($qty * $poPrice, 2));

                $poItem->update(['quantity_invoiced' => round((float) $poItem->quantity_invoiced + $qty, 2)]);

                $lines[] = [
                    'purchase_order_item_id' => $poItem->id,
                    'item_name' => $poItem->item_name,
                    'unit_of_measurement' => $poItem->unit_of_measurement,
                    'quantity' => $qty,
                    'po_unit_price' => $poPrice,
                    'unit_price' => $price,
                    'line_total' => $lineTotal / 100,
                ];
            }

            if ($lines === []) {
                throw ValidationException::withMessages(['items' => 'Enter a quantity for at least one received line.']);
            }

            $subtotal = $subtotalCents / 100;
            $taxRate = isset($data['tax_rate']) && $data['tax_rate'] !== '' ? (float) $data['tax_rate'] : (float) $po->tax_rate;
            $taxAmount = round($subtotal * $taxRate / 100, 2);
            $total = round($subtotal + $taxAmount, 2);
            $whtRate = isset($data['withholding_rate']) && $data['withholding_rate'] !== ''
                ? (float) $data['withholding_rate']
                : $this->defaultWithholdingRate($subtotal);
            $whtAmount = round($subtotal * $whtRate / 100, 2);
            $netPayable = round($total - $whtAmount, 2);

            $invoiceDate = Carbon::parse($data['invoice_date']);
            $dueDate = ! empty($data['due_date'])
                ? Carbon::parse($data['due_date'])
                : $invoiceDate->copy()->addDays($this->paymentDays($po->vendor->payment_terms ?? null));

            $invoice = SupplierInvoice::create([
                'invoice_no' => SupplierInvoice::nextNumber(),
                'vendor_invoice_no' => $vendorInvoiceNo,
                'vendor_id' => $po->vendor_id,
                'purchase_order_id' => $po->id,
                'project_id' => $po->project_id,
                'invoice_date' => $invoiceDate->toDateString(),
                'due_date' => $dueDate->toDateString(),
                'subtotal' => $subtotal,
                'tax_rate' => $taxRate,
                'tax_amount' => $taxAmount,
                'total_amount' => $total,
                'withholding_rate' => $whtRate,
                'withholding_amount' => $whtAmount,
                'net_payable' => $netPayable,
                'price_variance' => $varianceCents / 100,
                'amount_paid' => 0,
                'balance_due' => $netPayable,
                'status' => SupplierInvoiceStatus::PendingApproval,
                'submitted_by' => $submitter->id,
                'notes' => $data['notes'] ?? null,
            ]);

            foreach ($lines as $line) {
                SupplierInvoiceItem::create($line + ['supplier_invoice_id' => $invoice->id]);
            }

            return $invoice->load('items');
        });
    }

    public function approve(SupplierInvoice $invoice, User $approver): SupplierInvoice
    {
        return DB::transaction(function () use ($invoice, $approver) {
            $locked = $this->lockPending($invoice);

            Gate::forUser($approver)->authorize('approve', $locked);

            $locked->update([
                'status' => SupplierInvoiceStatus::Approved,
                'approved_by' => $approver->id,
                'approved_at' => now(),
            ]);

            $this->payablePostings->supplierInvoiceApproved($locked);

            return $locked;
        });
    }

    public function reject(SupplierInvoice $invoice, User $approver, string $reason): SupplierInvoice
    {
        return DB::transaction(function () use ($invoice, $approver, $reason) {
            $locked = $this->lockPending($invoice);
            Gate::forUser($approver)->authorize('reject', $locked);

            // Release the matched quantities so a corrected invoice can be entered.
            foreach ($locked->items as $item) {
                PurchaseOrderItem::whereKey($item->purchase_order_item_id)->lockForUpdate()->first()?->decrement('quantity_invoiced', (float) $item->quantity);
            }

            $locked->update(['status' => SupplierInvoiceStatus::Rejected, 'rejection_reason' => $reason]);

            return $locked;
        });
    }

    /**
     * @param  SupplierPaymentData  $data
     */
    public function recordPayment(SupplierInvoice $invoice, array $data, User $payer): SupplierPayment
    {
        return DB::transaction(function () use ($invoice, $data, $payer) {
            /** @var SupplierInvoice $locked */
            $locked = SupplierInvoice::whereKey($invoice->id)->lockForUpdate()->firstOrFail();

            if (! in_array($locked->status, SupplierInvoiceStatus::open(), true)) {
                throw new ApprovalException("Invoice {$locked->invoice_no} is {$locked->status->label()}; only approved, unpaid invoices can be paid.");
            }

            $amountCents = Ledger::toCents($data['amount']);
            $balanceCents = Ledger::toCents($locked->balance_due);
            if ($amountCents <= 0 || $amountCents > $balanceCents) {
                throw ValidationException::withMessages(['amount' => 'Payment must be between 0.01 and the balance due of '.number_format($balanceCents / 100, 2).'.']);
            }

            $payment = SupplierPayment::create([
                'payment_no' => SupplierPayment::nextNumber(),
                'supplier_invoice_id' => $locked->id,
                'vendor_id' => $locked->vendor_id,
                'payment_date' => $data['payment_date'],
                'amount' => $amountCents / 100,
                'payment_method' => $data['payment_method'],
                'bank_name' => $data['bank_name'] ?? null,
                'reference' => $data['reference'] ?? null,
                'paid_by' => $payer->id,
                'notes' => $data['notes'] ?? null,
            ]);

            $paidCents = Ledger::toCents($locked->amount_paid) + $amountCents;
            $remaining = $balanceCents - $amountCents;
            $locked->update([
                'amount_paid' => $paidCents / 100,
                'balance_due' => $remaining / 100,
                'status' => $remaining === 0 ? SupplierInvoiceStatus::Paid : SupplierInvoiceStatus::PartiallyPaid,
            ]);

            $this->payablePostings->supplierPaymentMade($payment);

            return $payment;
        });
    }

    /**
     * Credit note against an approved, not fully settled invoice. Reduces the supplier balance.
     *
     * price_adjustment: an allowance on price ({subtotal}).
     * goods_return:     goods sent back ({items: [{supplier_invoice_item_id, quantity}]}); stock leaves
     *                   the warehouse at moving-average cost and the PO line is reopened for a replacement.
     *
     * @param  CreditNoteData  $data
     */
    public function createCreditNote(SupplierInvoice $invoice, array $data, User $user): SupplierCreditNote
    {
        return DB::transaction(function () use ($invoice, $data, $user) {
            /** @var SupplierInvoice $locked */
            $locked = SupplierInvoice::with('items.purchaseOrderItem')->whereKey($invoice->id)->lockForUpdate()->firstOrFail();
            if (! in_array($locked->status, SupplierInvoiceStatus::open(), true)) {
                throw new ApprovalException("Invoice {$locked->invoice_no} is {$locked->status->label()}; credit notes apply to approved invoices with a balance due.");
            }
            if ($data['credit_date'] < $locked->invoice_date->toDateString()) {
                throw ValidationException::withMessages(['credit_date' => 'A credit note cannot be dated before the invoice.']);
            }

            $note = SupplierCreditNote::create([
                'credit_note_no' => SupplierCreditNote::nextNumber(),
                'vendor_credit_note_no' => $data['vendor_credit_note_no'] ?? null,
                'supplier_invoice_id' => $locked->id,
                'vendor_id' => $locked->vendor_id,
                'type' => $data['type'],
                'credit_date' => $data['credit_date'],
                'reason' => $data['reason'],
                'subtotal' => 0, 'tax_amount' => 0, 'withholding_amount' => 0, 'net_amount' => 0,
                'created_by' => $user->id,
            ]);

            $subtotalCents = 0;
            if ($data['type'] === SupplierCreditNote::TYPE_PRICE_ADJUSTMENT) {
                $subtotalCents = Ledger::toCents($data['subtotal'] ?? 0);
                if ($subtotalCents <= 0 || $subtotalCents > Ledger::toCents($locked->subtotal)) {
                    throw ValidationException::withMessages(['subtotal' => 'Allowance must be positive and not more than the invoice subtotal.']);
                }
            } else {
                foreach ($data['items'] ?? [] as $i => $row) {
                    $qty = round((float) $row['quantity'], 2);
                    if ($qty <= 0) {
                        continue;
                    }
                    $invItem = $locked->items->firstWhere('id', (int) $row['supplier_invoice_item_id']);
                    if (! $invItem) {
                        throw ValidationException::withMessages(["items.{$i}.supplier_invoice_item_id" => 'Line does not belong to this invoice.']);
                    }
                    $alreadyReturned = (float) SupplierCreditNoteItem::where('supplier_invoice_item_id', $invItem->id)->sum('quantity');
                    $returnable = round((float) $invItem->quantity - $alreadyReturned, 2);
                    if ($qty > $returnable + 0.001) {
                        throw ValidationException::withMessages(["items.{$i}.quantity" => "{$invItem->item_name}: only {$this->num($returnable)} can still be returned on this invoice."]);
                    }

                    $poItem = PurchaseOrderItem::whereKey($invItem->purchase_order_item_id)->lockForUpdate()->firstOrFail();
                    $stockValue = 0.0;
                    if ($poItem->inventory_item_id) {
                        $stockItem = InventoryItem::findOrFail($poItem->inventory_item_id);
                        $log = $this->stock->issue($stockItem, $qty, 'returned_to_supplier', "Returned to supplier ({$note->credit_note_no})", $note, $locked->project_id);
                        $stockValue = abs((float) $log->value);
                    }
                    // Reopen the PO line so a replacement can be received and invoiced.
                    $poItem->update([
                        'quantity_received' => round((float) $poItem->quantity_received - $qty, 2),
                        'quantity_invoiced' => round((float) $poItem->quantity_invoiced - $qty, 2),
                    ]);

                    $lineTotal = Ledger::toCents(round($qty * (float) $invItem->unit_price, 2));
                    $subtotalCents += $lineTotal;
                    SupplierCreditNoteItem::create([
                        'supplier_credit_note_id' => $note->id,
                        'supplier_invoice_item_id' => $invItem->id,
                        'quantity' => $qty,
                        'unit_price' => (float) $invItem->unit_price,
                        'line_total' => $lineTotal / 100,
                        'stock_value' => $stockValue,
                    ]);
                }
                if ($subtotalCents === 0) {
                    throw ValidationException::withMessages(['items' => 'Enter a returned quantity for at least one line.']);
                }
                $po = $locked->purchaseOrder;
                if ($po && $po->status === PurchaseOrderStatus::Received) {
                    $po->update(['status' => PurchaseOrderStatus::PartiallyReceived]);
                }
            }

            $subtotal = $subtotalCents / 100;
            $tax = round($subtotal * (float) $locked->tax_rate / 100, 2);
            $wht = round($subtotal * (float) $locked->withholding_rate / 100, 2);
            $net = round($subtotal + $tax - $wht, 2);
            if (Ledger::toCents($net) > Ledger::toCents($locked->balance_due)) {
                throw ValidationException::withMessages(['subtotal' => 'Credit of '.number_format($net, 2).' exceeds the balance still due on the invoice ('.number_format((float) $locked->balance_due, 2).').']);
            }

            $note->update(['subtotal' => $subtotal, 'tax_amount' => $tax, 'withholding_amount' => $wht, 'net_amount' => $net]);

            $balance = Ledger::toCents($locked->balance_due) - Ledger::toCents($net);
            $locked->update([
                'credited_amount' => round((float) $locked->credited_amount + $net, 2),
                'balance_due' => $balance / 100,
                'status' => $balance === 0 ? SupplierInvoiceStatus::Paid : $locked->status,
            ]);

            $this->payablePostings->supplierCreditNoted($note);

            return $note;
        });
    }

    /**
     * Open payables per vendor in aging buckets by days past due.
     *
     * @return array{rows: list<array{vendor_id: int, vendor: string, current: float, d1_30: float, d31_60: float, d61_90: float, d90_plus: float, total: float}>, totals: array{current: float, d1_30: float, d31_60: float, d61_90: float, d90_plus: float, total: float}}
     */
    public function aging(DateTimeInterface|string|null $asOf = null): array
    {
        $date = Carbon::parse($asOf ?? now())->startOfDay();
        $buckets = ['current', 'd1_30', 'd31_60', 'd61_90', 'd90_plus'];
        $rows = [];
        $totals = array_fill_keys([...$buckets, 'total'], 0);

        $invoices = SupplierInvoice::with('vendor:id,name')
            ->whereIn('status', SupplierInvoiceStatus::open())
            ->get();

        foreach ($invoices as $invoice) {
            $days = (int) $invoice->due_date->copy()->startOfDay()->diffInDays($date, false);
            $bucket = match (true) {
                $days <= 0 => 'current',
                $days <= 30 => 'd1_30',
                $days <= 60 => 'd31_60',
                $days <= 90 => 'd61_90',
                default => 'd90_plus',
            };
            $cents = Ledger::toCents($invoice->balance_due);

            $rows[$invoice->vendor_id] ??= ['vendor_id' => $invoice->vendor_id, 'vendor' => $invoice->vendor->name ?? '—'] + array_fill_keys([...$buckets, 'total'], 0);
            $rows[$invoice->vendor_id][$bucket] += $cents;
            $rows[$invoice->vendor_id]['total'] += $cents;
            $totals[$bucket] += $cents;
            $totals['total'] += $cents;
        }

        $toMoney = function (array $r) use ($buckets): array {
            foreach ([...$buckets, 'total'] as $k) {
                $r[$k] = $r[$k] / 100;
            }

            return $r;
        };

        $rows = array_values(array_map($toMoney, $rows));
        usort($rows, fn (array $a, array $b) => $b['total'] <=> $a['total']);

        /** @var list<array{vendor_id: int, vendor: string, current: float, d1_30: float, d31_60: float, d61_90: float, d90_plus: float, total: float}> $rows */
        /** @var array{current: float, d1_30: float, d31_60: float, d61_90: float, d90_plus: float, total: float} $totalsMoney */
        $totalsMoney = $toMoney($totals);

        return ['rows' => $rows, 'totals' => $totalsMoney];
    }

    public function defaultWithholdingRate(float $subtotal): float
    {
        return $subtotal >= (float) config('payables.withholding_threshold', 10000)
            ? (float) config('payables.withholding_rate', 2)
            : 0.0;
    }

    /**
     * Days from vendor terms such as "30 Days Net"; falls back to the configured default.
     */
    public function paymentDays(?string $terms): int
    {
        if ($terms && preg_match('/(\d{1,3})/', $terms, $m)) {
            return (int) $m[1];
        }
        if ($terms && preg_match('/\b(cod|cash on delivery|immediate|advance)\b/i', $terms)) {
            return 0;
        }

        return (int) config('payables.default_payment_days', 30);
    }

    private function lockPending(SupplierInvoice $invoice): SupplierInvoice
    {
        /** @var SupplierInvoice $locked */
        $locked = SupplierInvoice::with('items')->whereKey($invoice->id)->lockForUpdate()->firstOrFail();
        if ($locked->status !== SupplierInvoiceStatus::PendingApproval) {
            throw new ApprovalException("Invoice {$locked->invoice_no} is {$locked->status->label()} and is not awaiting approval.");
        }

        return $locked;
    }

    private function num(float $v): string
    {
        return rtrim(rtrim(number_format($v, 2, '.', ','), '0'), '.');
    }
}
