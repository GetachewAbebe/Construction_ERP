<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\InventoryLoan;
use App\Models\User;
use App\Services\Approvals\ApprovalRules;
use Illuminate\Auth\Access\Response;

class InventoryLoanPolicy
{
    public function __construct(private readonly ApprovalRules $rules) {}

    /** May open the approval queue. */
    public function approveAny(User $user): bool
    {
        return $this->rules->isApprover($user, 'inventory_loan');
    }

    public function approve(User $user, InventoryLoan $loan): Response
    {
        return $this->rules->all(
            $this->rules->approver($user, 'inventory_loan', 'inventory loans'),
            $this->rules->independent($loan->requested_by_user_id, $user, 'an inventory loan'),
        );
    }

    /** Declining a request needs the role only: it commits nothing. */
    public function reject(User $user): Response
    {
        return $this->rules->approver($user, 'inventory_loan', 'inventory loans');
    }
}
