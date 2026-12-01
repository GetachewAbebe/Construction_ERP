<?php

declare(strict_types=1);

namespace App\Services\Ledger\Postings;

use App\Models\GoodsReceivingNote;
use App\Models\GoodsReceivingNoteItem;
use App\Models\JournalEntry;
use App\Models\SupplierCreditNote;
use App\Models\SupplierInvoice;
use App\Models\SupplierPayment;
use App\Services\Ledger\Ledger;

/** Goods received from suppliers, their invoices, credit notes and payments. */
class PayablePostings extends Posting
{
    /**
     * Goods receipt against a PO, valued at PO unit price.
     *
     *   Dr  inventory (stocked items) or materials cost (direct-to-site, non-stock)
     *   Cr  goods received not invoiced (cleared when the supplier invoice is booked)
     */
    public function goodsReceived(GoodsReceivingNote $grn): ?JournalEntry
    {
        $grn->loadMissing('items.purchaseOrderItem', 'purchaseOrder');

        $lines = [];
        $total = 0.0;
        /** @var GoodsReceivingNoteItem $item */
        foreach ($grn->items as $item) {
            $unitPrice = (float) ($item->purchaseOrderItem->unit_price ?? 0);
            $value = round((float) $item->quantity_accepted * $unitPrice, 2);
            if ($value <= 0) {
                continue;
            }

            $total += $value;
            $lines[] = [
                'account' => $item->inventory_item_id ? 'inventory' : 'materials_cost',
                // Stock is not project cost until issued; direct-to-site lines are.
                'cost_code_id' => $item->inventory_item_id ? null : $grn->purchaseOrder?->project_cost_code_id,
                'debit' => $value,
                'memo' => "{$item->item_name}: {$item->quantity_accepted} {$item->unit_of_measurement} @ ".number_format($unitPrice, 2),
            ];
        }

        if ($total <= 0) {
            return null;
        }

        $lines[] = [
            'account' => 'goods_received_not_invoiced',
            'credit' => round($total, 2),
            'memo' => 'PO '.($grn->purchaseOrder->po_no ?? ''),
        ];

        return $this->ledger->post(
            $grn->received_date ?? now(),
            "Goods receipt {$grn->grn_no}",
            $lines,
            $grn,
            self::EVENT_RECEIVED,
            $grn->project_id,
            $grn->received_by,
        );
    }

    /**
     * Supplier invoice approved after three-way match.
     *
     *   Dr  goods received not invoiced   (reverses the accrual made at goods receipt, at PO price)
     *   Dr/Cr purchase price variance     (invoice price vs PO price, within tolerance)
     *   Dr  VAT input recoverable
     *   Cr  accounts payable              (net amount payable to the supplier)
     *   Cr  withholding tax payable       (withheld and remitted to the tax authority)
     */
    public function supplierInvoiceApproved(SupplierInvoice $invoice): ?JournalEntry
    {
        $invoice->loadMissing('items', 'vendor', 'purchaseOrder');

        $accrued = 0;
        $variance = 0;
        foreach ($invoice->items as $item) {
            $lineAccrued = Ledger::toCents(round((float) $item->quantity * (float) $item->po_unit_price, 2));
            $accrued += $lineAccrued;
            $variance += Ledger::toCents($item->line_total) - $lineAccrued;
        }

        if ($accrued + $variance <= 0) {
            return null;
        }

        $vendor = $invoice->vendor->name ?? 'Supplier';
        $ref = "{$invoice->invoice_no} / {$vendor} inv. {$invoice->vendor_invoice_no}";

        return $this->ledger->post(
            $invoice->invoice_date,
            "Supplier invoice {$ref}",
            [
                ['account' => 'goods_received_not_invoiced', 'debit' => $accrued / 100, 'memo' => 'Received goods billed'],
                ['account' => 'purchase_price_variance', 'debit' => max($variance, 0) / 100, 'credit' => max(-$variance, 0) / 100, 'memo' => 'Invoice vs PO price', 'cost_code_id' => $invoice->purchaseOrder?->project_cost_code_id],
                ['account' => 'vat_input', 'debit' => (float) $invoice->tax_amount, 'memo' => "VAT {$invoice->tax_rate}%"],
                ['account' => 'accounts_payable', 'credit' => (float) $invoice->net_payable, 'memo' => $vendor],
                ['account' => 'withholding_tax', 'credit' => (float) $invoice->withholding_amount, 'memo' => "WHT {$invoice->withholding_rate}%"],
            ],
            $invoice,
            self::EVENT_APPROVED,
            $invoice->project_id,
            $invoice->approved_by,
        );
    }

    /**
     * Supplier credit note (price allowance or goods returned to supplier).
     *
     *   Dr  accounts payable              (net reduction of what we owe)
     *   Dr  withholding tax payable       (WHT no longer due on the credited amount)
     *   Cr  VAT input                     (VAT reclaimable falls)
     *   Cr  inventory                     (returned stock, at moving-average cost)
     *   Cr  materials cost                (returned non-stock goods)
     *   Cr/Dr purchase price variance     (allowance, or invoice price vs stock cost on returns)
     */
    public function supplierCreditNoted(SupplierCreditNote $note): ?JournalEntry
    {
        $note->loadMissing('items.invoiceItem.purchaseOrderItem', 'invoice.purchaseOrder', 'invoice.vendor');
        $invoice = $note->invoice;
        $costCode = $invoice->purchaseOrder?->project_cost_code_id;

        $stockCents = 0;
        $nonStockCents = 0;
        $varianceCents = Ledger::toCents($note->subtotal);
        if ($note->type === SupplierCreditNote::TYPE_GOODS_RETURN) {
            $varianceCents = 0;
            foreach ($note->items as $item) {
                $isStock = (bool) $item->invoiceItem->purchaseOrderItem?->inventory_item_id;
                if ($isStock) {
                    $stockCents += Ledger::toCents($item->stock_value);
                    $varianceCents += Ledger::toCents($item->line_total) - Ledger::toCents($item->stock_value);
                } else {
                    $nonStockCents += Ledger::toCents($item->line_total);
                }
            }
        }

        $vendor = $invoice->vendor->name ?? 'Supplier';

        return $this->ledger->post(
            $note->credit_date,
            "Supplier credit note {$note->credit_note_no} ({$vendor}, invoice {$invoice->invoice_no})",
            [
                ['account' => 'accounts_payable', 'debit' => (float) $note->net_amount, 'memo' => $vendor],
                ['account' => 'withholding_tax', 'debit' => (float) $note->withholding_amount, 'memo' => 'WHT on credited amount'],
                ['account' => 'vat_input', 'credit' => (float) $note->tax_amount, 'memo' => 'VAT on credited amount'],
                ['account' => 'inventory', 'credit' => $stockCents / 100, 'memo' => 'Goods returned to supplier'],
                ['account' => 'materials_cost', 'credit' => $nonStockCents / 100, 'memo' => 'Goods returned to supplier', 'cost_code_id' => $costCode],
                ['account' => 'purchase_price_variance', 'debit' => max(-$varianceCents, 0) / 100, 'credit' => max($varianceCents, 0) / 100, 'memo' => $note->reason, 'cost_code_id' => $costCode],
            ],
            $note,
            'credited',
            $invoice->project_id,
            $note->created_by,
        );
    }

    /**
     * Payment to a supplier.
     *
     *   Dr  accounts payable
     *   Cr  cash / bank
     */
    public function supplierPaymentMade(SupplierPayment $payment): ?JournalEntry
    {
        $amount = (float) $payment->amount;
        if ($amount <= 0) {
            return null;
        }

        $payment->loadMissing('invoice.vendor');
        $invoice = $payment->invoice;
        $vendor = $invoice?->vendor->name ?? 'Supplier';

        return $this->ledger->post(
            $payment->payment_date,
            "Supplier payment {$payment->payment_no} to {$vendor} for ".($invoice->invoice_no ?? ''),
            [
                ['account' => 'accounts_payable', 'debit' => $amount, 'memo' => $vendor],
                ['account' => $this->cashOrBank($payment->payment_method), 'credit' => $amount, 'memo' => trim("{$payment->payment_method} {$payment->bank_name} {$payment->reference}")],
            ],
            $payment,
            self::EVENT_PAID,
            $invoice?->project_id,
            $payment->paid_by,
        );
    }
}
