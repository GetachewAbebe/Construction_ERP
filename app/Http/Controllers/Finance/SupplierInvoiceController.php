<?php

declare(strict_types=1);

namespace App\Http\Controllers\Finance;

use App\Enums\SupplierInvoiceStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Finance\PaySupplierInvoiceRequest;
use App\Http\Requests\Finance\StoreSupplierCreditNoteRequest;
use App\Http\Requests\Finance\StoreSupplierInvoiceRequest;
use App\Http\Requests\RejectRequest;
use App\Models\PurchaseOrder;
use App\Models\PurchaseOrderItem;
use App\Models\SupplierInvoice;
use App\Models\User;
use App\Models\Vendor;
use App\Services\Payables\PayablesService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class SupplierInvoiceController extends Controller
{
    public function __construct(private readonly PayablesService $payables) {}

    public function index(Request $request): Response
    {
        $validated = $request->validate([
            'q' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', 'string', 'max:30'],
            'vendor_id' => ['nullable', 'integer', 'exists:vendors,id'],
        ]);

        $invoices = SupplierInvoice::with(['vendor:id,name', 'purchaseOrder:id,po_no'])
            ->when($validated['q'] ?? null, fn ($q, string $s) => $q->where(fn ($w) => $w
                ->where('invoice_no', 'ilike', "%{$s}%")
                ->orWhere('vendor_invoice_no', 'ilike', "%{$s}%")))
            ->when($validated['status'] ?? null, function ($q, string $status) {
                $status === 'overdue'
                    ? $q->whereIn('status', SupplierInvoiceStatus::open())->whereDate('due_date', '<', now()->toDateString())
                    : $q->where('status', $status);
            })
            ->when($validated['vendor_id'] ?? null, fn ($q, $id) => $q->where('vendor_id', $id))
            ->orderByDesc('invoice_date')
            ->orderByDesc('id')
            ->paginate(20)
            ->withQueryString();

        $open = SupplierInvoice::whereIn('status', SupplierInvoiceStatus::open());

        return Inertia::render('Finance/Payables/Index', [
            'invoices' => $invoices,
            'filters' => $validated,
            'vendors' => Vendor::orderBy('name')->get(['id', 'name']),
            'stats' => [
                'outstanding' => (float) (clone $open)->sum('balance_due'),
                'overdue' => (float) (clone $open)->whereDate('due_date', '<', now()->toDateString())->sum('balance_due'),
                'due_7_days' => (float) (clone $open)->whereBetween('due_date', [now()->toDateString(), now()->addDays(7)->toDateString()])->sum('balance_due'),
                'pending_approval' => SupplierInvoice::where('status', SupplierInvoiceStatus::PendingApproval)->count(),
            ],
        ]);
    }

    public function create(Request $request): Response
    {
        // POs with goods received but not yet fully invoiced.
        $orders = PurchaseOrder::with(['vendor:id,name,payment_terms', 'project:id,name', 'items'])
            ->whereIn('status', ['issued', 'partially_received', 'received'])
            ->whereHas('items', fn ($q) => $q->whereColumn('quantity_received', '>', 'quantity_invoiced'))
            ->orderByDesc('order_date')
            ->limit(200)
            ->get()
            ->map(fn (PurchaseOrder $po) => [
                'id' => $po->id,
                'po_no' => $po->po_no,
                'order_date' => $po->order_date,
                'tax_rate' => (float) $po->tax_rate,
                'vendor' => $po->vendor,
                'project' => $po->project,
                'payment_days' => $this->payables->paymentDays($po->vendor->payment_terms ?? null),
                'items' => $po->items
                    ->filter(fn (PurchaseOrderItem $i) => $i->invoiceableQuantity() > 0)
                    ->map(fn (PurchaseOrderItem $i) => [
                        'id' => $i->id,
                        'item_name' => $i->item_name,
                        'unit_of_measurement' => $i->unit_of_measurement,
                        'unit_price' => (float) $i->unit_price,
                        'invoiceable_quantity' => $i->invoiceableQuantity(),
                    ])->values(),
            ]);

        return Inertia::render('Finance/Payables/Create', [
            'orders' => $orders,
            'selectedOrderId' => $request->integer('purchase_order_id') ?: null,
            'config' => [
                'price_tolerance_percent' => (float) config('payables.price_tolerance_percent'),
                'withholding_rate' => (float) config('payables.withholding_rate'),
                'withholding_threshold' => (float) config('payables.withholding_threshold'),
            ],
        ]);
    }

    public function store(StoreSupplierInvoiceRequest $request): RedirectResponse
    {
        $validated = $request->payload();

        /** @var User $user */
        $user = Auth::user();
        $invoice = $this->payables->createInvoice($validated, $user);

        return redirect()->route('finance.payables.show', $invoice)
            ->with('success', "Supplier invoice {$invoice->invoice_no} matched and sent for approval.");
    }

    public function show(SupplierInvoice $invoice): Response
    {
        $invoice->load([
            'vendor', 'project:id,name', 'purchaseOrder:id,po_no,status,total_amount',
            'items', 'payments.payer:id,first_name,last_name', 'creditNotes.items',
            'submitter:id,first_name,last_name', 'approver:id,first_name,last_name',
        ]);

        return Inertia::render('Finance/Payables/Show', [
            'invoice' => $invoice,
            'overdue' => $invoice->isOverdue(),
            'canApprove' => $invoice->status === SupplierInvoiceStatus::PendingApproval
                && Gate::allows('approve', $invoice),
            'canPay' => in_array($invoice->status, SupplierInvoiceStatus::open(), true),
        ]);
    }

    public function approve(SupplierInvoice $invoice): RedirectResponse
    {
        /** @var User $user */
        $user = Auth::user();
        $this->payables->approve($invoice, $user);

        return back()->with('success', "Invoice {$invoice->invoice_no} approved and posted to accounts payable.");
    }

    public function reject(RejectRequest $request, SupplierInvoice $invoice): RedirectResponse
    {
        $validated = $request->validated();

        /** @var User $user */
        $user = Auth::user();
        $this->payables->reject($invoice, $user, $validated['rejection_reason']);

        return back()->with('success', "Invoice {$invoice->invoice_no} rejected; its quantities can be invoiced again.");
    }

    public function storePayment(PaySupplierInvoiceRequest $request, SupplierInvoice $invoice): RedirectResponse
    {
        $validated = $request->payload();

        /** @var User $user */
        $user = Auth::user();
        $payment = $this->payables->recordPayment($invoice, $validated, $user);

        return back()->with('success', "Payment {$payment->payment_no} of ".number_format((float) $payment->amount, 2).' ETB recorded.');
    }

    public function storeCreditNote(StoreSupplierCreditNoteRequest $request, SupplierInvoice $invoice): RedirectResponse
    {
        $validated = $request->payload();

        /** @var User $user */
        $user = Auth::user();
        $note = $this->payables->createCreditNote($invoice, $validated, $user);

        return back()->with('success', "Credit note {$note->credit_note_no} recorded: balance reduced by ".number_format((float) $note->net_amount, 2).' ETB.');
    }

    public function aging(Request $request): Response
    {
        $asOf = Carbon::parse($request->validate(['as_of' => ['nullable', 'date']])['as_of'] ?? now())->toDateString();

        return Inertia::render('Finance/Payables/Aging', [
            'report' => $this->payables->aging($asOf),
            'asOf' => $asOf,
        ]);
    }
}
