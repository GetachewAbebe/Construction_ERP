<?php

declare(strict_types=1);

namespace App\Services\Ledger\Postings;

use App\Models\InventoryLog;
use App\Models\JournalEntry;
use App\Models\MaintenanceWorkOrder;
use App\Models\MaterialIssue;
use App\Models\MaterialReturn;
use App\Services\Ledger\Ledger;

/** Stock leaving, returning to or being revalued in the store. */
class StockPostings extends Posting
{
    /**
     * Stock value changed without a purchase or issue document (count adjustment,
     * opening valuation). Positive value increases inventory.
     *
     *   Dr/Cr inventory
     *   Cr/Dr $counterRole (inventory adjustments, opening balance equity)
     */
    public function inventoryRevalued(InventoryLog $log, string $counterRole, string $description): ?JournalEntry
    {
        $cents = Ledger::toCents($log->value);
        if ($cents === 0) {
            return null;
        }

        $amount = abs($cents) / 100;
        $increase = $cents > 0;

        return $this->ledger->post(
            $log->created_at ?? now(),
            $description,
            [
                ['account' => 'inventory', 'debit' => $increase ? $amount : 0, 'credit' => $increase ? 0 : $amount, 'memo' => $log->remarks],
                ['account' => $counterRole, 'debit' => $increase ? 0 : $amount, 'credit' => $increase ? $amount : 0, 'memo' => $log->reason],
            ],
            $log,
            'valued',
            $log->project_id,
        );
    }

    /**
     * Stock parts used on a work order that is not charged to a project.
     *
     *   Dr  equipment maintenance
     *   Cr  inventory
     */
    public function workOrderPartsIssued(MaintenanceWorkOrder $workOrder, float $value): ?JournalEntry
    {
        if ($value <= 0) {
            return null;
        }

        return $this->ledger->post(
            $workOrder->completed_date ?? now(),
            "Stock parts used on work order {$workOrder->work_order_no}",
            [
                ['account' => 'maintenance_cost', 'debit' => $value, 'memo' => $workOrder->title],
                ['account' => 'inventory', 'credit' => $value, 'memo' => $workOrder->work_order_no],
            ],
            $workOrder,
            'parts_issued',
            null,
            $workOrder->completed_by,
        );
    }

    /**
     * Materials issued from store to a project (store issue voucher).
     *
     *   Dr  materials cost (project)
     *   Cr  inventory
     */
    public function materialIssued(MaterialIssue $issue): ?JournalEntry
    {
        $value = (float) $issue->total_value;
        if ($value <= 0) {
            return null;
        }

        return $this->ledger->post(
            $issue->issue_date,
            "Store issue {$issue->issue_no} to {$issue->issued_to}",
            [
                ['account' => 'materials_cost', 'debit' => $value, 'memo' => $issue->purpose, 'cost_code_id' => $issue->project_cost_code_id],
                ['account' => 'inventory', 'credit' => $value, 'memo' => $issue->issue_no],
            ],
            $issue,
            'issued',
            $issue->project_id,
            $issue->issued_by,
        );
    }

    /**
     * Unused materials returned from site to store.
     *
     *   Dr  inventory
     *   Cr  materials cost (project / cost code that was charged by the issue)
     */
    public function materialReturned(MaterialReturn $return): ?JournalEntry
    {
        $value = (float) $return->total_value;
        if ($value <= 0) {
            return null;
        }
        $issue = $return->issue;

        return $this->ledger->post(
            $return->return_date,
            "Material return {$return->return_no} (issue {$issue->issue_no})",
            [
                ['account' => 'inventory', 'debit' => $value, 'memo' => $return->return_no],
                ['account' => 'materials_cost', 'credit' => $value, 'memo' => $return->reason, 'cost_code_id' => $issue->project_cost_code_id],
            ],
            $return,
            self::EVENT_RECEIVED,
            $issue->project_id,
            $return->received_by,
        );
    }
}
