<?php

declare(strict_types=1);

namespace Tests\Feature\Finance;

use App\Models\InventoryItem;
use App\Models\JournalEntry;
use App\Models\Project;
use App\Models\PurchaseOrder;
use App\Models\PurchaseOrderItem;
use App\Models\SupplierInvoice;
use App\Models\User;
use App\Models\Vendor;
use App\Services\Ledger\LedgerReports;
use App\Services\Payables\PayablesService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Spatie\Permission\Models\Role;
use Symfony\Component\HttpFoundation\Response;
use Tests\TestCase;

class AccountsPayableTest extends TestCase
{
    use RefreshDatabase;

    private User $storekeeper;

    private User $clerk;

    private User $approver;

    private PurchaseOrder $po;

    private PurchaseOrderItem $line;

    protected function setUp(): void
    {
        parent::setUp();

        foreach (['Administrator', 'FinancialManager'] as $role) {
            Role::firstOrCreate(['name' => $role, 'guard_name' => 'web']);
        }
        $this->storekeeper = $this->userWithRole('Administrator');
        $this->clerk = $this->userWithRole('FinancialManager');
        $this->approver = $this->userWithRole('FinancialManager');

        $project = Project::create(['name' => 'Bole Tower', 'budget' => 5_000_000, 'status' => 'in_progress']);
        $vendor = Vendor::create(['name' => 'Mugher Cement', 'code' => 'MUG', 'is_active' => true, 'payment_terms' => '30 Days Net']);
        $cement = InventoryItem::create(['item_no' => 'CEM', 'name' => 'Cement', 'unit_of_measurement' => 'bags', 'quantity' => 0, 'status' => 'in_stock']);

        // PO for 100 bags @ 1,200; 60 bags delivered.
        $this->actingAs($this->storekeeper)->post(route('inventory.purchase-orders.store'), [
            'vendor_id' => $vendor->id, 'project_id' => $project->id, 'order_date' => now()->toDateString(), 'tax_rate' => 15,
            'items' => [['inventory_item_id' => $cement->id, 'item_name' => 'Cement', 'unit_of_measurement' => 'bags', 'quantity' => 100, 'unit_price' => 1200]],
        ]);
        $this->po = PurchaseOrder::firstOrFail();
        $this->line = PurchaseOrderItem::where('purchase_order_id', $this->po->id)->firstOrFail();

        $this->actingAs($this->storekeeper)->post(route('inventory.goods-receiving.store'), [
            'purchase_order_id' => $this->po->id, 'received_date' => now()->toDateString(),
            'items' => [['purchase_order_item_id' => $this->line->id, 'inventory_item_id' => $cement->id, 'item_name' => 'Cement', 'unit_of_measurement' => 'bags', 'quantity_delivered' => 60, 'quantity_accepted' => 60]],
        ])->assertSessionHasNoErrors();
    }

    private function userWithRole(string $role): User
    {
        $user = User::factory()->create(['role' => $role]);
        $user->assignRole($role);

        return $user;
    }

    /**
     * @param  array<string, mixed>  $overrides
     * @return TestResponse<Response>
     */
    private function submitInvoice(float $qty, float $price, string $number = 'INV-77', array $overrides = []): TestResponse
    {
        return $this->actingAs($this->clerk)->post(route('finance.payables.store'), array_merge([
            'purchase_order_id' => $this->po->id,
            'vendor_invoice_no' => $number,
            'invoice_date' => now()->toDateString(),
            'items' => [['purchase_order_item_id' => $this->line->id, 'quantity' => $qty, 'unit_price' => $price]],
        ], $overrides));
    }

    /**
     * @return array<array-key, array{0: float, 1: float}>
     */
    private function lines(JournalEntry $entry): array
    {
        return $entry->lines()->with('account')->get()
            ->mapWithKeys(fn ($l) => [$l->account->code => [(float) $l->debit, (float) $l->credit]])->all();
    }

    public function test_full_cycle_match_approve_and_pay_clears_grni_and_payable(): void
    {
        $this->submitInvoice(60, 1210)->assertSessionHasNoErrors(); // +0.83% within 2% tolerance

        $invoice = SupplierInvoice::firstOrFail();
        $this->assertSame('pending_approval', $invoice->status->value);
        $this->assertEquals(72_600.00, (float) $invoice->subtotal);
        $this->assertEquals(10_890.00, (float) $invoice->tax_amount);
        $this->assertEquals(1_452.00, (float) $invoice->withholding_amount);   // 2% of subtotal (>= 10,000)
        $this->assertEquals(82_038.00, (float) $invoice->net_payable);         // 83,490 - 1,452
        $this->assertSame(now()->addDays(30)->toDateString(), $invoice->due_date->toDateString());
        $this->assertEquals(60, (float) PurchaseOrderItem::findOrFail($this->line->id)->quantity_invoiced);
        $this->assertSame(1, JournalEntry::count(), 'Only the GRN is posted until the invoice is approved.');

        // The clerk who entered it cannot approve it.
        $this->actingAs($this->clerk)->post(route('finance.payables.approve', $invoice))->assertSessionHas('error');

        $this->actingAs($this->approver)->post(route('finance.payables.approve', $invoice))->assertSessionHas('success');
        $entry = JournalEntry::where('source_type', SupplierInvoice::class)->firstOrFail();
        $this->assertEquals([
            '2120' => [72_000.0, 0.0],  // clears goods received not invoiced
            '5150' => [600.0, 0.0],     // 60 x 10 ETB price variance
            '1400' => [10_890.0, 0.0],  // VAT input
            '2100' => [0.0, 82_038.0],  // owed to supplier
            '2210' => [0.0, 1_452.0],   // withholding tax to remit
        ], $this->lines($entry));

        $reports = app(LedgerReports::class);
        $this->assertSame(0.0, $reports->accountBalance('goods_received_not_invoiced'));
        $this->assertSame(82_038.0, $reports->accountBalance('accounts_payable'));

        // Partial then final payment.
        $this->actingAs($this->clerk)->post(route('finance.payables.payments.store', $invoice), [
            'amount' => 50_000, 'payment_date' => now()->toDateString(), 'payment_method' => 'Bank Transfer', 'bank_name' => 'CBE',
        ])->assertSessionHas('success');
        $this->assertSame('partially_paid', SupplierInvoice::findOrFail($invoice->id)->status->value);

        // Overpayment refused.
        $this->actingAs($this->clerk)->post(route('finance.payables.payments.store', $invoice), [
            'amount' => 40_000, 'payment_date' => now()->toDateString(), 'payment_method' => 'Bank Transfer',
        ])->assertSessionHasErrors('amount');

        $this->actingAs($this->clerk)->post(route('finance.payables.payments.store', $invoice), [
            'amount' => 32_038, 'payment_date' => now()->toDateString(), 'payment_method' => 'CPO',
        ])->assertSessionHas('success');

        $invoice = SupplierInvoice::findOrFail($invoice->id);
        $this->assertSame('paid', $invoice->status->value);
        $this->assertEquals(0, (float) $invoice->balance_due);
        $this->assertSame(0.0, $reports->accountBalance('accounts_payable'));
        $this->assertSame(-82_038.0, $reports->accountBalance('bank'));
        $this->assertTrue($reports->trialBalance()['balanced']);
    }

    public function test_cannot_invoice_more_than_received(): void
    {
        $this->submitInvoice(61, 1200)->assertSessionHasErrors('items.0.quantity');
        $this->assertSame(0, SupplierInvoice::count());

        // Two invoices cannot bill the same delivery.
        $this->submitInvoice(40, 1200, 'INV-A')->assertSessionHasNoErrors();
        $this->submitInvoice(30, 1200, 'INV-B')->assertSessionHasErrors('items.0.quantity');
        $this->submitInvoice(20, 1200, 'INV-C')->assertSessionHasNoErrors();
    }

    public function test_price_outside_tolerance_is_refused(): void
    {
        $this->submitInvoice(60, 1250)->assertSessionHasErrors('items.0.unit_price'); // +4.2%
        $this->assertSame(0, SupplierInvoice::count());
    }

    public function test_duplicate_supplier_invoice_number_is_refused(): void
    {
        $this->submitInvoice(10, 1200, 'INV-900')->assertSessionHasNoErrors();
        $this->submitInvoice(10, 1200, 'inv-900')->assertSessionHasErrors('vendor_invoice_no');
    }

    public function test_rejection_releases_quantities_and_number_for_a_corrected_invoice(): void
    {
        $this->submitInvoice(60, 1200, 'INV-5')->assertSessionHasNoErrors();
        $invoice = SupplierInvoice::firstOrFail();

        $this->actingAs($this->approver)->post(route('finance.payables.reject', $invoice), ['rejection_reason' => 'Wrong TIN on invoice'])
            ->assertSessionHas('success');

        $this->assertSame('rejected', SupplierInvoice::findOrFail($invoice->id)->status->value);
        $this->assertEquals(0, (float) PurchaseOrderItem::findOrFail($this->line->id)->quantity_invoiced);

        $this->submitInvoice(60, 1200, 'INV-5')->assertSessionHasNoErrors();
        $this->assertSame(2, SupplierInvoice::count());
    }

    public function test_unapproved_invoices_cannot_be_paid(): void
    {
        $this->submitInvoice(10, 1200)->assertSessionHasNoErrors();
        $invoice = SupplierInvoice::firstOrFail();

        $this->actingAs($this->clerk)->post(route('finance.payables.payments.store', $invoice), [
            'amount' => 100, 'payment_date' => now()->toDateString(), 'payment_method' => 'Cash',
        ])->assertSessionHas('error');
    }

    public function test_withholding_only_applies_at_or_above_threshold(): void
    {
        $service = app(PayablesService::class);
        $this->assertSame(0.0, $service->defaultWithholdingRate(9_999.99));
        $this->assertSame(2.0, $service->defaultWithholdingRate(10_000));

        $this->assertSame(45, $service->paymentDays('45 days after delivery'));
        $this->assertSame(0, $service->paymentDays('Cash on delivery'));
        $this->assertSame(30, $service->paymentDays(null));
    }

    public function test_aging_buckets_by_days_past_due(): void
    {
        $this->submitInvoice(10, 1200, 'OLD', ['invoice_date' => now()->subDays(75)->toDateString(), 'due_date' => now()->subDays(45)->toDateString()]);
        $this->submitInvoice(10, 1200, 'NEW', ['invoice_date' => now()->toDateString()]);
        foreach (SupplierInvoice::all() as $invoice) {
            $this->actingAs($this->approver)->post(route('finance.payables.approve', $invoice));
        }

        $report = app(PayablesService::class)->aging();
        $this->assertCount(1, $report['rows']);
        // Each: 12,000 + 15% VAT - 2% WHT = 13,560
        $this->assertEquals(13_560.0, $report['totals']['d31_60']);
        $this->assertEquals(13_560.0, $report['totals']['current']);
        $this->assertEquals(27_120.0, $report['totals']['total']);
    }

    public function test_payables_pages_render(): void
    {
        $this->submitInvoice(10, 1200)->assertSessionHasNoErrors();
        $invoice = SupplierInvoice::firstOrFail();
        $this->actingAs($this->approver);

        $this->get(route('finance.payables.index'))->assertOk()->assertInertia(fn ($p) => $p->component('Finance/Payables/Index'));
        $this->get(route('finance.payables.create'))->assertOk()->assertInertia(fn ($p) => $p->component('Finance/Payables/Create')->has('orders', 1));
        $this->get(route('finance.payables.show', $invoice))->assertOk()->assertInertia(fn ($p) => $p->component('Finance/Payables/Show')->where('canApprove', true));
        $this->get(route('finance.payables.aging'))->assertOk()->assertInertia(fn ($p) => $p->component('Finance/Payables/Aging'));
    }
}
