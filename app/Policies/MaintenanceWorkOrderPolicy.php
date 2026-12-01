<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\MaintenanceWorkOrder;
use App\Models\User;
use App\Services\Approvals\ApprovalRules;
use Illuminate\Auth\Access\Response;

class MaintenanceWorkOrderPolicy
{
    public function __construct(private readonly ApprovalRules $rules) {}

    /** Completing a work order commits its cost, so it is limited like an approval. */
    public function complete(User $user, MaintenanceWorkOrder $workOrder): Response
    {
        return $this->rules->all(
            $this->rules->approver($user, 'work_order', 'maintenance costs'),
            $this->rules->withinLimit($user, 'work_order', (float) $workOrder->total_cost, 'this work order'),
            (float) $workOrder->total_cost > (float) config('approvals.work_order_independent_above', 50000)
                ? $this->rules->independent($workOrder->created_by, $user, 'a work order of this value')
                : Response::allow(),
        );
    }
}
