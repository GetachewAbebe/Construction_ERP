<?php

declare(strict_types=1);

namespace Tests\Feature\Finance;

use App\Models\Expense;
use App\Models\JournalEntry;
use App\Models\Project;
use App\Models\User;
use App\Services\Ledger\LedgerReports;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class ExpensePaymentTest extends TestCase
{
    use RefreshDatabase;

    private User $requester;

    private User $approver;

    private User $cashier;

    private Expense $expense;

    protected function setUp(): void
    {
        parent::setUp();

        Role::firstOrCreate(['name' => 'FinancialManager', 'guard_name' => 'web']);
        [$this->requester, $this->approver, $this->cashier] = collect(range(1, 3))->map(function () {
            $u = User::factory()->create(['role' => 'FinancialManager']);
            $u->assignRole('FinancialManager');

            return $u;
        })->all();

        $project = Project::create(['name' => 'Site A', 'budget' => 100_000, 'status' => 'in_progress']);
        $this->expense = Expense::create([
            'project_id' => $project->id, 'user_id' => $this->requester->id, 'amount' => 4_500,
            'category' => 'Transport & Logistics', 'expense_date' => now()->toDateString(), 'status' => 'pending',
        ]);
        $this->actingAs($this->approver)->post(route('finance.expenses.approve', $this->expense));
    }

    public function test_approved_expense_is_unpaid_until_paid_then_accrual_is_cleared(): void
    {
        $this->assertSame('unpaid', Expense::findOrFail($this->expense->id)->payment_status);
        $reports = app(LedgerReports::class);
        $this->assertSame(4_500.0, $reports->accountBalance('accrued_expenses'));

        $this->actingAs($this->cashier)->get(route('finance.expenses.show', $this->expense))
            ->assertInertia(fn ($p) => $p->where('canPay', true)->where('amountOwed', 4500));

        $this->actingAs($this->cashier)->post(route('finance.expenses.pay', $this->expense), [
            'paid_at' => now()->toDateString(), 'payment_method' => 'Cash', 'payment_reference' => 'PCV-0099',
        ])->assertSessionHas('success');

        $expense = Expense::findOrFail($this->expense->id);
        $this->assertSame('paid', $expense->payment_status);
        $this->assertSame($this->cashier->id, $expense->paid_by);

        $entry = JournalEntry::where('source_type', Expense::class)->where('event', 'paid')->firstOrFail();
        $lines = $entry->lines()->with('account')->get()->mapWithKeys(fn ($l) => [$l->account->code => [(float) $l->debit, (float) $l->credit]])->all();
        $this->assertEquals(['2150' => [4_500.0, 0.0], '1010' => [0.0, 4_500.0]], $lines);
        $this->assertSame(0.0, $reports->accountBalance('accrued_expenses'));

        // Cannot be paid twice.
        $this->actingAs($this->cashier)->post(route('finance.expenses.pay', $this->expense), [
            'paid_at' => now()->toDateString(), 'payment_method' => 'Cash',
        ])->assertSessionHas('error');
        $this->assertSame(1, JournalEntry::where('event', 'paid')->count());
    }

    public function test_requester_cannot_pay_their_own_expense(): void
    {
        $this->actingAs($this->requester)->post(route('finance.expenses.pay', $this->expense), [
            'paid_at' => now()->toDateString(), 'payment_method' => 'Cash',
        ])->assertSessionHas('error');

        $this->assertSame('unpaid', Expense::findOrFail($this->expense->id)->payment_status);
    }

    public function test_pending_expense_cannot_be_paid(): void
    {
        $pending = Expense::create([
            'project_id' => $this->expense->project_id, 'user_id' => $this->requester->id, 'amount' => 100,
            'category' => 'Other', 'expense_date' => now()->toDateString(), 'status' => 'pending',
        ]);

        $this->actingAs($this->cashier)->post(route('finance.expenses.pay', $pending), [
            'paid_at' => now()->toDateString(), 'payment_method' => 'Cash',
        ])->assertSessionHas('error');
    }

    public function test_payment_cannot_be_dated_before_the_expense(): void
    {
        $this->actingAs($this->cashier)->post(route('finance.expenses.pay', $this->expense), [
            'paid_at' => now()->subDays(3)->toDateString(), 'payment_method' => 'Cash',
        ])->assertSessionHasErrors('paid_at');
    }

    public function test_historical_settlement_command(): void
    {
        $old = Expense::create([
            'project_id' => $this->expense->project_id, 'user_id' => $this->requester->id, 'amount' => 1_200,
            'category' => 'Materials', 'expense_date' => now()->subMonth()->toDateString(), 'status' => 'pending',
        ]);
        $this->actingAs($this->approver)->post(route('finance.expenses.approve', $old));

        $this->assertSame(2, Artisan::call('expenses:settle-historical'), 'Cut-off is required (INVALID).');

        $this->assertSame(0, Artisan::call('expenses:settle-historical', ['--before' => now()->toDateString(), '--dry-run' => true]));
        $this->assertSame('unpaid', Expense::findOrFail($old->id)->payment_status);

        $this->assertSame(0, Artisan::call('expenses:settle-historical', ['--before' => now()->toDateString(), '--method' => 'Bank Transfer']));

        $old = Expense::findOrFail($old->id);
        $this->assertSame('paid', $old->payment_status);
        $this->assertSame($old->expense_date->toDateString(), $old->paid_at?->toDateString());
        // Today's voucher is after the cut-off and stays unpaid.
        $this->assertSame('unpaid', Expense::findOrFail($this->expense->id)->payment_status);
        $this->assertSame(4_500.0, app(LedgerReports::class)->accountBalance('accrued_expenses'));
        $this->assertSame(-1_200.0, app(LedgerReports::class)->accountBalance('bank'));
    }
}
