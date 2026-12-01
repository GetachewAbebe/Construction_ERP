<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\SupplierInvoice;
use App\Models\User;
use App\Services\Approvals\ApprovalRules;
use Illuminate\Auth\Access\Response;

class SupplierInvoicePolicy
{
    public function __construct(private readonly ApprovalRules $rules) {}

    /** May open the approval queue. */
    public function approveAny(User $user): bool
    {
        return $this->rules->isApprover($user, 'supplier_invoice');
    }

    public function approve(User $user, SupplierInvoice $invoice): Response
    {
        return $this->rules->all(
            $this->rules->approver($user, 'supplier_invoice', 'supplier invoices'),
            $this->rules->independent($invoice->submitted_by, $user, 'a supplier invoice'),
            $this->rules->withinLimit($user, 'supplier_invoice', (float) $invoice->total_amount, 'this supplier invoice'),
        );
    }

    /** Declining a request needs the role only: it commits nothing. */
    public function reject(User $user): Response
    {
        return $this->rules->approver($user, 'supplier_invoice', 'supplier invoices');
    }
}
