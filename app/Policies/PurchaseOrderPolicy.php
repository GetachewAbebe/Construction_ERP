<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\PurchaseOrder;
use App\Models\User;
use App\Services\Approvals\ApprovalRules;
use Illuminate\Auth\Access\Response;

class PurchaseOrderPolicy
{
    public function __construct(private readonly ApprovalRules $rules) {}

    /** May open the approval queue. */
    public function approveAny(User $user): bool
    {
        return $this->rules->isApprover($user, 'purchase_order');
    }

    public function approve(User $user, PurchaseOrder $order): Response
    {
        return $this->rules->all(
            $this->rules->approver($user, 'purchase_order', 'purchase orders'),
            $this->rules->independent($order->created_by, $user, 'a purchase order'),
            $this->rules->withinLimit($user, 'purchase_order', (float) $order->total_amount, 'this purchase order'),
        );
    }

    /** Declining a request needs the role only: it commits nothing. */
    public function reject(User $user): Response
    {
        return $this->rules->approver($user, 'purchase_order', 'purchase orders');
    }
}
