<?php

declare(strict_types=1);

namespace App\Services\Dashboards;

use App\Enums\ChangeOrderStatus;
use App\Enums\ProjectStatus;
use App\Models\ChangeOrder;
use App\Models\FiscalPeriod;
use App\Models\Project;
use App\Models\ProjectCostCode;
use App\Services\Ledger\LedgerReports;
use App\Services\MonthlyTotals;
use App\Services\Payables\PayablesService;
use App\Services\Projects\Commitments;
use App\Services\Projects\ContractSettlementService;
use Illuminate\Support\Carbon;

/**
 * Figures for the finance dashboard. Money balances and results are read from the ledger,
 * so they agree with the trial balance; documents are read only for what the ledger cannot
 * know yet (commitments, due dates).
 */
class FinanceOverview
{
    public function __construct(
        private readonly LedgerReports $reports,
        private readonly Commitments $commitments,
        private readonly PayablesService $payables,
        private readonly ContractSettlementService $settlement,
    ) {}

    /**
     * Headline balances and this year's result.
     *
     * @return array<string, float|string|array<string, list<float>>>
     */
    public function position(): array
    {
        $from = FiscalPeriod::yearStart();
        $result = $this->reports->profitAndLoss($from, now());
        $revenue = $result['total_revenue'];

        $b = $this->reports->balances([
            'cash', 'bank', 'accounts_receivable', 'retention_receivable', 'accounts_payable', 'subcontractor_payable',
            'accrued_expenses', 'vat_output', 'vat_input', 'withholding_tax', 'income_tax_payable', 'pension_payable',
        ]);

        return [
            'cash' => $b['cash'] + $b['bank'],
            'receivable' => $b['accounts_receivable'],
            'retention' => $b['retention_receivable'],
            'payable' => $b['accounts_payable'] + $b['subcontractor_payable'],
            'accrued' => $b['accrued_expenses'],
            'taxesOwed' => $b['vat_output'] - $b['vat_input'] + $b['withholding_tax'] + $b['income_tax_payable'] + $b['pension_payable'],
            'revenue' => $revenue,
            'cost' => $result['total_expenses'],
            'profit' => $result['net_profit'],
            'margin' => $revenue > 0 ? round($result['net_profit'] / $revenue * 100, 1) : 0.0,
            'periodStart' => $from->toDateString(),
            'history' => $this->history(),
        ];
    }

    /**
     * Month-end balances for the last six months, oldest first: the shape behind each headline figure.
     *
     * @return array{cash: list<float>, receivable: list<float>, payable: list<float>}
     */
    public function history(): array
    {
        $h = $this->reports->balanceHistory(['cash', 'bank', 'accounts_receivable', 'accounts_payable', 'subcontractor_payable']);
        $sum = fn (string $a, string $b): array => array_map(fn (float $x, float $y): float => round($x + $y, 2), $h[$a], $h[$b]);

        return [
            'cash' => $sum('cash', 'bank'),
            'receivable' => $h['accounts_receivable'],
            'payable' => $sum('accounts_payable', 'subcontractor_payable'),
        ];
    }

    /**
     * Revenue and cost per month for the chart, oldest first.
     *
     * @return list<array{month: string, revenue: float, cost: float}>
     */
    public function monthlyResult(): array
    {
        $months = MonthlyTotals::months();
        $rows = $this->reports->monthlyRevenueAndCost($months[0]);

        return array_map(fn (Carbon $month): array => [
            'month' => $month->format('M Y'),
            'revenue' => round($rows[$month->format('Y-m')]['revenue'] ?? 0.0, 2),
            'cost' => round($rows[$month->format('Y-m')]['cost'] ?? 0.0, 2),
        ], $months);
    }

    /**
     * Amounts owed to and by the company, by age past the due date.
     *
     * @return array{receivable: array<string, float>, payable: array<string, float>}
     */
    public function aging(): array
    {
        $keys = ['current', 'd1_30', 'd31_60', 'd61_90', 'd90_plus', 'total'];
        $pick = fn (array $totals): array => array_map('floatval', array_intersect_key($totals, array_flip($keys)));

        return [
            'receivable' => $pick($this->settlement->receivablesAging()['totals']),
            'payable' => $pick($this->payables->aging()['totals']),
        ];
    }

    /**
     * Work-in-progress schedule of the open projects: the standard construction view of
     * whether each job is billed ahead of or behind the work done, and what it will earn.
     *
     * Percent complete is cost-to-cost: cost to date over estimated cost at completion, where
     * the estimate is the larger of the revised budget and cost to date plus open commitments.
     *
     * @return list<array<string, mixed>>
     */
    public function workInProgress(): array
    {
        $projects = Project::with('milestones')->whereIn('status', ProjectStatus::open())->orderByDesc('contract_value')->orderByDesc('budget')->get();
        if ($projects->isEmpty()) {
            return [];
        }

        $ids = array_values(array_map('intval', $projects->modelKeys()));
        $ledger = $this->reports->projectRevenueAndCost($ids);
        $committed = $this->commitments->totalByProject($ids);
        $budgets = ProjectCostCode::whereIn('project_id', $ids)->groupBy('project_id')
            ->selectRaw('project_id, SUM(original_budget + approved_changes) AS total')->pluck('total', 'project_id');
        $variations = ChangeOrder::whereIn('project_id', $ids)->where('status', ChangeOrderStatus::Approved)->groupBy('project_id')
            ->selectRaw('project_id, SUM(contract_change) AS total')->pluck('total', 'project_id');

        return array_values($projects->map(function (Project $project) use ($ledger, $committed, $budgets, $variations): array {
            $contract = (float) $project->contract_value > 0 ? round((float) $project->contract_value + (float) ($variations[$project->id] ?? 0), 2) : null;
            $budget = (float) ($budgets[$project->id] ?? 0) ?: (float) $project->budget;
            $cost = round($ledger[$project->id]['cost'] ?? 0.0, 2);
            $billed = round($ledger[$project->id]['revenue'] ?? 0.0, 2);
            $open = $committed[$project->id] ?? 0.0;
            $estimate = round(max($budget, $cost + $open), 2);
            $complete = $estimate > 0 ? min(1.0, $cost / $estimate) : 0.0;
            $earned = $contract !== null ? round($contract * $complete, 2) : null;

            return [
                'id' => $project->id,
                'name' => $project->name,
                'location' => $project->location,
                'status' => $project->status->label(),
                'contract' => $contract,
                'budget' => round($budget, 2),
                'cost' => $cost,
                'committed' => round($open, 2),
                'estimate' => $estimate,
                'percentComplete' => round($complete * 100, 1),
                'physicalProgress' => $project->milestones->isEmpty() ? null : $project->physical_progress_percentage,
                'billed' => $billed,
                'earned' => $earned,
                // Positive: billed ahead of the work (a liability); negative: work not yet billed (an asset).
                'overUnderBilled' => $earned !== null ? round($billed - $earned, 2) : null,
                'projectedMargin' => $contract !== null ? round($contract - $estimate, 2) : null,
                'overBudget' => $budget > 0 && $cost + $open > $budget,
            ];
        })->all());
    }
}
