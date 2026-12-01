<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\Expense;
use App\Models\User;
use App\Services\Approvals\ApprovalRules;
use Illuminate\Auth\Access\Response;

class ExpensePolicy
{
    public function __construct(private readonly ApprovalRules $rules) {}

    /** May open the approval queue. */
    public function approveAny(User $user): bool
    {
        return $this->rules->isApprover($user, 'expense');
    }

    public function approve(User $user, Expense $expense): Response
    {
        return $this->rules->all(
            $this->rules->approver($user, 'expense', 'expenses'),
            $this->rules->independent($expense->user_id, $user, 'an expense'),
            $this->rules->withinLimit($user, 'expense', (float) $expense->amount, 'this expense'),
        );
    }

    /** Declining a request needs the role only: it commits nothing. */
    public function reject(User $user): Response
    {
        return $this->rules->approver($user, 'expense', 'expenses');
    }

    /** Whoever raised the expense must not pay it to themselves. */
    public function pay(User $user, Expense $expense): Response
    {
        return $this->rules->independent($expense->user_id, $user, 'a payment for an expense');
    }
}
