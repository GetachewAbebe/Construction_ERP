<?php

declare(strict_types=1);

namespace Tests\Feature\Finance;

use App\Models\FiscalPeriod;
use App\Models\InventoryItem;
use App\Models\Project;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\Ledger\Ledger;
use App\Services\Ledger\LedgerReports;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class DashboardFiguresTest extends TestCase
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

    /**
     * @param  list<array{account: string, debit?: int, credit?: int, project_id?: int}>  $lines
     */
    private function book(string $description, array $lines): void
    {
        app(Ledger::class)->post(now(), $description, $lines, postedBy: $this->admin->id);
    }

    public function test_the_balance_sheet_balances_with_this_years_result_in_equity(): void
    {
        $this->book('Opening cash', [['account' => 'bank', 'debit' => 500_000], ['account' => 'opening_balance_equity', 'credit' => 500_000]]);
        $this->book('Certified work', [['account' => 'accounts_receivable', 'debit' => 300_000], ['account' => 'contract_revenue', 'credit' => 300_000]]);
        $this->book('Materials', [['account' => 'materials_cost', 'debit' => 120_000], ['account' => 'accounts_payable', 'credit' => 120_000]]);

        $sheet = app(LedgerReports::class)->balanceSheet();

        $this->assertTrue($sheet['balanced']);
        $this->assertSame(800_000.0, $sheet['total_assets']);
        $this->assertSame(120_000.0, $sheet['total_liabilities']);
        $this->assertSame(180_000.0, $sheet['retained_earnings']);
        $this->assertSame(680_000.0, $sheet['total_equity']);

        $this->actingAs($this->admin)->get(route('finance.ledger.balance-sheet'))->assertOk()
            ->assertInertia(fn ($page) => $page->component('Finance/Ledger/BalanceSheet')->where('report.balanced', true));
    }

    public function test_the_finance_dashboard_reads_balances_and_profit_from_the_ledger(): void
    {
        $this->book('Opening cash', [['account' => 'cash', 'debit' => 40_000], ['account' => 'opening_balance_equity', 'credit' => 40_000]]);
        $this->book('Certified work', [['account' => 'accounts_receivable', 'debit' => 100_000], ['account' => 'contract_revenue', 'credit' => 100_000]]);
        $this->book('Wages', [['account' => 'labor_cost', 'debit' => 25_000], ['account' => 'cash', 'credit' => 25_000]]);

        $this->actingAs($this->admin)->get(route('finance.dashboard'))->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('position.cash', fn ($v) => (float) $v === 15_000.0)
                ->where('position.receivable', fn ($v) => (float) $v === 100_000.0)
                ->where('position.revenue', fn ($v) => (float) $v === 100_000.0)
                ->where('position.profit', fn ($v) => (float) $v === 75_000.0)
                ->where('position.margin', fn ($v) => (float) $v === 75.0)
                ->has('monthly', 6));
    }

    public function test_work_in_progress_measures_billing_against_work_done(): void
    {
        // Contract 1M, budget 800k. Cost 200k spent: 25 % complete, so 250k of work done; 300k billed.
        $project = Project::create(['name' => 'Bole Tower', 'budget' => 800_000, 'contract_value' => 1_000_000, 'status' => 'in_progress']);
        $this->book('Concrete', [['account' => 'materials_cost', 'debit' => 200_000, 'project_id' => $project->id], ['account' => 'accounts_payable', 'credit' => 200_000]]);
        $this->book('IPC 1', [['account' => 'accounts_receivable', 'debit' => 300_000], ['account' => 'contract_revenue', 'credit' => 300_000, 'project_id' => $project->id]]);

        $this->actingAs($this->admin)->get(route('finance.dashboard'))
            ->assertInertia(fn ($page) => $page
                ->where('projects.0.cost', fn ($v) => (float) $v === 200_000.0)
                ->where('projects.0.estimate', fn ($v) => (float) $v === 800_000.0)
                ->where('projects.0.percentComplete', fn ($v) => (float) $v === 25.0)
                ->where('projects.0.earned', fn ($v) => (float) $v === 250_000.0)
                ->where('projects.0.overUnderBilled', fn ($v) => (float) $v === 50_000.0)
                ->where('projects.0.projectedMargin', fn ($v) => (float) $v === 200_000.0)
                ->where('projects.0.overBudget', false));
    }

    public function test_a_project_without_a_contract_value_shows_no_earned_value(): void
    {
        Project::create(['name' => 'Internal yard', 'budget' => 50_000, 'status' => 'in_progress']);

        $this->actingAs($this->admin)->get(route('finance.dashboard'))
            ->assertInertia(fn ($page) => $page->where('projects.0.contract', null)->where('projects.0.overUnderBilled', null)->where('projects.0.projectedMargin', null));
    }

    public function test_items_are_low_on_stock_at_their_own_reorder_level(): void
    {
        config(['inventory.low_stock_threshold' => 5]);
        $warehouse = Warehouse::firstOrCreate(['code' => 'MAIN'], ['name' => 'Main store', 'is_active' => true]);
        $cement = InventoryItem::create(['item_no' => 'C-1', 'name' => 'Cement', 'unit_of_measurement' => 'bags', 'quantity' => 15, 'reorder_level' => 20, 'warehouse_id' => $warehouse->id]);
        InventoryItem::create(['item_no' => 'N-1', 'name' => 'Nails', 'unit_of_measurement' => 'kg', 'quantity' => 15, 'warehouse_id' => $warehouse->id]);
        $rods = InventoryItem::create(['item_no' => 'R-1', 'name' => 'Rods', 'unit_of_measurement' => 'pcs', 'quantity' => 3, 'warehouse_id' => $warehouse->id]);

        $this->assertEqualsCanonicalizing([$cement->id, $rods->id], InventoryItem::lowStock()->pluck('id')->all());
        $this->assertTrue($cement->isLowOnStock());

        $this->actingAs($this->admin)->get(route('inventory.dashboard'))->assertOk()
            ->assertInertia(fn ($page) => $page->where('stock.toReorder', 2)->has('reorder', 2));
        $this->get(route('inventory.items.index', ['status' => 'low_stock']))->assertOk()
            ->assertInertia(fn ($page) => $page->where('totals.low_stock_count', 2)->has('items.data', 2));
    }

    public function test_the_financial_year_starts_on_hamle_1(): void
    {
        config(['ledger.fiscal_year_start' => '07-08']);

        $this->assertSame('2026-07-08', FiscalPeriod::yearStart('2026-12-02')->toDateString());
        $this->assertSame('2026-07-08', FiscalPeriod::yearStart('2026-07-08')->toDateString());
        $this->assertSame('2025-07-08', FiscalPeriod::yearStart('2026-07-07')->toDateString());
    }
}
