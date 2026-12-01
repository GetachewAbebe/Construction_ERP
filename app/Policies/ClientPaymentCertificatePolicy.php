<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\ClientPaymentCertificate;
use App\Models\User;
use App\Services\Approvals\ApprovalRules;
use Illuminate\Auth\Access\Response;

class ClientPaymentCertificatePolicy
{
    public function __construct(private readonly ApprovalRules $rules) {}

    /** May open the approval queue. */
    public function approveAny(User $user): bool
    {
        return $this->rules->isApprover($user, 'client_certificate');
    }

    public function approve(User $user, ClientPaymentCertificate $certificate): Response
    {
        return $this->rules->all(
            $this->rules->approver($user, 'client_certificate', 'client payment certificates'),
            $this->rules->independent($certificate->prepared_by, $user, 'a client payment certificate'),
        );
    }
}
