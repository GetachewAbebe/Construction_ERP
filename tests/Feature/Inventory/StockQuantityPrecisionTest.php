<?php

declare(strict_types=1);

namespace Tests\Feature\Inventory;

use App\Models\Employee;
use App\Models\Equipment;
use App\Models\GoodsReceivingNote;
use App\Models\InventoryItem;
use App\Models\InventoryLoan;
use App\Models\MaintenanceWorkOrder;
use App\Models\PurchaseOrder;
use App\Models\PurchaseOrderItem;
use App\Models\User;
use App\Models\Vendor;
use App\Models\Warehouse;
use App\Services\InventoryService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class StockQuantityPrecisionTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        Role::firstOrCreate(['name' => 'Administrator', 'guard_name' => 'web']);
        $this->admin = User::factory()->create(['role' => 'Administrator']);
        $this->admin->assignRole('Administrator');
    }

    public function test_goods_receipt_keeps_fractional_quantities(): void
    {
        $vendor = Vendor::create(['name' => 'Steel Supplier', 'code' => 'STL-01', 'is_active' => true]);
        $rebar = InventoryItem::create([
            'item_no' => 'RB-16',
            'name' => 'Rebar 16mm',
            'unit_of_measurement' => 'tonnes',
            'quantity' => 1.25,
            'status' => 'in_stock',
        ]);

        $this->actingAs($this->admin)->post(route('inventory.purchase-orders.store'), [
            'vendor_id' => $vendor->id,
            'order_date' => now()->toDateString(),
            'tax_rate' => 15,
            'items' => [[
                'inventory_item_id' => $rebar->id,
                'item_name' => 'Rebar 16mm',
                'unit_of_measurement' => 'tonnes',
                'quantity' => 5,
                'unit_price' => 85000,
            ]],
        ]);
        $po = PurchaseOrder::firstOrFail();

        $this->actingAs($this->admin)->post(route('inventory.goods-receiving.store'), [
            'purchase_order_id' => $po->id,
            'received_date' => now()->toDateString(),
            'items' => [[
                'purchase_order_item_id' => PurchaseOrderItem::where('purchase_order_id', $po->id)->firstOrFail()->id,
                'inventory_item_id' => $rebar->id,
                'item_name' => 'Rebar 16mm',
                'unit_of_measurement' => 'tonnes',
                'quantity_delivered' => 2.4,
                'quantity_accepted' => 2.4,
                'quantity_rejected' => 0,
            ]],
        ])->assertSessionHasNoErrors();

        $this->assertNotNull(GoodsReceivingNote::first());

        // Previously stored as 1 + 2 = 3 (both values rounded).
        $this->assertEqualsWithDelta(3.65, InventoryItem::findOrFail($rebar->id)->quantity, 0.0001);

        $log = $rebar->logs()->where('reason', 'grn_received')->firstOrFail();
        $this->assertEqualsWithDelta(2.4, $log->change_amount, 0.0001);
        $this->assertEqualsWithDelta(1.25, $log->previous_quantity, 0.0001);
        $this->assertEqualsWithDelta(3.65, $log->new_quantity, 0.0001);

        $this->assertEquals('partially_received', PurchaseOrder::findOrFail($po->id)->status->value);
    }

    public function test_work_order_deducts_exact_fractional_part_quantity(): void
    {
        $oil = InventoryItem::create([
            'item_no' => 'OIL-01',
            'name' => 'Hydraulic Oil',
            'unit_of_measurement' => 'liters',
            'quantity' => 10,
            'status' => 'in_stock',
        ]);
        $machine = Equipment::create([
            'name' => 'Loader',
            'plate_number' => 'ET-03-B1234',
            'type' => 'Loader',
            'status' => 'operational',
            'operating_hours' => 100,
        ]);

        $this->actingAs($this->admin)->post(route('operations.maintenance.store'), [
            'equipment_id' => $machine->id,
            'order_type' => 'preventive',
            'operating_hours' => 100,
            'priority' => 'routine',
            'title' => 'Top up hydraulic oil',
            'fault_description' => 'Low level',
            'start_date' => now()->toDateString(),
            'labor_cost' => 0,
            'external_cost' => 0,
            'parts' => [[
                'inventory_item_id' => $oil->id,
                'part_name' => 'Hydraulic Oil',
                'quantity' => 0.5,
                'unit_of_measurement' => 'liters',
                'unit_price' => 300,
            ]],
        ])->assertSessionHasNoErrors();

        $workOrder = MaintenanceWorkOrder::firstOrFail();
        $this->actingAs($this->admin)->post(route('operations.maintenance.complete', $workOrder->id), [
            'work_performed' => 'Topped up 0.5 L',
        ])->assertSessionHasNoErrors();

        // Previously ceil(0.5) = 1 L was deducted.
        $this->assertEqualsWithDelta(9.5, InventoryItem::findOrFail($oil->id)->quantity, 0.0001);
    }

    public function test_approved_loans_are_not_subtracted_twice_from_available_quantity(): void
    {
        $drill = InventoryItem::create([
            'item_no' => 'TL-DRL',
            'name' => 'Hammer Drill',
            'unit_of_measurement' => 'pcs',
            'quantity' => 10,
            'status' => 'in_stock',
        ]);
        $employee = Employee::create([
            'first_name' => 'Abebe',
            'last_name' => 'Kebede',
            'email' => 'abebe.k@example.com',
            'hire_date' => now()->toDateString(),
            'status' => 'Active',
        ]);

        // Approval deducts stock (as InventoryLoanApprovalController does) ...
        app(InventoryService::class)->logLoanChange($drill, -3, 'loan_approved');
        InventoryLoan::create([
            'inventory_item_id' => $drill->id,
            'employee_id' => $employee->id,
            'requested_by_user_id' => $this->admin->id,
            'quantity' => 3,
            'status' => 'approved',
        ]);

        $drill->refresh();
        $this->assertEquals(3, $drill->on_loan_quantity);
        // ... so 7 remain available, not 10 - 3 - 3 = 4.
        $this->assertEqualsWithDelta(7.0, $drill->available_quantity, 0.0001);
    }

    public function test_item_form_accepts_decimal_quantity(): void
    {
        $this->actingAs($this->admin)->post(route('inventory.items.store'), [
            'item_no' => 'SND-01',
            'name' => 'River Sand',
            'unit_of_measurement' => 'm3',
            'quantity' => '12.75',
            'unit_cost' => '950',
            'warehouse_id' => Warehouse::firstOrFail()->id,
            'in_date' => now()->toDateString(),
        ])->assertSessionHasNoErrors();

        $this->assertEqualsWithDelta(12.75, InventoryItem::where('item_no', 'SND-01')->firstOrFail()->quantity, 0.0001);
    }
}
