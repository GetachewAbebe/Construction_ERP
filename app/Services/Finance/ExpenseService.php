<?php

declare(strict_types=1);

namespace App\Services\Finance;

use App\Enums\ExpenseStatus;
use App\Mail\NewExpenseRequestMail;
use App\Models\Expense;
use App\Models\MusterRoll;
use App\Models\Project;
use App\Models\User;
use App\Notifications\ExpenseStatusNotification;
use App\Services\Approvals\ApprovalException;
use App\Services\Ledger\Postings\ExpensePostings;
use App\Services\PrivateFiles;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use Illuminate\Validation\ValidationException;

class ExpenseService
{
    public function __construct(
        private readonly ExpensePostings $expensePostings,
        private readonly PrivateFiles $files,
    ) {}

    /**
     * Record a new pending expense voucher while enforcing the project budget atomically.
     *
     * @param  array<string, mixed>  $validated
     */
    public function create(array $validated, User $requester, ?UploadedFile $attachment = null): Expense
    {
        $expense = DB::transaction(function () use ($validated, $requester, $attachment): Expense {
            /** @var Project $project */
            $project = Project::whereKey($validated['project_id'])->lockForUpdate()->firstOrFail();

            $this->assertWithinBudget($project, (float) $validated['amount']);

            if ($attachment !== null) {
                $validated['attachment_path'] = $this->files->store($attachment, 'expenses');
            }
            unset($validated['attachment']);

            $validated['user_id'] = $requester->id;
            $validated['status'] = ExpenseStatus::Pending->value;

            /** @var Expense $created */
            $created = $project->expenses()->create($validated);

            return $created;
        });

        DB::afterCommit(function () use ($expense, $requester): void {
            rescue(function () use ($expense, $requester): void {
                $managers = User::withAnyRole(['FinancialManager']);
                if ($managers->isEmpty()) {
                    $managers = User::withAnyRole(['Administrator']);
                }

                if ($managers->isNotEmpty()) {
                    Notification::send($managers, new ExpenseStatusNotification($expense, 'request'));
                    foreach ($managers as $manager) {
                        Mail::to($manager->email)->send(new NewExpenseRequestMail($expense, $requester));
                    }
                }
            });
        });

        return $expense;
    }

    /**
     * Update a pending expense voucher while enforcing the project budget atomically.
     *
     * @param  array<string, mixed>  $validated
     */
    public function update(Expense $expense, array $validated, ?UploadedFile $attachment = null): Expense
    {
        return DB::transaction(function () use ($expense, $validated, $attachment): Expense {
            /** @var Expense $locked */
            $locked = Expense::whereKey($expense->id)->lockForUpdate()->firstOrFail();
            if ($locked->status !== ExpenseStatus::Pending->value) {
                throw new ApprovalException('Processed or approved expenses cannot be edited.');
            }

            /** @var Project $project */
            $project = Project::whereKey($validated['project_id'])->lockForUpdate()->firstOrFail();
            $this->assertWithinBudget($project, (float) $validated['amount'], $locked->id);

            if ($attachment !== null) {
                $this->files->delete($locked->attachment_path);
                $validated['attachment_path'] = $this->files->store($attachment, 'expenses');
            }
            unset($validated['attachment']);

            $locked->update($validated);

            return $locked;
        });
    }

    /**
     * Pay out an approved expense voucher: clears the accrual and posts the cash/bank movement.
     *
     * @param  array<string, mixed>  $validated
     */
    public function recordPayment(Expense $expense, array $validated): Expense
    {
        return DB::transaction(function () use ($expense, $validated): Expense {
            /** @var Expense $locked */
            $locked = Expense::whereKey($expense->id)->lockForUpdate()->firstOrFail();
            if ($locked->status !== ExpenseStatus::Approved->value || $locked->payment_status !== 'unpaid') {
                throw new ApprovalException('Only approved, unpaid expense vouchers can be paid.');
            }
            $roll = MusterRoll::where('expense_id', $locked->id)->first();
            if ($roll !== null) {
                throw new ApprovalException("These are the wages of muster roll {$roll->muster_roll_no}. Record the payout on the muster roll.");
            }

            Gate::authorize('pay', $locked);

            $locked->forceFill($validated + [
                'payment_status' => 'paid',
                'paid_by' => Auth::id(),
            ])->save();

            $this->expensePostings->expensePaid($locked);

            return $locked;
        });
    }

    /**
     * Delete a pending expense voucher.
     */
    public function delete(Expense $expense): void
    {
        DB::transaction(function () use ($expense): void {
            /** @var Expense $locked */
            $locked = Expense::whereKey($expense->id)->lockForUpdate()->firstOrFail();
            if ($locked->status !== ExpenseStatus::Pending->value) {
                throw new ApprovalException('Processed or approved expenses cannot be deleted.');
            }

            $locked->delete();
        });
    }

    private function assertWithinBudget(Project $project, float $amount, ?int $excludeExpenseId = null): void
    {
        $alreadySpent = (float) $project->expenses()
            ->when($excludeExpenseId !== null, fn ($q) => $q->where('id', '!=', $excludeExpenseId))
            ->whereIn('status', [ExpenseStatus::Pending->value, ExpenseStatus::Approved->value])
            ->sum('amount');

        $remaining = (float) $project->budget - $alreadySpent;

        if ($amount > $remaining) {
            throw ValidationException::withMessages([
                'amount' => 'Amount exceeds the remaining budget for this project (ETB '.number_format($remaining, 2).' left).',
            ]);
        }
    }
}
