<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Mail\ExpenseRequestStatusMail;
use App\Mail\InventoryLoanStatusMail;
use App\Mail\LeaveRequestStatusMail;
use App\Mail\NewExpenseRequestMail;
use App\Mail\NewInventoryLoanRequestMail;
use App\Mail\NewLeaveRequestMail;
use App\Models\Attendance;
use App\Models\Employee;
use App\Models\Expense;
use App\Models\InventoryItem;
use App\Models\InventoryLoan;
use App\Models\LeaveRequest;
use App\Models\MusterRoll;
use App\Models\Project;
use App\Models\User;
use App\Notifications\ExpenseStatusNotification;
use App\Services\ApprovalNotices;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ReportingAccuracyTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private Project $project;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->create()->refresh();
        $this->admin->assignRole('Administrator');
        $this->project = Project::create(['name' => 'Bole Tower', 'budget' => 100_000, 'status' => 'in_progress']);
    }

    public function test_paid_wages_are_counted_once_on_the_finance_dashboard(): void
    {
        $paid = MusterRoll::create(['muster_roll_no' => 'MR-1', 'project_id' => $this->project->id, 'date' => now()->toDateString(), 'status' => 'approved', 'total_net_amount' => 1_000, 'created_by' => $this->admin->id]);
        MusterRoll::create(['muster_roll_no' => 'MR-2', 'project_id' => $this->project->id, 'date' => now()->toDateString(), 'status' => 'approved', 'total_net_amount' => 300, 'created_by' => $this->admin->id]);
        $this->actingAs($this->admin)->post(route('labor.muster-rolls.payout', $paid), ['payment_method' => 'cash'])->assertSessionHas('success');

        // The paid roll is cost in the ledger; the unpaid one is still a commitment. Neither twice.
        $this->get('/finance')->assertInertia(fn ($page) => $page
            ->where('projects.0.cost', fn ($value) => (float) $value === 1_000.0)
            ->where('projects.0.committed', fn ($value) => (float) $value === 300.0));
    }

    public function test_the_labour_page_counts_active_staff(): void
    {
        Employee::create(['first_name' => 'A', 'last_name' => 'B', 'email' => 'a@example.com', 'hire_date' => '2025-01-01', 'status' => 'Active', 'salary' => 5_000]);
        Employee::create(['first_name' => 'C', 'last_name' => 'D', 'email' => 'c@example.com', 'hire_date' => '2025-01-01', 'status' => 'Terminated', 'salary' => 9_000]);

        $this->actingAs($this->admin)->get(route('labor.muster-rolls.index'))
            ->assertInertia(fn ($page) => $page->where('stats.permanent_staff_count', 1)->where('stats.permanent_staff_monthly_payroll', fn ($value) => (float) $value === 5_000.0));
    }

    public function test_deciding_one_request_leaves_the_notices_of_others_unread(): void
    {
        $expenses = collect(range(1, 12))->map(fn () => Expense::create(['project_id' => $this->project->id, 'user_id' => User::factory()->create()->id, 'amount' => 10, 'category' => 'Other', 'expense_date' => now()->toDateString(), 'status' => 'pending']));
        $expenses->each(fn (Expense $expense) => $this->admin->notify(new ExpenseStatusNotification($expense, 'request')));
        /** @var Expense $first */
        $first = $expenses->first();

        app(ApprovalNotices::class)->markDecided(ApprovalNotices::EXPENSE, $first);
        $this->assertSame(11, $this->admin->unreadNotifications()->count());

        Expense::where('id', '<=', $first->id + 4)->update(['status' => 'approved']);
        $this->actingAs($this->admin)->get(route('admin.requests.finance'))->assertOk();
        $this->assertSame(7, $this->admin->unreadNotifications()->count());
    }

    public function test_an_item_that_holds_stock_cannot_be_deleted(): void
    {
        $item = InventoryItem::create(['item_no' => 'CEM', 'name' => 'Cement', 'quantity' => 5, 'unit_cost' => 10, 'unit_of_measurement' => 'bags']);

        $this->actingAs($this->admin)->delete(route('inventory.items.destroy', $item))->assertSessionHas('error');
        $this->assertNotNull(InventoryItem::find($item->id));

        $item->update(['quantity' => 0]);
        $this->delete(route('inventory.items.destroy', $item))->assertSessionHas('success');
    }

    public function test_absence_and_leave_do_not_count_as_attendance(): void
    {
        $employee = fn (string $name): Employee => Employee::create(['first_name' => $name, 'last_name' => 'X', 'email' => "{$name}@example.com", 'hire_date' => '2025-01-01', 'status' => 'Active']);
        foreach ([['a', 'present', 'absent'], ['b', 'late', 'present'], ['c', 'absent', 'absent'], ['d', 'leave', 'leave']] as [$name, $morning, $afternoon]) {
            Attendance::create(['employee_id' => $employee($name)->id, 'date' => now()->toDateString(), 'morning_status' => $morning, 'afternoon_status' => $afternoon]);
        }

        $this->actingAs($this->admin)->get('/hr')->assertInertia(fn ($page) => $page
            ->where('today.onTime', 1)->where('today.late', 1)->where('today.attendanceRate', 50)->where('today.punctualityRate', 50));
        $this->get('/admin')->assertInertia(fn ($page) => $page->where('people.onTime', 1)->where('people.late', 1));
    }

    public function test_the_monthly_attendance_export_is_complete(): void
    {
        $employee = Employee::create(['first_name' => '=HYPERLINK("http://x")', 'last_name' => 'Kebede', 'email' => 'k@example.com', 'hire_date' => '2025-01-01', 'status' => 'Active', 'salary' => 22_000]);
        Attendance::create(['employee_id' => $employee->id, 'date' => now()->toDateString(), 'morning_status' => 'late', 'afternoon_status' => 'present', 'total_credit' => 1]);

        $csv = $this->actingAs($this->admin)->get(route('hr.attendance.monthly-summary.export'))->assertOk()->streamedContent();

        $this->assertStringContainsString('"Late Days",Credits,"Payable Amount"', $csv);
        $this->assertMatchesRegularExpression('/,1,0,1,1,1000\b/', $csv);
        $this->assertStringContainsString("'=HYPERLINK", $csv, 'Text that looks like a formula is neutralised.');
    }

    public function test_every_notification_email_renders(): void
    {
        $employee = Employee::create(['first_name' => 'A', 'last_name' => 'B', 'email' => 'a@example.com', 'hire_date' => '2025-01-01', 'status' => 'Active']);
        $item = InventoryItem::create(['item_no' => 'DRL', 'name' => 'Drill', 'quantity' => 5, 'unit_of_measurement' => 'pcs']);
        $expense = Expense::create(['project_id' => $this->project->id, 'user_id' => $this->admin->id, 'amount' => 10, 'category' => 'Fuel', 'expense_date' => now()->toDateString(), 'status' => 'rejected', 'rejection_reason' => 'No receipt'])->refresh();
        $leave = LeaveRequest::create(['employee_id' => $employee->id, 'start_date' => '2026-12-01', 'end_date' => '2026-12-03', 'reason' => 'Rest', 'status' => 'Rejected', 'rejection_reason' => 'Busy week'])->refresh();
        $loan = InventoryLoan::create(['inventory_item_id' => $item->id, 'employee_id' => $employee->id, 'requested_by_user_id' => $this->admin->id, 'quantity' => 1, 'status' => 'pending', 'requested_at' => now()])->refresh();

        (new NewExpenseRequestMail($expense, $this->admin))->assertSeeInHtml('Fuel');
        (new ExpenseRequestStatusMail($expense, $this->admin))->assertSeeInHtml('No receipt');
        (new NewLeaveRequestMail($leave, $this->admin))->assertSeeInHtml('3 days');
        (new LeaveRequestStatusMail($leave, $this->admin))->assertSeeInHtml('Busy week');
        (new NewInventoryLoanRequestMail($loan, $this->admin))->assertSeeInHtml('Drill');
        (new InventoryLoanStatusMail($loan, $this->admin))->assertSeeInHtml('Drill');
    }

    public function test_the_roles_page_shows_the_real_approval_limits(): void
    {
        config(['approvals.limits.expense.FinancialManager' => 250_000]);

        $this->actingAs($this->admin)->get(route('admin.roles.index'))->assertInertia(fn ($page) => $page
            ->component('Admin/Roles/Index')->has('roles', 4)
            ->where('roles.0.name', 'Administrator')->has('roles.0.users', 1)
            ->where('roles.3.approvals', fn ($approvals) => in_array(['label' => 'Expense', 'limit' => 250_000], json_decode((string) json_encode($approvals), true), false)));

        $this->post('/admin/roles', ['name' => 'Boss'])->assertStatus(405);
        $hr = User::factory()->create()->refresh();
        $hr->assignRole('HumanResourceManager');
        $this->actingAs($hr)->get('/admin/roles')->assertForbidden();
    }
}
