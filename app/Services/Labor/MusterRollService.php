<?php

declare(strict_types=1);

namespace App\Services\Labor;

use App\Enums\ExpenseStatus;
use App\Enums\MusterRollStatus;
use App\Models\Expense;
use App\Models\MusterRoll;
use App\Models\MusterRollItem;
use App\Models\User;
use App\Services\Approvals\ApprovalException;
use App\Services\Ledger\Postings\ExpensePostings;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

/**
 * Daily casual labour wage sheets: submitted by the site, approved by someone else
 * (within their limit), then paid out.
 *
 * Approval books the wages as project labour cost, owed to the workers (accrued expenses);
 * the payout settles that from cash or bank. Each roll has one linked expense voucher.
 *
 * @phpstan-type MusterRollData array{project_id: int|string, date: string, title?: string|null, supervisor_id?: int|string|null, notes?: string|null, status?: string|null, items: array<int, array{casual_laborer_id: int|string, trade: string, attendance_status: string, days_worked: float|int|string, daily_rate: float|int|string, overtime_hours?: float|int|string|null, overtime_rate?: float|int|string|null, deduction_amount?: float|int|string|null, task_assigned?: string|null, remarks?: string|null}>}
 * @phpstan-type PayoutData array{payment_method: string, payout_reference?: string|null}
 */
class MusterRollService
{
    public function __construct(private readonly ExpensePostings $expensePostings) {}

    /**
     * @param  MusterRollData  $data
     */
    public function create(array $data, User $author): MusterRoll
    {
        return DB::transaction(function () use ($data, $author) {
            $roll = MusterRoll::create([
                'muster_roll_no' => MusterRoll::generateMusterRollNo(),
                'project_id' => $data['project_id'],
                'date' => $data['date'],
                'title' => $data['title'] ?? 'Daily Site Labor Muster Roll',
                'supervisor_id' => $data['supervisor_id'] ?? $author->id,
                'status' => $data['status'] ?? MusterRollStatus::Submitted,
                'notes' => $data['notes'] ?? null,
                'created_by' => $author->id,
            ]);

            foreach ($data['items'] as $line) {
                $item = new MusterRollItem([
                    'muster_roll_id' => $roll->id,
                    'casual_laborer_id' => $line['casual_laborer_id'],
                    'trade' => $line['trade'],
                    'attendance_status' => $line['attendance_status'],
                    'days_worked' => $line['days_worked'],
                    'daily_rate' => $line['daily_rate'],
                    'overtime_hours' => $line['overtime_hours'] ?? 0,
                    'overtime_rate' => $line['overtime_rate'] ?? 0,
                    'deduction_amount' => $line['deduction_amount'] ?? 0,
                    'task_assigned' => $line['task_assigned'] ?? null,
                    'remarks' => $line['remarks'] ?? null,
                ]);
                $item->computeAmounts();
                $item->save();
            }

            $this->refreshTotals($roll);

            return $roll;
        });
    }

    public function approve(MusterRoll $musterRoll, User $approver): MusterRoll
    {
        return DB::transaction(function () use ($musterRoll, $approver) {
            $roll = $this->lock($musterRoll);
            if ($roll->status !== MusterRollStatus::Submitted) {
                throw new ApprovalException("Muster roll {$roll->muster_roll_no} is {$roll->status->label()} and is not awaiting approval.");
            }

            Gate::forUser($approver)->authorize('approve', $roll);

            $roll->update([
                'status' => MusterRollStatus::Approved,
                'approved_by' => $approver->id,
                'approved_at' => now(),
            ]);
            $this->accrue($roll);

            return $roll;
        });
    }

    /**
     * Book an approved roll's wages as project cost owed to the workers:
     * Dr labour cost / Cr accrued expenses, through its expense voucher. Safe to repeat.
     */
    public function accrue(MusterRoll $roll): Expense
    {
        return DB::transaction(function () use ($roll): Expense {
            $expense = Expense::findOr($roll->expense_id, fn () => new Expense);
            if (! $expense->exists) {
                $description = "Site casual labour: {$roll->muster_roll_no} - {$roll->total_workers} workers on {$roll->date->format('d M Y')}";
                $expense->fill([
                    'project_id' => $roll->project_id,
                    'user_id' => $roll->created_by ?? $roll->approved_by,
                    'amount' => $roll->total_net_amount,
                    'category' => 'Labor',
                    'description' => $roll->title ? "{$description} ({$roll->title})" : $description,
                    'expense_date' => $roll->date,
                    'reference_no' => $roll->muster_roll_no,
                    'status' => ExpenseStatus::Approved->value,
                    'approved_by' => $roll->approved_by,
                ])->save();
                $roll->update(['expense_id' => $expense->id]);
            }

            $this->expensePostings->expenseApproved($expense);

            return $expense;
        });
    }

    /**
     * Pay the workers: settles the wages booked at approval (Dr accrued expenses / Cr cash or bank).
     * Rolls approved before approval booked them are booked here first.
     *
     * @param  PayoutData  $data
     */
    public function pay(MusterRoll $musterRoll, array $data, User $payer): Expense
    {
        return DB::transaction(function () use ($musterRoll, $data, $payer) {
            $roll = $this->lock($musterRoll);
            if ($roll->status !== MusterRollStatus::Approved) {
                throw new ApprovalException("Muster roll {$roll->muster_roll_no} is {$roll->status->label()}; only approved, unpaid muster rolls can be paid.");
            }

            $expense = $this->accrue($roll);
            /** @var Expense $expense */
            $expense = Expense::whereKey($expense->id)->lockForUpdate()->firstOrFail();
            if ($expense->payment_status === 'paid') {
                throw new ApprovalException("The wages of muster roll {$roll->muster_roll_no} are already recorded as paid.");
            }

            $expense->forceFill([
                'payment_status' => 'paid',
                'paid_at' => now()->toDateString(),
                'paid_by' => $payer->id,
                'payment_method' => $data['payment_method'],
                'payment_reference' => $data['payout_reference'] ?? null,
            ])->save();
            $this->expensePostings->expensePaid($expense);

            $roll->update([
                'status' => MusterRollStatus::Paid,
                'payment_method' => $data['payment_method'],
                'payout_reference' => $data['payout_reference'] ?? null,
                'paid_by' => $payer->id,
                'paid_at' => now(),
            ]);

            return $expense;
        });
    }

    private function refreshTotals(MusterRoll $roll): void
    {
        $items = $roll->items()->get();
        $regular = (float) $items->sum('regular_amount');
        $overtime = (float) $items->sum('overtime_amount');
        $deductions = (float) $items->sum('deduction_amount');

        $roll->update([
            'total_workers' => $items->filter(fn (MusterRollItem $item) => (float) $item->days_worked > 0 || (float) $item->overtime_hours > 0)->count(),
            'total_regular_amount' => $regular,
            'total_overtime_amount' => $overtime,
            'total_deductions' => $deductions,
            'total_net_amount' => max(0.0, round($regular + $overtime - $deductions, 2)),
        ]);
    }

    private function lock(MusterRoll $musterRoll): MusterRoll
    {
        /** @var MusterRoll */
        return MusterRoll::whereKey($musterRoll->id)->lockForUpdate()->firstOrFail();
    }
}
