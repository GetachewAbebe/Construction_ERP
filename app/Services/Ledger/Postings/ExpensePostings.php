<?php

declare(strict_types=1);

namespace App\Services\Ledger\Postings;

use App\Enums\MusterRollStatus;
use App\Models\Expense;
use App\Models\JournalEntry;
use App\Models\MaintenanceWorkOrder;
use App\Models\MusterRoll;

/** Approved expenses, and paying them out. */
class ExpensePostings extends Posting
{
    /**
     * Approved expense voucher (including approved muster rolls and maintenance work orders).
     *
     *   Dr  expense account for the category
     *   Cr  accrued expenses, inventory (stock parts used), or cash/bank (historical muster roll payouts)
     */
    public function expenseApproved(Expense $expense): ?JournalEntry
    {
        $amount = (float) $expense->amount;
        if ($amount <= 0) {
            return null;
        }

        $expenseAccount = $this->expenseAccountFor((string) $expense->category);
        $lines = [[
            'account' => $expenseAccount,
            'debit' => $amount,
            'memo' => $expense->category,
            'cost_code_id' => $expense->project_cost_code_id,
        ]];

        // Wages are owed from approval and paid later, like any voucher. Only rolls paid before
        // approval was booked (history, posted by ledger:backfill) go straight to cash or bank.
        $musterRoll = MusterRoll::where('expense_id', $expense->id)->where('status', MusterRollStatus::Paid)->first();
        $workOrder = MusterRoll::where('expense_id', $expense->id)->exists() ? null : MaintenanceWorkOrder::where('expense_id', $expense->id)->first();

        if ($musterRoll) {
            $lines[] = [
                'account' => $this->cashOrBank((string) $musterRoll->payment_method),
                'credit' => $amount,
                'memo' => "Wage payout {$musterRoll->muster_roll_no} via {$musterRoll->payment_method}",
            ];
        } elseif ($workOrder) {
            // Spare parts drawn from stock reduce inventory; the rest (labor, external
            // services, non-stock parts) is owed.
            $stockParts = (float) $workOrder->parts()->whereNotNull('inventory_item_id')->sum('total_price');
            $stockParts = min(round($stockParts, 2), $amount);

            $lines[] = ['account' => 'inventory', 'credit' => $stockParts, 'memo' => "Stock parts used on {$workOrder->work_order_no}"];
            $lines[] = ['account' => 'accrued_expenses', 'credit' => round($amount - $stockParts, 2), 'memo' => "Labor & services on {$workOrder->work_order_no}"];
        } else {
            $lines[] = [
                'account' => 'accrued_expenses',
                'credit' => $amount,
                'memo' => $expense->reference_no ? "Ref {$expense->reference_no}" : null,
            ];
        }

        $entry = $this->ledger->post(
            $expense->expense_date ?? now(),
            "Expense #{$expense->id}: ".($expense->description ?: $expense->category),
            $lines,
            $expense,
            self::EVENT_APPROVED,
            $expense->project_id,
            $expense->approved_by,
        );

        // Anything credited to accrued expenses still has to be paid out.
        if ($expense->payment_status === null) {
            $expense->forceFill(['payment_status' => $this->expenseAmountOwed($expense) > 0 ? 'unpaid' : 'paid'])->saveQuietly();
        }

        return $entry;
    }

    /**
     * Amount of an approved expense still owed (credited to accrued expenses when it was approved).
     */
    public function expenseAmountOwed(Expense $expense): float
    {
        $entry = JournalEntry::where('source_type', Expense::class)
            ->where('source_id', $expense->id)
            ->where('event', self::EVENT_APPROVED)
            ->first();
        if (! $entry) {
            return 0.0;
        }

        $accruedId = $this->ledger->account('accrued_expenses')->id;

        return round((float) $entry->lines()->where('ledger_account_id', $accruedId)->sum('credit'), 2);
    }

    /**
     * Expense voucher paid out.
     *
     *   Dr  accrued expenses payable
     *   Cr  cash / bank
     */
    public function expensePaid(Expense $expense): ?JournalEntry
    {
        $amount = $this->expenseAmountOwed($expense);
        if ($amount <= 0) {
            return null;
        }

        return $this->ledger->post(
            $expense->paid_at ?? now(),
            "Payment of expense #{$expense->id}: ".($expense->description ?: $expense->category),
            [
                ['account' => 'accrued_expenses', 'debit' => $amount, 'memo' => $expense->reference_no ? "Ref {$expense->reference_no}" : null],
                ['account' => $this->cashOrBank((string) $expense->payment_method), 'credit' => $amount, 'memo' => trim("{$expense->payment_method} {$expense->payment_reference}")],
            ],
            $expense,
            self::EVENT_PAID,
            $expense->project_id,
            $expense->paid_by,
        );
    }

    public function expenseAccountFor(string $category): string
    {
        $map = (array) config('ledger.expense_categories', []);
        $key = mb_strtolower(trim($category));

        return (string) ($map[$key] ?? config('ledger.accounts.other_expense'));
    }
}
