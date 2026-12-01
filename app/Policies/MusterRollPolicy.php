<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\MusterRoll;
use App\Models\User;
use App\Services\Approvals\ApprovalRules;
use Illuminate\Auth\Access\Response;

class MusterRollPolicy
{
    public function __construct(private readonly ApprovalRules $rules) {}

    /** May open the approval queue. */
    public function approveAny(User $user): bool
    {
        return $this->rules->isApprover($user, 'muster_roll');
    }

    public function approve(User $user, MusterRoll $musterRoll): Response
    {
        return $this->rules->all(
            $this->rules->approver($user, 'muster_roll', 'muster rolls'),
            $this->rules->independent($musterRoll->created_by, $user, 'a muster roll'),
            $this->rules->withinLimit($user, 'muster_roll', (float) $musterRoll->total_net_amount, 'this muster roll'),
        );
    }
}
