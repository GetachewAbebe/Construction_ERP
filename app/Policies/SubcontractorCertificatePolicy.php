<?php

declare(strict_types=1);

namespace App\Policies;

use App\Enums\UserRole;
use App\Models\SubcontractorCertificate;
use App\Models\User;
use App\Services\Approvals\ApprovalRules;
use Illuminate\Auth\Access\Response;

class SubcontractorCertificatePolicy
{
    public function __construct(private readonly ApprovalRules $rules) {}

    /** May open the approval queue. */
    public function approveAny(User $user): bool
    {
        return $this->rules->isApprover($user, 'subcontractor_certificate');
    }

    public function approve(User $user, SubcontractorCertificate $certificate): Response
    {
        return $this->rules->all(
            $this->rules->approver($user, 'subcontractor_certificate', 'subcontractor payment certificates'),
            $this->rules->independent($certificate->submitted_by, $user, 'a subcontractor certificate'),
        );
    }

    /** Declining a request needs the role only: it commits nothing. */
    public function reject(User $user): Response
    {
        return $this->rules->approver($user, 'subcontractor_certificate', 'subcontractor payment certificates');
    }

    /** Pay certified amounts and release retention. */
    public function pay(User $user): bool
    {
        return $user->hasAnyRole([UserRole::Administrator->value, UserRole::FinancialManager->value]);
    }
}
