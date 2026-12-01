<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Employee;
use App\Models\Expense;
use App\Models\JournalEntry;
use App\Models\LeaveRequest;
use App\Models\Project;
use App\Models\PurchaseOrder;
use App\Models\PurchaseOrderItem;
use App\Models\PurchaseRequisition;
use App\Models\Subcontractor;
use App\Models\SubcontractorCertificate;
use App\Models\User;
use App\Models\Vendor;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class ApprovalControlsTest extends TestCase
{
    use RefreshDatabase;

    private Project $project;

    protected function setUp(): void
    {
        parent::setUp();

        foreach (['Administrator', 'FinancialManager', 'InventoryManager', 'HumanResourceManager'] as $role) {
            Role::firstOrCreate(['name' => $role, 'guard_name' => 'web']);
        }
        $this->project = Project::create(['name' => 'Bole Tower', 'budget' => 10_000_000, 'status' => 'in_progress']);
    }

    private function userWithRole(string $role): User
    {
        $user = User::factory()->create(['role' => $role]);
        $user->assignRole($role);

        return $user;
    }

    private function pendingExpense(User $requester, float $amount): Expense
    {
        return Expense::create([
            'project_id' => $this->project->id,
            'user_id' => $requester->id,
            'amount' => $amount,
            'category' => 'Materials',
            'expense_date' => now()->toDateString(),
            'status' => 'pending',
        ]);
    }

    // ---- Segregation of duties ----------------------------------------------------------

    public function test_nobody_can_approve_their_own_expense_not_even_an_administrator(): void
    {
        $admin = $this->userWithRole('Administrator');
        $expense = $this->pendingExpense($admin, 1000);

        $this->actingAs($admin)->post(route('finance.expenses.approve', $expense))->assertSessionHas('error');

        $this->assertSame('pending', Expense::findOrFail($expense->id)->status);
        $this->assertSame(0, JournalEntry::count());
    }

    public function test_self_approval_can_be_allowed_by_configuration(): void
    {
        config(['approvals.segregation_of_duties' => false]);
        $admin = $this->userWithRole('Administrator');
        $expense = $this->pendingExpense($admin, 1000);

        $this->actingAs($admin)->post(route('finance.expenses.approve', $expense));

        $this->assertSame('approved', Expense::findOrFail($expense->id)->status);
    }

    public function test_nobody_can_approve_their_own_requisition(): void
    {
        $manager = $this->userWithRole('InventoryManager');
        $pr = PurchaseRequisition::create([
            'requisition_no' => 'PR-TEST-1',
            'project_id' => $this->project->id,
            'requested_by' => $manager->id,
            'required_date' => now()->addWeek()->toDateString(),
            'status' => 'pending',
        ]);

        $this->actingAs($manager)->post(route('inventory.requisitions.approve', $pr))->assertSessionHas('error');
        $this->assertSame('pending', PurchaseRequisition::findOrFail($pr->id)->status->value);
    }

    public function test_nobody_can_approve_their_own_leave(): void
    {
        $admin = $this->userWithRole('Administrator');
        $employee = Employee::create([
            'first_name' => 'Self', 'last_name' => 'Approver', 'email' => 'self@example.com',
            'hire_date' => now()->toDateString(), 'status' => 'Active', 'user_id' => $admin->id,
        ]);
        $leave = LeaveRequest::create([
            'employee_id' => $employee->id,
            'start_date' => now()->addDay()->toDateString(),
            'end_date' => now()->addDays(3)->toDateString(),
            'reason' => 'Rest',
            'status' => 'Pending',
        ]);

        $this->actingAs($admin)->post(route('admin.requests.leave.approve', $leave))->assertSessionHas('error');
        $this->assertSame('Pending', LeaveRequest::findOrFail($leave->id)->status);
    }

    // ---- Amount limits ----------------------------------------------------------------

    public function test_financial_manager_limit_sends_large_expenses_to_an_administrator(): void
    {
        config(['approvals.limits.expense.Financial Manager' => 500_000]);
        $requester = User::factory()->create();
        $finance = $this->userWithRole('FinancialManager');
        $admin = $this->userWithRole('Administrator');

        $small = $this->pendingExpense($requester, 500_000);
        $large = $this->pendingExpense($requester, 500_000.01);

        $this->actingAs($finance)->post(route('finance.expenses.approve', $small))->assertSessionMissing('error');
        $this->assertSame('approved', Expense::findOrFail($small->id)->status);

        $this->actingAs($finance)->post(route('finance.expenses.approve', $large))
            ->assertSessionHas('error', fn (string $msg) => str_contains($msg, 'exceeds your approval limit'));
        $this->assertSame('pending', Expense::findOrFail($large->id)->status);

        $this->actingAs($admin)->post(route('finance.expenses.approve', $large));
        $this->assertSame('approved', Expense::findOrFail($large->id)->status);
    }

    // ---- Purchase order approval ------------------------------------------------------

    private function createPo(User $creator, float $unitPrice, ?int $requisitionId = null): PurchaseOrder
    {
        $vendor = Vendor::firstOrCreate(['code' => 'V-1'], ['name' => 'Supplier', 'is_active' => true]);
        $this->actingAs($creator)->post(route('inventory.purchase-orders.store'), [
            'vendor_id' => $vendor->id,
            'project_id' => $this->project->id,
            'purchase_requisition_id' => $requisitionId,
            'order_date' => now()->toDateString(),
            'tax_rate' => 15,
            'items' => [['item_name' => 'Cement', 'unit_of_measurement' => 'bags', 'quantity' => 100, 'unit_price' => $unitPrice]],
        ])->assertSessionHasNoErrors();

        return PurchaseOrder::latest('id')->firstOrFail();
    }

    public function test_small_purchase_orders_are_issued_immediately(): void
    {
        config(['approvals.purchase_order_approval_threshold' => 500_000]);
        $po = $this->createPo($this->userWithRole('InventoryManager'), 1000); // 115,000 incl. VAT

        $this->assertSame('issued', $po->status->value);
    }

    public function test_large_purchase_order_needs_independent_approval_before_receiving(): void
    {
        config(['approvals.purchase_order_approval_threshold' => 500_000]);
        $creator = $this->userWithRole('Administrator');
        $po = $this->createPo($creator, 5000); // 575,000 incl. VAT
        $this->assertSame('pending_approval', $po->status->value);

        // Goods cannot be received yet.
        $line = PurchaseOrderItem::where('purchase_order_id', $po->id)->firstOrFail();
        $this->actingAs($creator)->post(route('inventory.goods-receiving.store'), [
            'purchase_order_id' => $po->id,
            'received_date' => now()->toDateString(),
            'items' => [['purchase_order_item_id' => $line->id, 'item_name' => 'Cement', 'unit_of_measurement' => 'bags', 'quantity_delivered' => 10, 'quantity_accepted' => 10]],
        ])->assertSessionHasErrors('purchase_order_id');

        // The creator cannot approve their own PO; an inventory manager has no PO approval authority.
        $this->actingAs($creator)->post(route('inventory.purchase-orders.approve', $po))->assertSessionHas('error');
        $this->actingAs($this->userWithRole('InventoryManager'))->post(route('inventory.purchase-orders.approve', $po))->assertSessionHas('error');
        $this->assertSame('pending_approval', PurchaseOrder::findOrFail($po->id)->status->value);

        $approver = $this->userWithRole('Administrator');
        $this->actingAs($approver)->get(route('inventory.purchase-orders.show', $po))
            ->assertInertia(fn ($page) => $page->where('canApprove', true));
        $this->actingAs($approver)->post(route('inventory.purchase-orders.approve', $po))->assertSessionHas('success');

        $po = PurchaseOrder::findOrFail($po->id);
        $this->assertSame('issued', $po->status->value);
        $this->assertSame($approver->id, $po->approved_by);
    }

    public function test_rejecting_a_purchase_order_releases_its_requisition(): void
    {
        config(['approvals.purchase_order_approval_threshold' => 500_000]);
        $creator = $this->userWithRole('InventoryManager');
        $pr = PurchaseRequisition::create([
            'requisition_no' => 'PR-TEST-2', 'project_id' => $this->project->id, 'requested_by' => $creator->id,
            'required_date' => now()->addWeek()->toDateString(), 'status' => 'approved',
        ]);
        $po = $this->createPo($creator, 5000, $pr->id);
        $this->assertSame('ordered', PurchaseRequisition::findOrFail($pr->id)->status->value);

        $this->actingAs($this->userWithRole('Administrator'))
            ->post(route('inventory.purchase-orders.reject', $po), ['rejection_reason' => 'Get a second quotation'])
            ->assertSessionHas('success');

        $po = PurchaseOrder::findOrFail($po->id);
        $this->assertSame('rejected', $po->status->value);
        $this->assertSame('Get a second quotation', $po->rejection_reason);
        $this->assertSame('approved', PurchaseRequisition::findOrFail($pr->id)->status->value);
    }

    // ---- Subcontractor certificates ---------------------------------------------------

    public function test_subcontractor_certificate_is_submitted_then_approved_by_finance(): void
    {
        $submitter = $this->userWithRole('FinancialManager');
        $sub = Subcontractor::create(['project_id' => $this->project->id, 'name' => 'Abay Masonry', 'trade' => 'Masonry', 'contract_sum' => 2_000_000]);
        $payload = [
            'period_start' => now()->subMonth()->toDateString(),
            'period_end' => now()->toDateString(),
            'work_description' => 'Block work level 2',
            'gross_amount' => 200_000,
            'retention_percent' => 5,
        ];

        // Subcontract administration is a finance function.
        $this->actingAs($this->userWithRole('HumanResourceManager'))
            ->post(route('contracts.subcontractors.certificates.store', $sub), $payload)->assertForbidden();

        $this->actingAs($submitter)->post(route('contracts.subcontractors.certificates.store', $sub), $payload)->assertSessionHas('success');

        $cert = SubcontractorCertificate::firstOrFail();
        $this->assertSame('pending', $cert->status->value);
        $this->assertSame($submitter->id, $cert->submitted_by);
        $this->assertSame(0, JournalEntry::count(), 'Nothing is posted until approval.');

        $approver = $this->userWithRole('FinancialManager');
        $this->actingAs($approver)->post(route('contracts.certificates.approve', $cert))->assertSessionHas('success');

        $cert = SubcontractorCertificate::findOrFail($cert->id);
        $this->assertSame('approved', $cert->status->value);
        $this->assertSame($approver->id, $cert->approved_by);
        $this->assertSame(1, JournalEntry::where('source_type', SubcontractorCertificate::class)->count());
    }

    public function test_finance_cannot_approve_a_certificate_they_submitted_and_can_reject(): void
    {
        $finance = $this->userWithRole('FinancialManager');
        $sub = Subcontractor::create(['project_id' => $this->project->id, 'name' => 'Rift Steel', 'trade' => 'Steel Fixing', 'contract_sum' => 1_000_000]);

        $this->actingAs($finance)->post(route('contracts.subcontractors.certificates.store', $sub), [
            'period_start' => now()->subMonth()->toDateString(),
            'period_end' => now()->toDateString(),
            'work_description' => 'Rebar fixing',
            'gross_amount' => 50_000,
        ]);
        $cert = SubcontractorCertificate::firstOrFail();

        $this->actingAs($finance)->post(route('contracts.certificates.approve', $cert))->assertSessionHas('error');

        $this->actingAs($this->userWithRole('Administrator'))
            ->post(route('contracts.certificates.reject', $cert), ['rejection_reason' => 'Quantities not verified'])
            ->assertSessionHas('success');

        $this->assertSame('rejected', SubcontractorCertificate::findOrFail($cert->id)->status->value);
        $this->assertSame(0, JournalEntry::count());
    }
}
