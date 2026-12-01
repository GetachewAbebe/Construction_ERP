<?php

declare(strict_types=1);

namespace Tests\Feature\Finance;

use App\Models\ChangeOrder;
use App\Models\Expense;
use App\Models\Project;
use App\Models\ProjectCostCode;
use App\Models\Subcontractor;
use App\Models\User;
use App\Models\Vendor;
use App\Services\Projects\CostControlService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Collection;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class ProjectCostControlTest extends TestCase
{
    use RefreshDatabase;

    private User $pm;

    private User $finance;

    private Project $project;

    protected function setUp(): void
    {
        parent::setUp();

        foreach (['Administrator', 'FinancialManager'] as $role) {
            Role::firstOrCreate(['name' => $role, 'guard_name' => 'web']);
        }
        $this->pm = User::factory()->create(['role' => 'Administrator']);
        $this->pm->assignRole('Administrator');
        $this->finance = User::factory()->create(['role' => 'FinancialManager']);
        $this->finance->assignRole('FinancialManager');

        $this->project = Project::create(['name' => 'Bole Tower', 'budget' => 0, 'contract_value' => 10_000_000, 'status' => 'in_progress']);
    }

    private function url(string $suffix = ''): string
    {
        return "/finance/projects/{$this->project->id}/cost-control{$suffix}";
    }

    private function addCode(string $code, string $name, float $budget, string $category = 'materials'): ProjectCostCode
    {
        $this->actingAs($this->pm)->post($this->url('/cost-codes'), compact('code', 'name', 'category') + ['original_budget' => $budget])
            ->assertSessionHasNoErrors();

        return ProjectCostCode::where('project_id', $this->project->id)->where('code', $code)->firstOrFail();
    }

    public function test_baseline_lock_freezes_budgets_until_a_change_order_is_approved(): void
    {
        $concrete = $this->addCode('03', 'Concrete works', 4_000_000);
        $finishes = $this->addCode('09', 'Finishes', 2_000_000);

        $this->actingAs($this->pm)->post($this->url('/lock-baseline'))->assertSessionHas('success');
        $project = Project::findOrFail($this->project->id);
        $this->assertTrue($project->isBudgetLocked());
        $this->assertEquals(6_000_000, (float) $project->budget, 'Project budget becomes the sum of the baseline.');

        // Locked: direct budget edits and funded new codes are refused.
        $this->actingAs($this->pm)->put($this->url("/cost-codes/{$concrete->id}"), ['name' => 'Concrete works', 'category' => 'materials', 'original_budget' => 4_500_000])
            ->assertSessionHasErrors('original_budget');
        $this->actingAs($this->pm)->post($this->url('/cost-codes'), ['code' => '05', 'name' => 'Steel', 'category' => 'materials', 'original_budget' => 100])
            ->assertSessionHasErrors('original_budget');
        $this->actingAs($this->pm)->put("/finance/projects/{$project->id}", ['name' => 'Bole Tower', 'status' => 'in_progress', 'contract_value' => 12_000_000, 'budget' => 6_000_000])
            ->assertSessionHas('error');

        // Variation: +800k contract, +500k concrete, -100k finishes.
        $this->actingAs($this->pm)->post($this->url('/change-orders'), [
            'title' => 'Additional basement level', 'reason' => 'client_instruction', 'contract_change' => 800_000,
            'lines' => [
                ['project_cost_code_id' => $concrete->id, 'budget_change' => 500_000],
                ['project_cost_code_id' => $finishes->id, 'budget_change' => -100_000],
            ],
        ])->assertSessionHas('success');
        $co = ChangeOrder::firstOrFail();
        $this->assertSame('pending_approval', $co->status->value);

        // The submitter cannot approve their own change order.
        $this->actingAs($this->pm)->post($this->url("/change-orders/{$co->id}/approve"))->assertSessionHas('error');
        $this->assertEquals(0, (float) $concrete->fresh()?->approved_changes);

        $this->actingAs($this->finance)->post($this->url("/change-orders/{$co->id}/approve"))->assertSessionHas('success');

        $this->assertSame(4_500_000.0, ProjectCostCode::findOrFail($concrete->id)->revisedBudget());
        $this->assertSame(1_900_000.0, ProjectCostCode::findOrFail($finishes->id)->revisedBudget());
        $summary = app(CostControlService::class)->report(Project::findOrFail($this->project->id))['summary'];
        $this->assertSame(10_800_000.0, $summary['revised_contract']);
    }

    public function test_change_order_cannot_make_a_budget_negative(): void
    {
        $code = $this->addCode('01', 'Preliminaries', 100_000);
        $this->actingAs($this->pm)->post($this->url('/change-orders'), [
            'title' => 'Cut', 'reason' => 'internal', 'lines' => [['project_cost_code_id' => $code->id, 'budget_change' => -150_000]],
        ]);
        $co = ChangeOrder::firstOrFail();

        $this->actingAs($this->finance)->post($this->url("/change-orders/{$co->id}/approve"))->assertSessionHas('error');
        $this->assertSame('pending_approval', ChangeOrder::findOrFail($co->id)->status->value);
    }

    public function test_report_shows_actuals_commitments_forecast_and_variance_by_cost_code(): void
    {
        $concrete = $this->addCode('03', 'Concrete works', 1_000_000);
        $masonry = $this->addCode('04', 'Masonry', 300_000, 'subcontract');

        // Actual: approved expense tagged to concrete (posted to the ledger).
        $requester = User::factory()->create();
        $tagged = Expense::create(['project_id' => $this->project->id, 'project_cost_code_id' => $concrete->id, 'user_id' => $requester->id, 'amount' => 200_000, 'category' => 'Materials', 'expense_date' => now()->toDateString(), 'status' => 'pending']);
        $untagged = Expense::create(['project_id' => $this->project->id, 'user_id' => $requester->id, 'amount' => 5_000, 'category' => 'Other', 'expense_date' => now()->toDateString(), 'status' => 'pending']);
        foreach ([$tagged, $untagged] as $e) {
            $this->actingAs($this->finance)->post(route('finance.expenses.approve', $e));
        }

        // Commitment: PO for concrete, 100 m3 @ 3,000, none received yet.
        $vendor = Vendor::create(['name' => 'Readymix', 'code' => 'RMX', 'is_active' => true]);
        $this->actingAs($this->pm)->post(route('inventory.purchase-orders.store'), [
            'vendor_id' => $vendor->id, 'project_id' => $this->project->id, 'project_cost_code_id' => $concrete->id,
            'order_date' => now()->toDateString(), 'tax_rate' => 15,
            'items' => [['item_name' => 'C25 concrete', 'unit_of_measurement' => 'm3', 'quantity' => 100, 'unit_price' => 3_000]],
        ])->assertSessionHasNoErrors();

        // Commitment: masonry subcontract 250k, nothing certified yet.
        Subcontractor::create(['project_id' => $this->project->id, 'project_cost_code_id' => $masonry->id, 'name' => 'Abay Masonry', 'trade' => 'Masonry', 'contract_sum' => 250_000, 'status' => 'active']);

        $report = app(CostControlService::class)->report(Project::findOrFail($this->project->id));
        /** @var array<string, array{actual: float, committed: float, forecast: float, variance: float, percent_spent: float|null}> $rows */
        $rows = collect($report['rows'])->keyBy('code')->all();

        $this->assertSame(200_000.0, $rows['03']['actual']);
        $this->assertSame(300_000.0, $rows['03']['committed']);
        $this->assertSame(500_000.0, $rows['03']['forecast']);
        $this->assertSame(500_000.0, $rows['03']['variance']);
        $this->assertSame(20.0, $rows['03']['percent_spent']);

        $this->assertSame(250_000.0, $rows['04']['committed']);
        $this->assertSame(50_000.0, $rows['04']['variance']);

        $this->assertSame(5_000.0, $rows['—']['actual'], 'Costs without a cost code are shown as unallocated.');
        $this->assertSame(755_000.0, $report['totals']['forecast']);
        $this->assertSame(10_000_000.0 - 755_000.0, $report['summary']['forecast_margin']);
    }

    public function test_cost_code_must_belong_to_the_selected_project(): void
    {
        $other = Project::create(['name' => 'Mall', 'budget' => 0, 'status' => 'in_progress']);
        $foreign = ProjectCostCode::create(['project_id' => $other->id, 'code' => 'X', 'name' => 'Other', 'category' => 'other']);

        $this->actingAs($this->pm)->post(route('finance.expenses.store'), [
            'project_id' => $this->project->id, 'project_cost_code_id' => $foreign->id,
            'amount' => 100, 'category' => 'Materials', 'expense_date' => now()->toDateString(),
        ])->assertSessionHasErrors('project_cost_code_id');
    }

    public function test_used_cost_codes_cannot_be_deleted(): void
    {
        $code = $this->addCode('03', 'Concrete', 1_000);
        $expense = Expense::create(['project_id' => $this->project->id, 'project_cost_code_id' => $code->id, 'user_id' => User::factory()->create()->id, 'amount' => 100, 'category' => 'Materials', 'expense_date' => now()->toDateString(), 'status' => 'pending']);
        $this->actingAs($this->finance)->post(route('finance.expenses.approve', $expense));

        $this->actingAs($this->pm)->delete($this->url("/cost-codes/{$code->id}"))->assertSessionHas('error');
        $this->assertNotNull(ProjectCostCode::find($code->id));
    }

    public function test_cost_control_page_renders(): void
    {
        $this->addCode('03', 'Concrete', 1_000);

        $this->actingAs($this->finance)->get($this->url())->assertOk()
            ->assertInertia(fn ($p) => $p->component('Finance/Projects/CostControl')->has('report.rows', 1));
    }

    public function test_expenses_can_be_booked_on_planned_and_running_projects_only(): void
    {
        $planned = Project::create(['name' => 'Planned Site', 'budget' => 0, 'status' => 'planned']);
        $closed = Project::create(['name' => 'Closed Site', 'budget' => 0, 'status' => 'completed']);

        $this->actingAs($this->finance)->get(route('finance.expenses.create'))
            ->assertInertia(fn ($p) => $p->where('projects', function (Collection $projects) use ($planned, $closed): bool {
                $ids = $projects->pluck('id');

                return $ids->contains($planned->id) && ! $ids->contains($closed->id);
            }));
    }
}
