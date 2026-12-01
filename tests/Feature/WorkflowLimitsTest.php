<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\Equipment;
use App\Models\EquipmentLog;
use App\Models\Expense;
use App\Models\InventoryItem;
use App\Models\JournalEntry;
use App\Models\MaintenanceWorkOrder;
use App\Models\MusterRoll;
use App\Models\Project;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class WorkflowLimitsTest extends TestCase
{
    use RefreshDatabase;

    private Project $project;

    private Equipment $machine;

    protected function setUp(): void
    {
        parent::setUp();

        config(['approvals.limits.muster_roll.FinancialManager' => 500_000, 'approvals.limits.muster_roll.HumanResourceManager' => 500_000, 'approvals.limits.work_order.InventoryManager' => 500_000]);
        $this->project = Project::create(['name' => 'Bole Tower', 'budget' => 10_000_000, 'status' => 'in_progress']);
        $this->machine = Equipment::create(['name' => 'Excavator', 'plate_number' => 'ET-1', 'type' => 'Excavator', 'project_id' => $this->project->id, 'status' => 'operational', 'operating_hours' => 100]);
    }

    private function user(string $role): User
    {
        $user = User::factory()->create(['role' => $role]);
        $user->assignRole($role);

        return $user;
    }

    private function musterRoll(float $amount): MusterRoll
    {
        return MusterRoll::create(['muster_roll_no' => 'MR-'.uniqid(), 'project_id' => $this->project->id, 'date' => now()->toDateString(), 'status' => 'submitted', 'total_net_amount' => $amount, 'created_by' => User::factory()->create()->id]);
    }

    /**
     * @param  list<array<string, mixed>>  $parts
     */
    private function workOrder(User $by, float $external, array $parts = [], string $type = 'breakdown'): MaintenanceWorkOrder
    {
        $this->actingAs($by)->post(route('operations.maintenance.store'), [
            'equipment_id' => $this->machine->id, 'order_type' => $type, 'priority' => 'routine', 'title' => 'Repair',
            'operating_hours' => 100, 'external_cost' => $external, 'parts' => $parts,
        ])->assertSessionHasNoErrors();

        return MaintenanceWorkOrder::latest('id')->firstOrFail();
    }

    // ---- Limits --------------------------------------------------------------------------

    public function test_large_muster_rolls_need_an_administrator(): void
    {
        foreach (['FinancialManager', 'HumanResourceManager'] as $role) {
            $user = $this->user($role);
            $small = $this->musterRoll(500_000);
            $large = $this->musterRoll(500_000.01);

            $this->actingAs($user)->post(route('labor.muster-rolls.approve', $small))->assertSessionHas('success');
            $this->actingAs($user)->post(route('labor.muster-rolls.approve', $large))
                ->assertSessionHas('error', fn (string $message) => str_contains($message, 'exceeds your approval limit'));
            $this->assertSame('submitted', MusterRoll::findOrFail($large->id)->status->value);
            $this->actingAs($user)->get(route('labor.muster-rolls.show', $large))->assertInertia(fn ($p) => $p->where('canApprove', false));
        }

        $this->actingAs($this->user('Administrator'))->post(route('labor.muster-rolls.approve', $large))->assertSessionHas('success');
    }

    public function test_expensive_work_orders_need_an_administrator(): void
    {
        $inventory = $this->user('InventoryManager');
        $order = $this->workOrder($inventory, 500_000.01);

        $this->get(route('operations.maintenance.show', $order))->assertInertia(fn ($p) => $p->where('canComplete', false));
        $this->post(route('operations.maintenance.complete', $order), ['work_performed' => 'Engine replaced'])
            ->assertSessionHas('error', fn (string $message) => str_contains($message, 'exceeds your approval limit'));
        $this->assertSame('in_progress', MaintenanceWorkOrder::findOrFail($order->id)->status->value);
        $this->assertSame(0, Expense::count());

        $this->actingAs($this->user('Administrator'))->post(route('operations.maintenance.complete', $order), ['work_performed' => 'Engine replaced'])->assertSessionHas('success');
        $this->assertEquals(500_000.01, (float) Expense::firstOrFail()->amount);

        $small = $this->workOrder($inventory, 500_000);
        $this->actingAs($this->user('InventoryManager'))->post(route('operations.maintenance.complete', $small), ['work_performed' => 'Done'])->assertSessionHas('success');
    }

    public function test_the_limit_applies_to_the_stock_cost_of_parts_and_a_refusal_changes_nothing(): void
    {
        $inventory = $this->user('InventoryManager');
        $engine = InventoryItem::create(['item_no' => 'ENG', 'name' => 'Engine', 'quantity' => 2, 'unit_cost' => 600_000, 'unit_of_measurement' => 'pcs']);

        // Typed at 1 ETB to slip under the limit; stock values it at 600,000.
        $order = $this->workOrder($inventory, 0, [['inventory_item_id' => $engine->id, 'part_name' => 'Engine', 'quantity' => 1, 'unit_price' => 1]]);
        $this->post(route('operations.maintenance.complete', $order), ['work_performed' => 'Swap', 'final_operating_hours' => 150])->assertSessionHas('error');

        $order = MaintenanceWorkOrder::findOrFail($order->id);
        $this->assertSame('in_progress', $order->status->value);
        $this->assertEquals(1, (float) $order->total_cost);
        $this->assertEquals(2, (float) InventoryItem::findOrFail($engine->id)->quantity);
        $this->assertEquals(100, (float) Equipment::findOrFail($this->machine->id)->operating_hours);
        $this->assertSame(0, EquipmentLog::count());
        $this->assertSame(0, JournalEntry::count());
    }

    public function test_valuable_work_orders_need_a_second_person_and_routine_ones_do_not(): void
    {
        config(['approvals.work_order_independent_above' => 50_000]);

        foreach (['InventoryManager', 'Administrator'] as $role) {
            $opener = $this->user($role);
            $routine = $this->workOrder($opener, 50_000);
            $this->post(route('operations.maintenance.complete', $routine), ['work_performed' => 'Service'])->assertSessionHas('success');

            $valuable = $this->workOrder($opener, 50_000.01);
            $this->get(route('operations.maintenance.show', $valuable))->assertInertia(fn ($p) => $p->where('canComplete', false));
            $this->post(route('operations.maintenance.complete', $valuable), ['work_performed' => 'Overhaul'])->assertSessionHas('error');
            $this->assertSame('in_progress', MaintenanceWorkOrder::findOrFail($valuable->id)->status->value);

            $this->actingAs($this->user('InventoryManager'))->post(route('operations.maintenance.complete', $valuable), ['work_performed' => 'Overhaul'])->assertSessionHas('success');
        }
    }

    // ---- Work order states ----------------------------------------------------------------

    public function test_a_work_order_is_completed_once(): void
    {
        $inventory = $this->user('InventoryManager');
        $oil = InventoryItem::create(['item_no' => 'OIL', 'name' => 'Oil', 'quantity' => 10, 'unit_cost' => 100, 'unit_of_measurement' => 'l']);
        $order = $this->workOrder($inventory, 0, [['inventory_item_id' => $oil->id, 'part_name' => 'Oil', 'quantity' => 4]]);

        $this->post(route('operations.maintenance.complete', $order), ['work_performed' => 'Done'])->assertSessionHas('success');
        $this->post(route('operations.maintenance.complete', $order), ['work_performed' => 'Again'])->assertSessionHas('error');

        $this->assertEquals(6, (float) InventoryItem::findOrFail($oil->id)->quantity);
        $this->assertSame(1, Expense::count());
    }

    public function test_a_cancelled_work_order_cannot_be_completed(): void
    {
        $order = $this->workOrder($this->user('InventoryManager'), 100);
        $order->update(['status' => 'cancelled']);

        $this->post(route('operations.maintenance.complete', $order), ['work_performed' => 'Done'])->assertSessionHas('error');
        $this->assertSame(0, Expense::count());
    }

    public function test_parts_of_a_machine_without_a_project_still_leave_the_inventory_account(): void
    {
        $this->machine->update(['project_id' => null]);
        $oil = InventoryItem::create(['item_no' => 'OIL', 'name' => 'Oil', 'quantity' => 10, 'unit_cost' => 100, 'unit_of_measurement' => 'l']);
        $order = $this->workOrder($this->user('InventoryManager'), 0, [['inventory_item_id' => $oil->id, 'part_name' => 'Oil', 'quantity' => 4]]);

        $this->post(route('operations.maintenance.complete', $order), ['work_performed' => 'Done'])->assertSessionHas('success');

        $this->assertSame(0, Expense::count());
        $entry = JournalEntry::where('source_type', MaintenanceWorkOrder::class)->firstOrFail();
        $this->assertEquals(400, (float) $entry->total_amount);
    }

    public function test_work_orders_of_an_archived_machine_stay_usable(): void
    {
        $order = $this->workOrder($this->user('InventoryManager'), 100);
        $this->machine->delete();

        $this->get(route('operations.maintenance.show', $order))->assertOk();
        $this->get(route('operations.maintenance.print', $order))->assertOk();
        $this->post(route('operations.maintenance.complete', $order), ['work_performed' => 'Done'])->assertSessionHas('success');
    }

    public function test_a_muster_roll_is_paid_once(): void
    {
        $roll = $this->musterRoll(1_000);
        $this->actingAs($this->user('FinancialManager'))->post(route('labor.muster-rolls.approve', $roll));

        $this->post(route('labor.muster-rolls.payout', $roll), ['payment_method' => 'cash'])->assertSessionHas('success');
        $this->post(route('labor.muster-rolls.payout', $roll), ['payment_method' => 'cash'])->assertSessionHas('error');
        $this->assertSame(1, Expense::count());
    }

    // ---- Dashboards -----------------------------------------------------------------------

    public function test_each_role_sees_its_own_dashboard_only(): void
    {
        $allowed = [
            '/admin' => ['Administrator'],
            '/admin/hr' => ['Administrator'],
            '/admin/inventory' => ['Administrator'],
            '/admin/finance' => ['Administrator'],
            '/hr' => ['Administrator', 'HumanResourceManager'],
            '/inventory' => ['Administrator', 'InventoryManager'],
            '/finance' => ['Administrator', 'FinancialManager'],
        ];

        foreach (UserRole::values() as $role) {
            $user = $this->user($role);
            foreach ($allowed as $url => $roles) {
                $this->assertSame(in_array($role, $roles, true) ? 200 : 403, $this->actingAs($user)->get($url)->status(), "{$role} at {$url}");
            }
            $this->get('/admin/notifications')->assertOk();
        }
    }

    public function test_other_areas_under_admin_are_for_administrators(): void
    {
        $expense = Expense::create(['project_id' => $this->project->id, 'user_id' => User::factory()->create()->id, 'amount' => 10, 'category' => 'Other', 'expense_date' => now()->toDateString(), 'status' => 'pending']);

        foreach (['HumanResourceManager', 'InventoryManager', 'FinancialManager'] as $role) {
            $this->actingAs($this->user($role));
            foreach (['/admin/finance/projects', '/admin/finance/expenses', '/admin/hr/employees', '/admin/inventory/items'] as $url) {
                $this->get($url)->assertForbidden();
            }
            $this->delete("/admin/finance/projects/{$this->project->id}")->assertForbidden();
            $this->delete("/admin/finance/expenses/{$expense->id}")->assertForbidden();
        }

        $this->assertNotNull(Project::find($this->project->id));
        $this->assertNotNull(Expense::find($expense->id));
    }

    public function test_a_signed_in_user_visiting_a_guest_page_goes_to_the_dashboard_of_their_role(): void
    {
        // The role column is only a label; the assigned role decides.
        $user = User::factory()->create(['role' => 'Administrator']);
        $user->assignRole('InventoryManager');

        $this->actingAs($user)->get(route('password.request'))->assertRedirect(route('inventory.dashboard'));
    }
}
