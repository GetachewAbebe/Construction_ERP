<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\LeaveRequest;
use App\Models\User;
use App\Services\Approvals\ApprovalRules;
use Illuminate\Auth\Access\Response;

class LeaveRequestPolicy
{
    public function __construct(private readonly ApprovalRules $rules) {}

    /** May open the approval queue. */
    public function approveAny(User $user): bool
    {
        return $this->rules->isApprover($user, 'leave');
    }

    public function approve(User $user, LeaveRequest $leave): Response
    {
        return $this->rules->all(
            $this->rules->approver($user, 'leave', 'leave requests'),
            $this->rules->independent($leave->employee?->user_id, $user, 'a leave request'),
        );
    }

    /** Declining a request needs the role only: it commits nothing. */
    public function reject(User $user): Response
    {
        return $this->rules->approver($user, 'leave', 'leave requests');
    }
}
