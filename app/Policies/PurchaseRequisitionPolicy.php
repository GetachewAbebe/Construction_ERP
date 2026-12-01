<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\PurchaseRequisition;
use App\Models\User;
use App\Services\Approvals\ApprovalRules;
use Illuminate\Auth\Access\Response;

class PurchaseRequisitionPolicy
{
    public function __construct(private readonly ApprovalRules $rules) {}

    /** May open the approval queue. */
    public function approveAny(User $user): bool
    {
        return $this->rules->isApprover($user, 'requisition');
    }

    public function approve(User $user, PurchaseRequisition $requisition): Response
    {
        return $this->rules->all(
            $this->rules->approver($user, 'requisition', 'purchase requisitions'),
            $this->rules->independent($requisition->requested_by, $user, 'a purchase requisition'),
        );
    }

    /** Declining a request needs the role only: it commits nothing. */
    public function reject(User $user): Response
    {
        return $this->rules->approver($user, 'requisition', 'purchase requisitions');
    }
}
