<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\PayrollRun;
use App\Models\User;
use App\Services\Approvals\ApprovalRules;
use Illuminate\Auth\Access\Response;

class PayrollRunPolicy
{
    public function __construct(private readonly ApprovalRules $rules) {}

    /** May open the approval queue. */
    public function approveAny(User $user): bool
    {
        return $this->rules->isApprover($user, 'payroll');
    }

    public function approve(User $user, PayrollRun $run): Response
    {
        return $this->rules->all(
            $this->rules->approver($user, 'payroll', 'payroll'),
            $this->rules->independent($run->prepared_by, $user, 'a payroll'),
        );
    }

    public function create(User $user): Response
    {
        return $user->hasAnyRole(array_map(strval(...), (array) config('payroll.preparer_roles', [])))
            ? Response::allow()
            : Response::deny('You are not authorised to prepare payroll.', ApprovalRules::REFUSED);
    }
}
