<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Employee;
use App\Models\Expense;
use App\Models\LeaveRequest;
use App\Models\MusterRoll;
use App\Models\Project;
use App\Models\User;
use App\Services\Approvals\ApprovalQueue;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ApprovalQueueTest extends TestCase
{
    use RefreshDatabase;

    private Project $project;

    protected function setUp(): void
    {
        parent::setUp();

        $this->project = Project::create(['name' => 'Bole Tower', 'budget' => 100_000, 'status' => 'in_progress']);
    }

    private function user(string $role): User
    {
        $user = User::factory()->create()->refresh();
        $user->assignRole($role);

        return $user;
    }

    private function expense(User $by, float $amount, string $status = 'pending'): void
    {
        Expense::create(['project_id' => $this->project->id, 'user_id' => $by->id, 'amount' => $amount, 'category' => 'Other', 'expense_date' => now()->toDateString(), 'status' => $status]);
    }

    /**
     * @return array<string, array{int, float|null}>
     */
    private function queue(User $user): array
    {
        return array_column(array_map(fn (array $row): array => ['label' => $row['label'], 'value' => [$row['count'], $row['amount']]], app(ApprovalQueue::class)->for($user)), 'value', 'label');
    }

    public function test_a_user_sees_what_their_role_decides_except_their_own_requests(): void
    {
        [$admin, $finance, $hr, $inventory] = array_map($this->user(...), ['Administrator', 'FinancialManager', 'HumanResourceManager', 'InventoryManager']);
        $this->expense($finance, 100);
        $this->expense($admin, 40);
        $this->expense($admin, 999, 'approved');
        MusterRoll::create(['muster_roll_no' => 'MR-1', 'project_id' => $this->project->id, 'date' => now()->toDateString(), 'status' => 'submitted', 'total_net_amount' => 500, 'created_by' => $hr->id]);
        foreach ([$hr, $inventory] as $n => $who) {
            $employee = Employee::create(['first_name' => 'E', 'last_name' => (string) $n, 'email' => "e{$n}@example.com", 'hire_date' => '2025-01-01', 'status' => 'Active', 'user_id' => $who->id]);
            LeaveRequest::create(['employee_id' => $employee->id, 'start_date' => '2026-12-01', 'end_date' => '2026-12-02', 'reason' => 'Rest', 'status' => 'Pending']);
        }

        $this->assertSame(['Expenses' => [1, 100.0], 'Muster rolls' => [1, 500.0], 'Leave requests' => [2, null]], $this->queue($admin));
        $this->assertSame(['Expenses' => [1, 40.0], 'Muster rolls' => [1, 500.0]], $this->queue($finance));
        $this->assertSame(['Leave requests' => [1, null]], $this->queue($hr), 'Not their own muster roll or leave.');
        $this->assertSame([], $this->queue($inventory));
    }

    public function test_the_approvals_page_and_badge_are_open_to_every_role(): void
    {
        $this->expense($this->user('Administrator'), 70);
        foreach (['Administrator', 'FinancialManager', 'HumanResourceManager', 'InventoryManager'] as $role) {
            $this->actingAs($this->user($role))->get('/approvals')->assertOk()
                ->assertInertia(fn ($page) => $page->component('Approvals/Index')->where('counts.approvals', in_array($role, ['Administrator', 'FinancialManager'], true) ? 1 : 0));
        }
    }

    public function test_the_admin_dashboard_reads_the_books(): void
    {
        $admin = $this->user('Administrator');
        $this->expense($admin, 250);
        $expense = Expense::firstOrFail();
        $this->actingAs($this->user('FinancialManager'))->post(route('finance.expenses.approve', $expense));

        $this->actingAs($admin)->get('/admin')->assertInertia(fn ($page) => $page
            ->where('money.accrued', fn ($value) => (float) $value === 250.0)
            ->where('money.spentThisMonth', fn ($value) => (float) $value === 250.0)
            ->where('projects.0.spent', fn ($value) => (float) $value === 250.0)
            ->has('cashMovements', 6)->has('attention')->has('people.departments'));
    }
}
