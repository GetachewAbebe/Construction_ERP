<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\InventoryItem;
use App\Models\MaterialIssue;
use App\Models\Project;
use App\Models\PurchaseOrder;
use App\Models\PurchaseOrderItem;
use App\Models\SupplierInvoice;
use App\Models\User;
use App\Models\Vendor;
use App\Models\Warehouse;
use App\Services\Ledger\LedgerReports;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class ReturnsAndCreditNotesTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private User $finance;

    private Project $project;

    private InventoryItem $cement;

    private LedgerReports $reports;

    protected function setUp(): void
    {
        parent::setUp();

        foreach (['Administrator', 'FinancialManager'] as $role) {
            Role::firstOrCreate(['name' => $role, 'guard_name' => 'web']);
        }
        $this->admin = User::factory()->create(['role' => 'Administrator']);
        $this->admin->assignRole('Administrator');
        $this->finance = User::factory()->create(['role' => 'FinancialManager']);
        $this->finance->assignRole('FinancialManager');
        $this->reports = app(LedgerReports::class);

        $this->project = Project::create(['name' => 'Bole Tower', 'budget' => 1_000_000, 'status' => 'in_progress']);
        $warehouse = Warehouse::firstOrFail();
        $this->actingAs($this->admin)->post(route('inventory.items.store'), [
            'item_no' => 'CEM', 'name' => 'Cement', 'unit_of_measurement' => 'bags', 'quantity' => 100, 'unit_cost' => 1_000,
            'warehouse_id' => $warehouse->id, 'in_date' => now()->toDateString(),
        ])->assertSessionHasNoErrors();
        $this->cement = InventoryItem::where('item_no', 'CEM')->firstOrFail();
    }

    public function test_unused_materials_return_to_store_and_credit_the_project(): void
    {
        $this->actingAs($this->admin)->post(route('inventory.issues.store'), [
            'warehouse_id' => $this->cement->warehouse_id, 'project_id' => $this->project->id, 'issue_date' => now()->toDateString(),
            'issued_to' => 'Foreman', 'items' => [['inventory_item_id' => $this->cement->id, 'quantity' => 40]],
        ])->assertSessionHasNoErrors();
        $issue = MaterialIssue::with('items')->firstOrFail();
        $line = $issue->items->first();
        $this->assertNotNull($line);

        $this->actingAs($this->admin)->post(route('inventory.issues.returns.store', $issue), [
            'return_date' => now()->toDateString(), 'returned_by_name' => 'Foreman', 'reason' => 'Excess after casting',
            'items' => [['material_issue_item_id' => $line->id, 'quantity' => 15]],
        ])->assertSessionHas('success');

        $this->assertSame(75.0, InventoryItem::findOrFail($this->cement->id)->quantity);
        $this->assertEquals(15, (float) $line->fresh()?->returned_quantity);
        $pl = $this->reports->profitAndLoss(now()->startOfYear(), now(), $this->project->id);
        $this->assertSame(25_000.0, $pl['total_expenses'], '40 issued - 15 returned = 25 bags x 1,000 charged.');
        $this->assertSame(75_000.0, $this->reports->accountBalance('inventory'));

        // Cannot return more than is still out on site.
        $this->actingAs($this->admin)->post(route('inventory.issues.returns.store', $issue), [
            'return_date' => now()->toDateString(), 'returned_by_name' => 'Foreman',
            'items' => [['material_issue_item_id' => $line->id, 'quantity' => 26]],
        ])->assertSessionHasErrors('items.0.quantity');
    }

    /**
     * PO 100 bags @ 1,200, receive 60, invoice 60 @ 1,210, approve. Returns the approved invoice.
     */
    private function approvedInvoice(): SupplierInvoice
    {
        $vendor = Vendor::create(['name' => 'Mugher', 'code' => 'MUG', 'is_active' => true]);
        $this->actingAs($this->admin)->post(route('inventory.purchase-orders.store'), [
            'vendor_id' => $vendor->id, 'project_id' => $this->project->id, 'order_date' => now()->toDateString(), 'tax_rate' => 15,
            'items' => [['inventory_item_id' => $this->cement->id, 'item_name' => 'Cement', 'unit_of_measurement' => 'bags', 'quantity' => 100, 'unit_price' => 1_200]],
        ]);
        $po = PurchaseOrder::firstOrFail();
        $line = PurchaseOrderItem::where('purchase_order_id', $po->id)->firstOrFail();
        $this->actingAs($this->admin)->post(route('inventory.goods-receiving.store'), [
            'purchase_order_id' => $po->id, 'received_date' => now()->toDateString(),
            'items' => [['purchase_order_item_id' => $line->id, 'inventory_item_id' => $this->cement->id, 'item_name' => 'Cement', 'unit_of_measurement' => 'bags', 'quantity_delivered' => 60, 'quantity_accepted' => 60]],
        ])->assertSessionHasNoErrors();
        $this->actingAs($this->finance)->post(route('finance.payables.store'), [
            'purchase_order_id' => $po->id, 'vendor_invoice_no' => 'INV-1', 'invoice_date' => now()->toDateString(),
            'items' => [['purchase_order_item_id' => $line->id, 'quantity' => 60, 'unit_price' => 1_210]],
        ])->assertSessionHasNoErrors();
        $invoice = SupplierInvoice::firstOrFail();
        $this->actingAs($this->admin)->post(route('finance.payables.approve', $invoice))->assertSessionHas('success');

        return SupplierInvoice::findOrFail($invoice->id);
    }

    public function test_price_allowance_reduces_the_supplier_balance(): void
    {
        $invoice = $this->approvedInvoice();
        $before = (float) $invoice->balance_due; // 72,600 + 10,890 - 1,452 = 82,038

        $this->actingAs($this->finance)->post(route('finance.payables.credit-notes.store', $invoice), [
            'type' => 'price_adjustment', 'credit_date' => now()->toDateString(), 'reason' => 'Agreed volume discount', 'subtotal' => 1_000,
        ])->assertSessionHas('success');

        // 1,000 + 15% VAT - 2% WHT = 1,130
        $invoice = SupplierInvoice::findOrFail($invoice->id);
        $this->assertEquals(1_130, (float) $invoice->credited_amount);
        $this->assertEquals($before - 1_130, (float) $invoice->balance_due);
        $this->assertSame($before - 1_130, $this->reports->accountBalance('accounts_payable'));
        $this->assertTrue($this->reports->trialBalance()['balanced']);
    }

    public function test_goods_returned_to_supplier_leave_stock_and_reopen_the_po_line(): void
    {
        $invoice = $this->approvedInvoice();
        $stockBefore = InventoryItem::findOrFail($this->cement->id);
        $this->assertSame(160.0, $stockBefore->quantity);
        $this->assertSame(1_075.0, $stockBefore->unit_cost); // (100 x 1,000 + 60 x 1,200) / 160

        $itemId = $invoice->items()->firstOrFail()->id;
        $this->actingAs($this->finance)->post(route('finance.payables.credit-notes.store', $invoice), [
            'type' => 'goods_return', 'credit_date' => now()->toDateString(), 'reason' => '10 bags hardened',
            'items' => [['supplier_invoice_item_id' => $itemId, 'quantity' => 10]],
        ])->assertSessionHas('success');

        // Stock out at moving average (10 x 1,075 = 10,750); credit at invoice price (10 x 1,210 = 12,100).
        $this->assertSame(150.0, InventoryItem::findOrFail($this->cement->id)->quantity);
        $line = PurchaseOrderItem::firstOrFail();
        $this->assertEquals(50, (float) $line->quantity_received);
        $this->assertEquals(50, (float) $line->quantity_invoiced);
        $this->assertSame('partially_received', PurchaseOrder::firstOrFail()->status->value);

        // 12,100 + 1,815 VAT - 242 WHT = 13,673 off the balance.
        $this->assertEquals(13_673, (float) SupplierInvoice::findOrFail($invoice->id)->credited_amount);
        $this->assertSame(161_250.0, $this->reports->accountBalance('inventory')); // 172,000 - 10,750
        $this->assertTrue($this->reports->trialBalance()['balanced']);

        // Cannot return more than was invoiced on that line.
        $this->actingAs($this->finance)->post(route('finance.payables.credit-notes.store', $invoice), [
            'type' => 'goods_return', 'credit_date' => now()->toDateString(), 'reason' => 'again',
            'items' => [['supplier_invoice_item_id' => $itemId, 'quantity' => 51]],
        ])->assertSessionHasErrors('items.0.quantity');
    }

    public function test_credit_cannot_exceed_the_balance_due(): void
    {
        $invoice = $this->approvedInvoice();
        $this->actingAs($this->finance)->post(route('finance.payables.payments.store', $invoice), [
            'amount' => 82_000, 'payment_date' => now()->toDateString(), 'payment_method' => 'Bank Transfer',
        ])->assertSessionHas('success');

        $this->actingAs($this->finance)->post(route('finance.payables.credit-notes.store', $invoice), [
            'type' => 'price_adjustment', 'credit_date' => now()->toDateString(), 'reason' => 'Late discount', 'subtotal' => 1_000,
        ])->assertSessionHasErrors('subtotal');
        $this->assertEquals(0, (float) SupplierInvoice::findOrFail($invoice->id)->credited_amount);
    }
}
