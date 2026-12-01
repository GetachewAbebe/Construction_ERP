<?php

declare(strict_types=1);

namespace App\Services\Projects;

use App\Enums\ChangeOrderStatus;
use App\Models\ChangeOrder;
use App\Models\ChangeOrderLine;
use App\Models\Project;
use App\Models\ProjectCostCode;
use App\Models\User;
use App\Services\Approvals\ApprovalException;
use App\Services\Ledger\Ledger;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

/**
 * Budget baseline, change orders and the cost report (budget vs commitments vs actuals).
 *
 * @phpstan-type CostCodeData array{code: string, name: string, category: string, original_budget?: float|int|string|null}
 * @phpstan-type CostCodeChanges array{name: string, category: string, original_budget?: float|int|string|null}
 * @phpstan-type ChangeOrderData array{title: string, description?: string|null, reason: string, contract_change?: float|int|string|null, lines?: array<int, array{project_cost_code_id: int|string, budget_change: float|int|string}>}
 */
class CostControlService
{
    /**
     * @param  CostCodeData  $data
     */
    public function addCostCode(Project $project, array $data): ProjectCostCode
    {
        $budget = (float) ($data['original_budget'] ?? 0);
        if ($project->isBudgetLocked() && $budget != 0.0) {
            throw ValidationException::withMessages(['original_budget' => 'The budget baseline is locked. Add the cost code with zero budget and fund it through a change order.']);
        }

        return $project->costCodes()->create([
            'code' => trim($data['code']),
            'name' => trim($data['name']),
            'category' => $data['category'],
            'original_budget' => $budget,
        ]);
    }

    /**
     * @param  CostCodeChanges  $data
     */
    public function updateCostCode(ProjectCostCode $costCode, array $data): void
    {
        $project = $costCode->project;
        $budget = isset($data['original_budget']) ? (float) $data['original_budget'] : (float) $costCode->original_budget;
        if ($project->isBudgetLocked() && abs($budget - (float) $costCode->original_budget) > 0.001) {
            throw ValidationException::withMessages(['original_budget' => 'The budget baseline is locked. Change budgets through a change order.']);
        }

        $costCode->update(['name' => $data['name'], 'category' => $data['category'], 'original_budget' => $budget]);
    }

    public function deleteCostCode(ProjectCostCode $costCode): void
    {
        if ($costCode->project->isBudgetLocked()) {
            throw new ApprovalException('The budget baseline is locked; cost codes can no longer be deleted.');
        }

        $inUse = DB::table('journal_lines')->where('project_cost_code_id', $costCode->id)->exists()
            || DB::table('change_order_lines')->where('project_cost_code_id', $costCode->id)->exists();
        if ($inUse) {
            throw new ApprovalException("Cost code {$costCode->code} has transactions and cannot be deleted.");
        }

        $costCode->delete();
    }

    /**
     * Freeze the original budget. From now on budgets change only through approved change orders.
     */
    public function lockBaseline(Project $project, User $user): void
    {
        if ($project->isBudgetLocked()) {
            return;
        }
        if (! $project->costCodes()->exists()) {
            throw new ApprovalException('Add the project cost codes and their budgets before locking the baseline.');
        }

        $project->update([
            'budget_locked_at' => now(),
            'budget_locked_by' => $user->id,
            'budget' => (float) $project->costCodes()->sum('original_budget'),
        ]);
    }

    /**
     * @param  ChangeOrderData  $data
     */
    public function submitChangeOrder(Project $project, array $data, User $user): ChangeOrder
    {
        $lines = array_values(array_filter($data['lines'] ?? [], fn ($l) => (float) $l['budget_change'] != 0.0));
        $contractChange = round((float) ($data['contract_change'] ?? 0), 2);

        if ($lines === [] && $contractChange == 0.0) {
            throw ValidationException::withMessages(['contract_change' => 'A change order must change the contract value or at least one budget line.']);
        }

        $codeIds = $project->costCodes()->pluck('id')->all();
        foreach ($lines as $i => $line) {
            if (! in_array((int) $line['project_cost_code_id'], $codeIds, true)) {
                throw ValidationException::withMessages(["lines.{$i}.project_cost_code_id" => 'Cost code does not belong to this project.']);
            }
        }

        return DB::transaction(function () use ($project, $data, $user, $lines, $contractChange) {
            $co = ChangeOrder::create([
                'change_order_no' => ChangeOrder::nextNumber(),
                'project_id' => $project->id,
                'title' => $data['title'],
                'description' => $data['description'] ?? null,
                'reason' => $data['reason'],
                'contract_change' => $contractChange,
                'status' => ChangeOrderStatus::PendingApproval,
                'submitted_by' => $user->id,
            ]);
            foreach ($lines as $line) {
                ChangeOrderLine::create([
                    'change_order_id' => $co->id,
                    'project_cost_code_id' => (int) $line['project_cost_code_id'],
                    'budget_change' => round((float) $line['budget_change'], 2),
                ]);
            }

            return $co;
        });
    }

    public function approveChangeOrder(ChangeOrder $changeOrder, User $approver): void
    {
        DB::transaction(function () use ($changeOrder, $approver) {
            $co = $this->lockPending($changeOrder);
            Gate::forUser($approver)->authorize('approve', $co);

            foreach ($co->lines as $line) {
                /** @var ProjectCostCode $code */
                $code = ProjectCostCode::whereKey($line->project_cost_code_id)->lockForUpdate()->firstOrFail();
                $newRevised = $code->revisedBudget() + (float) $line->budget_change;
                if ($newRevised < -0.001) {
                    throw new ApprovalException("Change order would make the budget of {$code->code} negative.");
                }
                $code->update(['approved_changes' => round((float) $code->approved_changes + (float) $line->budget_change, 2)]);
            }

            $co->update(['status' => ChangeOrderStatus::Approved, 'approved_by' => $approver->id, 'approved_at' => now()]);
        });
    }

    public function rejectChangeOrder(ChangeOrder $changeOrder, User $approver, string $reason): void
    {
        DB::transaction(function () use ($changeOrder, $approver, $reason) {
            $co = $this->lockPending($changeOrder);
            Gate::forUser($approver)->authorize('reject', $co);
            $co->update(['status' => ChangeOrderStatus::Rejected, 'rejection_reason' => $reason]);
        });
    }

    /**
     * Budget vs commitments vs actual cost per cost code.
     *
     * @return array{rows: list<array<string, mixed>>, totals: array<string, float>, summary: array<string, float|bool>}
     */
    public function report(Project $project): array
    {
        $codes = $project->costCodes()->get();

        // Actual cost from the ledger: expense accounts, by cost code.
        $actuals = DB::table('journal_lines as l')
            ->join('ledger_accounts as a', 'a.id', '=', 'l.ledger_account_id')
            ->where('l.project_id', $project->id)
            ->where('a.type', 'expense')
            ->groupBy('l.project_cost_code_id')
            ->selectRaw('COALESCE(l.project_cost_code_id, 0) as code_id, SUM(l.debit) - SUM(l.credit) as amount')
            ->pluck('amount', 'code_id');

        // Open commitments: ordered but not yet received (excl. VAT), and subcontract balance not yet certified.
        $poOpen = DB::table('purchase_order_items as i')
            ->join('purchase_orders as po', 'po.id', '=', 'i.purchase_order_id')
            ->where('po.project_id', $project->id)
            ->whereNull('po.deleted_at')
            ->whereIn('po.status', ['issued', 'partially_received', 'received'])
            ->groupBy('po.project_cost_code_id')
            ->selectRaw('COALESCE(po.project_cost_code_id, 0) as code_id, SUM(GREATEST(i.quantity - i.quantity_received, 0) * i.unit_price) as amount')
            ->pluck('amount', 'code_id');

        $subOpen = DB::table('subcontractors as s')
            ->leftJoinSub(
                DB::table('subcontractor_certificates')->whereIn('status', ['approved', 'paid'])->whereNull('deleted_at')
                    ->groupBy('subcontractor_id')->selectRaw('subcontractor_id, SUM(gross_amount) as certified'),
                'c', 'c.subcontractor_id', '=', 's.id'
            )
            ->where('s.project_id', $project->id)
            ->whereNull('s.deleted_at')
            ->where('s.status', 'active')
            ->groupBy('s.project_cost_code_id')
            ->selectRaw('COALESCE(s.project_cost_code_id, 0) as code_id, SUM(GREATEST(s.contract_sum - COALESCE(c.certified, 0), 0)) as amount')
            ->pluck('amount', 'code_id');

        $rows = [];
        $keys = ['original_budget', 'approved_changes', 'revised_budget', 'committed', 'actual', 'forecast', 'variance'];
        $totals = array_fill_keys($keys, 0);

        $rowFor = function (?ProjectCostCode $code, string $key) use ($actuals, $poOpen, $subOpen): array {
            $actual = (float) ($actuals[$key] ?? 0);
            $committed = (float) ($poOpen[$key] ?? 0) + (float) ($subOpen[$key] ?? 0);
            $revised = $code ? $code->revisedBudget() : 0.0;
            $forecast = $actual + $committed;

            return [
                'id' => $code?->id,
                'code' => $code->code ?? '—',
                'name' => $code->name ?? 'Unallocated (no cost code)',
                'category' => $code->category ?? null,
                'original_budget' => (float) ($code->original_budget ?? 0),
                'approved_changes' => (float) ($code->approved_changes ?? 0),
                'revised_budget' => $revised,
                'committed' => round($committed, 2),
                'actual' => round($actual, 2),
                'forecast' => round($forecast, 2),
                'variance' => round($revised - $forecast, 2),
                'percent_spent' => $revised > 0 ? round($actual / $revised * 100, 1) : null,
            ];
        };

        foreach ($codes as $code) {
            $rows[] = $rowFor($code, (string) $code->id);
        }
        // Key 0 = transactions without a cost code.
        $unallocated = $rowFor(null, '0');
        if ($unallocated['actual'] != 0.0 || $unallocated['committed'] != 0.0) {
            $rows[] = $unallocated;
        }

        foreach ($rows as $row) {
            foreach ($keys as $k) {
                $totals[$k] += Ledger::toCents($row[$k]);
            }
        }
        $totals = array_map(fn ($c) => $c / 100.0, $totals);

        $variations = (float) $project->changeOrders()->where('status', ChangeOrderStatus::Approved)->sum('contract_change');
        $revenue = (float) DB::table('journal_lines as l')
            ->join('ledger_accounts as a', 'a.id', '=', 'l.ledger_account_id')
            ->where('l.project_id', $project->id)->where('a.type', 'revenue')
            ->selectRaw('COALESCE(SUM(l.credit) - SUM(l.debit), 0) as v')->value('v');
        $revisedContract = round((float) $project->contract_value + $variations, 2);

        return [
            'rows' => $rows,
            'totals' => $totals,
            'summary' => [
                'original_contract' => (float) $project->contract_value,
                'approved_variations' => round($variations, 2),
                'revised_contract' => $revisedContract,
                'revenue_to_date' => round($revenue, 2),
                'cost_to_date' => $totals['actual'],
                'forecast_cost' => $totals['forecast'],
                'forecast_margin' => round($revisedContract - $totals['forecast'], 2),
                'budget_locked' => $project->isBudgetLocked(),
            ],
        ];
    }

    private function lockPending(ChangeOrder $changeOrder): ChangeOrder
    {
        /** @var ChangeOrder $co */
        $co = ChangeOrder::with('lines')->whereKey($changeOrder->id)->lockForUpdate()->firstOrFail();
        if ($co->status !== ChangeOrderStatus::PendingApproval) {
            throw new ApprovalException("Change order {$co->change_order_no} is {$co->status->label()} and is not awaiting approval.");
        }

        return $co;
    }
}
