<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\ChangeOrder;
use App\Models\User;
use App\Services\Approvals\ApprovalRules;
use Illuminate\Auth\Access\Response;

class ChangeOrderPolicy
{
    public function __construct(private readonly ApprovalRules $rules) {}

    /** May open the approval queue. */
    public function approveAny(User $user): bool
    {
        return $this->rules->isApprover($user, 'change_order');
    }

    public function approve(User $user, ChangeOrder $changeOrder): Response
    {
        return $this->rules->all(
            $this->rules->approver($user, 'change_order', 'change orders'),
            $this->rules->independent($changeOrder->submitted_by, $user, 'a change order'),
        );
    }

    /** Declining a request needs the role only: it commits nothing. */
    public function reject(User $user): Response
    {
        return $this->rules->approver($user, 'change_order', 'change orders');
    }
}
