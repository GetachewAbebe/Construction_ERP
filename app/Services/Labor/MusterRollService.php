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
 * (within their limit), then paid out, which books the project's labour cost.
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

            return $roll;
        });
    }

    /**
     * Pay the workers: the wages become an approved, paid expense of the project.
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

            $description = "Site Casual Labor Payout: {$roll->muster_roll_no} - {$roll->total_workers} workers on {$roll->date->format('d M Y')}";
            if ($roll->title) {
                $description .= " ({$roll->title})";
            }

            $expense = Expense::findOr($roll->expense_id, fn () => new Expense);
            $expense->fill([
                'project_id' => $roll->project_id,
                'user_id' => $payer->id,
                'amount' => $roll->total_net_amount,
                'category' => 'Labor',
                'description' => $description,
                'expense_date' => $roll->date,
                'reference_no' => $roll->muster_roll_no,
                'status' => ExpenseStatus::Approved->value,
                'approved_by' => $roll->approved_by,
            ])->save();

            // Linked before posting: the ledger reads the payment method from the muster roll.
            $roll->update([
                'status' => MusterRollStatus::Paid,
                'payment_method' => $data['payment_method'],
                'payout_reference' => $data['payout_reference'] ?? null,
                'paid_by' => $payer->id,
                'paid_at' => now(),
                'expense_id' => $expense->id,
            ]);

            $this->expensePostings->expenseApproved($expense);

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
