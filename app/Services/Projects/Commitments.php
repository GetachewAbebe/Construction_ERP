<?php

declare(strict_types=1);

namespace App\Services\Projects;

use App\Enums\MusterRollStatus;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;

/**
 * Cost the company is committed to but has not yet booked as actual cost:
 * the one definition shared by project cost control and the finance dashboard.
 *
 * Every method returns amounts keyed by project id or cost code id (0 = no cost code).
 */
class Commitments
{
    public const BY_PROJECT = 'project_id';

    public const BY_COST_CODE = 'project_cost_code_id';

    /**
     * Ordered but not yet received, excluding VAT.
     *
     * @param  list<int>  $projectIds
     * @return array<int, float>
     */
    public function openPurchaseOrders(array $projectIds, string $by = self::BY_PROJECT): array
    {
        return $this->keyed(DB::table('purchase_order_items as i')
            ->join('purchase_orders as po', 'po.id', '=', 'i.purchase_order_id')
            ->whereIn('po.project_id', $projectIds)
            ->whereNull('po.deleted_at')
            ->whereIn('po.status', ['issued', 'partially_received', 'received'])
            ->groupBy("po.{$by}")
            ->selectRaw("COALESCE(po.{$by}, 0) AS k, SUM(GREATEST(i.quantity - i.quantity_received, 0) * i.unit_price) AS amount"));
    }

    /**
     * Subcontract sums not yet certified, on active subcontracts.
     *
     * @param  list<int>  $projectIds
     * @return array<int, float>
     */
    public function openSubcontracts(array $projectIds, string $by = self::BY_PROJECT): array
    {
        return $this->keyed(DB::table('subcontractors as s')
            ->leftJoinSub(
                DB::table('subcontractor_certificates')->whereIn('status', ['approved', 'paid'])->whereNull('deleted_at')
                    ->groupBy('subcontractor_id')->selectRaw('subcontractor_id, SUM(gross_amount) AS certified'),
                'c', 'c.subcontractor_id', '=', 's.id'
            )
            ->whereIn('s.project_id', $projectIds)
            ->whereNull('s.deleted_at')
            ->where('s.status', 'active')
            ->groupBy("s.{$by}")
            ->selectRaw("COALESCE(s.{$by}, 0) AS k, SUM(GREATEST(s.contract_sum - COALESCE(c.certified, 0), 0)) AS amount"));
    }

    /**
     * Approved daily-wage rolls not yet paid. They reach the ledger only when paid out,
     * so until then they are a commitment. Muster rolls carry no cost code.
     *
     * @param  list<int>  $projectIds
     * @return array<int, float>
     */
    public function unpaidWages(array $projectIds): array
    {
        return $this->keyed(DB::table('muster_rolls')
            ->whereIn('project_id', $projectIds)
            ->where('status', MusterRollStatus::Approved->value)
            ->whereNull('expense_id')
            ->whereNull('deleted_at')
            ->groupBy('project_id')
            ->selectRaw('project_id AS k, SUM(total_net_amount) AS amount'));
    }

    /**
     * All commitments per project.
     *
     * @param  list<int>  $projectIds
     * @return array<int, float>
     */
    public function totalByProject(array $projectIds): array
    {
        $totals = [];
        foreach ([$this->openPurchaseOrders($projectIds), $this->openSubcontracts($projectIds), $this->unpaidWages($projectIds)] as $part) {
            foreach ($part as $projectId => $amount) {
                $totals[$projectId] = round(($totals[$projectId] ?? 0.0) + $amount, 2);
            }
        }

        return $totals;
    }

    /**
     * @return array<int, float>
     */
    private function keyed(Builder $query): array
    {
        return $query->pluck('amount', 'k')->map(fn (mixed $amount): float => (float) $amount)->all();
    }
}
