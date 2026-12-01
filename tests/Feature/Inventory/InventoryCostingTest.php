<?php

declare(strict_types=1);

namespace Tests\Feature\Inventory;

use App\Models\InventoryItem;
use App\Models\JournalEntry;
use App\Models\MaterialIssue;
use App\Models\Project;
use App\Models\PurchaseOrder;
use App\Models\PurchaseOrderItem;
use App\Models\User;
use App\Models\Vendor;
use App\Models\Warehouse;
use App\Services\Ledger\LedgerReports;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class InventoryCostingTest extends TestCase
{
    use RefreshDatabase;

    private User $keeper;

    private Warehouse $main;

    private Warehouse $site;

    private Project $project;

    protected function setUp(): void
    {
        parent::setUp();

        Role::firstOrCreate(['name' => 'InventoryManager', 'guard_name' => 'web']);
        $this->keeper = User::factory()->create(['role' => 'InventoryManager']);
        $this->keeper->assignRole('InventoryManager');

        $this->main = Warehouse::where('name', 'Main Store')->firstOrFail(); // created by the migration
        $this->project = Project::create(['name' => 'Bole Tower', 'budget' => 1_000_000, 'status' => 'in_progress']);
        $this->site = Warehouse::create(['code' => 'BOLE', 'name' => 'Bole Site Store', 'project_id' => $this->project->id, 'is_active' => true]);
    }

    private function createItem(float $qty, float $cost): InventoryItem
    {
        $this->actingAs($this->keeper)->post(route('inventory.items.store'), [
            'item_no' => 'CEM-01', 'name' => 'Cement OPC', 'unit_of_measurement' => 'bags',
            'quantity' => $qty, 'unit_cost' => $cost, 'warehouse_id' => $this->main->id, 'in_date' => now()->toDateString(),
        ])->assertSessionHasNoErrors();

        return InventoryItem::where('item_no', 'CEM-01')->where('warehouse_id', $this->main->id)->firstOrFail();
    }

    private function receive(InventoryItem $item, float $qty, float $price): void
    {
        $vendor = Vendor::firstOrCreate(['code' => 'V1'], ['name' => 'Supplier', 'is_active' => true]);
        $this->actingAs($this->keeper)->post(route('inventory.purchase-orders.store'), [
            'vendor_id' => $vendor->id, 'order_date' => now()->toDateString(), 'tax_rate' => 15,
            'items' => [['inventory_item_id' => $item->id, 'item_name' => $item->name, 'unit_of_measurement' => 'bags', 'quantity' => $qty, 'unit_price' => $price]],
        ]);
        $po = PurchaseOrder::latest('id')->firstOrFail();
        $line = PurchaseOrderItem::where('purchase_order_id', $po->id)->firstOrFail();
        $this->actingAs($this->keeper)->post(route('inventory.goods-receiving.store'), [
            'purchase_order_id' => $po->id, 'received_date' => now()->toDateString(),
            'items' => [['purchase_order_item_id' => $line->id, 'inventory_item_id' => $item->id, 'item_name' => $item->name, 'unit_of_measurement' => 'bags', 'quantity_delivered' => $qty, 'quantity_accepted' => $qty]],
        ])->assertSessionHasNoErrors();
    }

    private function assertBooksReconcile(float $expectedValue): void
    {
        $this->actingAs($this->keeper)->get(route('inventory.valuation'))
            ->assertInertia(fn ($p) => $p->component('Inventory/Valuation')
                ->where('totalValue', fn ($v) => abs((float) $v - $expectedValue) < 0.01)
                ->where('difference', fn ($v) => abs((float) $v) < 0.01));
        $this->assertEqualsWithDelta($expectedValue, app(LedgerReports::class)->accountBalance('inventory'), 0.01);
    }

    public function test_opening_stock_receipts_and_issues_keep_stock_and_ledger_in_step(): void
    {
        // Opening stock 100 @ 10 -> valued against opening balance equity.
        $item = $this->createItem(100, 10);
        $this->assertSame(1_000.0, app(LedgerReports::class)->accountBalance('opening_balance_equity'));
        $this->assertBooksReconcile(1_000);

        // Receive 100 @ 13 -> moving average (100x10 + 100x13) / 200 = 11.50
        $this->receive($item, 100, 13);
        $item->refresh();
        $this->assertSame(200.0, $item->quantity);
        $this->assertSame(11.5, $item->unit_cost);
        $this->assertBooksReconcile(2_300);

        // Issue 50 to the project at 11.50 = 575, charged to materials cost for that project.
        $this->actingAs($this->keeper)->post(route('inventory.issues.store'), [
            'warehouse_id' => $this->main->id, 'project_id' => $this->project->id, 'issue_date' => now()->toDateString(),
            'issued_to' => 'Foreman Abebe', 'purpose' => 'Slab casting level 3',
            'items' => [['inventory_item_id' => $item->id, 'quantity' => 50]],
        ])->assertSessionHasNoErrors();

        $issue = MaterialIssue::firstOrFail();
        $this->assertEquals(575.0, (float) $issue->total_value);
        $entry = JournalEntry::where('source_type', MaterialIssue::class)->firstOrFail();
        $this->assertSame($this->project->id, $entry->project_id);
        $this->assertSame(150.0, InventoryItem::findOrFail($item->id)->quantity);
        $this->assertBooksReconcile(1_725);

        $pl = app(LedgerReports::class)->profitAndLoss(now()->startOfYear(), now(), $this->project->id);
        $this->assertSame(575.0, $pl['total_expenses']);
    }

    public function test_cannot_issue_more_than_on_hand(): void
    {
        $item = $this->createItem(10, 100);

        $this->actingAs($this->keeper)->from(route('inventory.issues.create'))->post(route('inventory.issues.store'), [
            'warehouse_id' => $this->main->id, 'project_id' => $this->project->id, 'issue_date' => now()->toDateString(),
            'issued_to' => 'Site', 'items' => [['inventory_item_id' => $item->id, 'quantity' => 11]],
        ])->assertSessionHas('error', fn (string $m) => str_contains($m, 'Not enough Cement OPC'));

        $this->assertSame(10.0, InventoryItem::findOrFail($item->id)->quantity);
        $this->assertSame(0, MaterialIssue::count());
        $this->assertBooksReconcile(1_000);
    }

    public function test_transfer_moves_quantity_at_cost_without_changing_value(): void
    {
        $item = $this->createItem(100, 12);

        $this->actingAs($this->keeper)->post(route('inventory.transfers.store'), [
            'inventory_item_id' => $item->id, 'to_warehouse_id' => $this->site->id, 'quantity' => 30,
        ])->assertSessionHas('success');

        $target = InventoryItem::where('item_no', 'CEM-01')->where('warehouse_id', $this->site->id)->firstOrFail();
        $this->assertSame(30.0, $target->quantity);
        $this->assertSame(12.0, $target->unit_cost);
        $this->assertSame('Bole Site Store', $target->store_location);
        $this->assertSame(70.0, InventoryItem::findOrFail($item->id)->quantity);
        $this->assertSame(1, JournalEntry::count(), 'Only the opening valuation is posted; transfers have no GL effect.');
        $this->assertBooksReconcile(1_200);

        // A second transfer reuses the same row in the target warehouse.
        $this->actingAs($this->keeper)->post(route('inventory.transfers.store'), [
            'inventory_item_id' => $item->id, 'to_warehouse_id' => $this->site->id, 'quantity' => 10,
        ]);
        $this->assertSame(40.0, InventoryItem::findOrFail($target->id)->quantity);
    }

    public function test_count_adjustment_is_valued_and_posted(): void
    {
        $item = $this->createItem(100, 11.5);

        $this->actingAs($this->keeper)->put(route('inventory.items.update', $item), [
            'item_no' => 'CEM-01', 'name' => 'Cement OPC', 'unit_of_measurement' => 'bags',
            'quantity' => 98, 'warehouse_id' => $this->main->id, 'in_date' => now()->toDateString(),
        ])->assertSessionHasNoErrors();

        $this->assertSame(23.0, app(LedgerReports::class)->accountBalance('inventory_adjustments')); // 2 bags x 11.50 shrinkage
        $this->assertBooksReconcile(1_127);
    }

    public function test_uncosted_legacy_stock_can_be_given_an_opening_cost_once(): void
    {
        $legacy = InventoryItem::create([
            'item_no' => 'RB-12', 'name' => 'Rebar 12mm', 'unit_of_measurement' => 'kg', 'quantity' => 500,
            'warehouse_id' => $this->main->id, 'store_location' => 'Main Store', 'in_date' => now()->toDateString(),
        ]);
        $this->actingAs($this->keeper)->get(route('inventory.valuation'))->assertInertia(fn ($p) => $p->where('uncostedCount', 1));

        $payload = [
            'item_no' => 'RB-12', 'name' => 'Rebar 12mm', 'unit_of_measurement' => 'kg', 'quantity' => 500,
            'warehouse_id' => $this->main->id, 'in_date' => now()->toDateString(), 'opening_unit_cost' => 85,
        ];
        $this->actingAs($this->keeper)->put(route('inventory.items.update', $legacy), $payload)->assertSessionHasNoErrors();

        $this->assertSame(85.0, InventoryItem::findOrFail($legacy->id)->unit_cost);
        $this->assertBooksReconcile(42_500);

        // A second opening cost is refused: cost now only changes through receipts.
        $this->actingAs($this->keeper)->put(route('inventory.items.update', $legacy), ['opening_unit_cost' => 90] + $payload)
            ->assertSessionHas('error');
        $this->assertSame(85.0, InventoryItem::findOrFail($legacy->id)->unit_cost);
    }

    public function test_stocked_items_cannot_change_warehouse_and_stocked_warehouses_cannot_close(): void
    {
        $item = $this->createItem(5, 10);

        $this->actingAs($this->keeper)->put(route('inventory.items.update', $item), [
            'item_no' => 'CEM-01', 'name' => 'Cement OPC', 'unit_of_measurement' => 'bags',
            'quantity' => 5, 'warehouse_id' => $this->site->id, 'in_date' => now()->toDateString(),
        ])->assertSessionHas('error');
        $this->assertSame($this->main->id, InventoryItem::findOrFail($item->id)->warehouse_id);

        $this->actingAs($this->keeper)->put(route('inventory.warehouses.update', $this->main), [
            'code' => $this->main->code, 'name' => $this->main->name, 'is_active' => false,
        ])->assertSessionHas('error');
    }

    public function test_new_stock_requires_a_unit_cost(): void
    {
        $this->actingAs($this->keeper)->post(route('inventory.items.store'), [
            'item_no' => 'X1', 'name' => 'Thing', 'unit_of_measurement' => 'pcs', 'quantity' => 3,
            'warehouse_id' => $this->main->id, 'in_date' => now()->toDateString(),
        ])->assertSessionHasErrors('unit_cost');
    }

    public function test_inventory_pages_render(): void
    {
        $this->createItem(10, 10);
        $this->actingAs($this->keeper);

        $this->get(route('inventory.warehouses.index'))->assertOk()->assertInertia(fn ($p) => $p->component('Inventory/Warehouses/Index'));
        $this->get(route('inventory.issues.index'))->assertOk()->assertInertia(fn ($p) => $p->component('Inventory/Issues/Index'));
        $this->get(route('inventory.issues.create'))->assertOk()->assertInertia(fn ($p) => $p->component('Inventory/Issues/Create'));
        $this->get(route('inventory.items.create'))->assertOk()->assertInertia(fn ($p) => $p->has('warehouses'));
    }
}
