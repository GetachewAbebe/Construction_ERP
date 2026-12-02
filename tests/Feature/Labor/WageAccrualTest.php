<?php

declare(strict_types=1);

namespace Tests\Feature\Labor;

use App\Models\Expense;
use App\Models\MusterRoll;
use App\Models\Project;
use App\Models\User;
use App\Services\Ledger\LedgerReports;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

/** Approved wages are project cost owed to the workers; the payout settles them. */
class WageAccrualTest extends TestCase
{
    use RefreshDatabase;

    private Project $project;

    private User $finance;

    protected function setUp(): void
    {
        parent::setUp();

        foreach (['Administrator', 'FinancialManager'] as $role) {
            Role::firstOrCreate(['name' => $role, 'guard_name' => 'web']);
        }
        $this->finance = User::factory()->create(['role' => 'FinancialManager']);
        $this->finance->assignRole('FinancialManager');
        $this->project = Project::create(['name' => 'Bole Tower', 'budget' => 500_000, 'status' => 'in_progress']);
    }

    private function roll(float $amount, string $status = 'submitted'): MusterRoll
    {
        return MusterRoll::create(['muster_roll_no' => 'MR-'.uniqid(), 'project_id' => $this->project->id, 'date' => now()->toDateString(), 'status' => $status, 'total_net_amount' => $amount, 'created_by' => User::factory()->create()->id]);
    }

    private function balance(string $role): float
    {
        return app(LedgerReports::class)->accountBalance($role);
    }

    public function test_approval_books_the_wages_as_owed_and_the_payout_settles_them(): void
    {
        $roll = $this->roll(12_000);

        $this->actingAs($this->finance)->post(route('labor.muster-rolls.approve', $roll))->assertSessionHas('success');

        $roll->refresh();
        $this->assertNotNull($roll->expense_id);
        $this->assertSame('unpaid', Expense::findOrFail($roll->expense_id)->payment_status);
        $this->assertSame(12_000.0, $this->balance('labor_cost'));
        $this->assertSame(12_000.0, $this->balance('accrued_expenses'));
        $this->assertSame(0.0, $this->balance('cash'));

        // On the dashboard the wages are now cost, no longer a commitment.
        $this->get(route('finance.dashboard'))->assertInertia(fn ($page) => $page
            ->where('projects.0.cost', fn ($v) => (float) $v === 12_000.0)
            ->where('projects.0.committed', fn ($v) => (float) $v === 0.0));

        $this->post(route('labor.muster-rolls.payout', $roll), ['payment_method' => 'cash'])->assertSessionHas('success');

        $this->assertSame('paid', $roll->fresh()?->status->value);
        $this->assertSame('paid', Expense::findOrFail($roll->expense_id)->payment_status);
        $this->assertSame(12_000.0, $this->balance('labor_cost'));
        $this->assertSame(0.0, $this->balance('accrued_expenses'));
        $this->assertSame(-12_000.0, $this->balance('cash'));
    }

    public function test_a_roll_approved_before_accrual_is_booked_and_settled_at_payout(): void
    {
        $roll = $this->roll(5_000, 'approved');

        $this->actingAs($this->finance)->post(route('labor.muster-rolls.payout', $roll), ['payment_method' => 'cash'])->assertSessionHas('success');

        $this->assertSame(5_000.0, $this->balance('labor_cost'));
        $this->assertSame(0.0, $this->balance('accrued_expenses'));
        $this->assertSame(-5_000.0, $this->balance('cash'));
        $this->assertSame(1, Expense::count());
    }

    public function test_the_backfill_books_rolls_approved_before_accrual(): void
    {
        $roll = $this->roll(7_500, 'approved');

        // Run twice: the second run must not book the wages again.
        $this->assertSame(0, Artisan::call('ledger:backfill'));
        $this->assertSame(0, Artisan::call('ledger:backfill'));

        $this->assertNotNull($roll->fresh()?->expense_id);
        $this->assertSame(7_500.0, $this->balance('labor_cost'));
        $this->assertSame(7_500.0, $this->balance('accrued_expenses'));
    }

    public function test_wages_are_paid_from_the_muster_roll_not_the_expense(): void
    {
        $roll = $this->roll(3_000);
        $this->actingAs($this->finance)->post(route('labor.muster-rolls.approve', $roll));
        $expense = Expense::findOrFail($roll->fresh()?->expense_id);

        $this->post(route('finance.expenses.pay', $expense), ['paid_at' => now()->toDateString(), 'payment_method' => 'Cash'])
            ->assertSessionHas('error');

        $this->assertSame('unpaid', $expense->fresh()?->payment_status);
        $this->assertSame(3_000.0, $this->balance('accrued_expenses'));
    }

    public function test_the_muster_roll_pages_open_once_a_roll_has_its_wage_expense(): void
    {
        $roll = $this->roll(4_000);
        $this->actingAs($this->finance)->post(route('labor.muster-rolls.approve', $roll));

        $this->get(route('labor.muster-rolls.index'))->assertOk();
        $this->get(route('labor.muster-rolls.show', $roll))->assertOk();
    }

    public function test_an_approved_roll_cannot_be_deleted(): void
    {
        $roll = $this->roll(2_000);
        $this->actingAs($this->finance)->post(route('labor.muster-rolls.approve', $roll));

        $admin = User::factory()->create(['role' => 'Administrator']);
        $admin->assignRole('Administrator');
        $this->actingAs($admin)->delete(route('labor.muster-rolls.destroy', $roll))->assertSessionHas('error');

        $this->assertNotNull($roll->fresh());
    }
}
