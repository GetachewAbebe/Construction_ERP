<?php

declare(strict_types=1);

namespace App\Services\Approvals;

use App\Enums\ChangeOrderStatus;
use App\Enums\ClientCertificateStatus;
use App\Enums\ExpenseStatus;
use App\Enums\LeaveStatus;
use App\Enums\LoanStatus;
use App\Enums\MusterRollStatus;
use App\Enums\PayrollRunStatus;
use App\Enums\PurchaseOrderStatus;
use App\Enums\PurchaseRequisitionStatus;
use App\Enums\SubcontractorCertificateStatus;
use App\Enums\SupplierInvoiceStatus;
use App\Models\ChangeOrder;
use App\Models\ClientPaymentCertificate;
use App\Models\Expense;
use App\Models\InventoryLoan;
use App\Models\LeaveRequest;
use App\Models\MusterRoll;
use App\Models\PayrollRun;
use App\Models\PurchaseOrder;
use App\Models\PurchaseRequisition;
use App\Models\SubcontractorCertificate;
use App\Models\SupplierInvoice;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

/**
 * What is waiting for a decision that this user may take: the document types their role
 * approves, without the requests they raised themselves.
 */
class ApprovalQueue
{
    public function __construct(private readonly ApprovalRules $rules) {}

    /**
     * @return list<array{label: string, count: int, amount: float|null, href: string}>
     */
    public function for(User $user): array
    {
        $queue = [];
        foreach ($this->sources() as [$type, $label, $query, $requester, $amount, $href]) {
            if (! $this->rules->isApprover($user, $type)) {
                continue;
            }

            if (config('approvals.segregation_of_duties', true)) {
                $this->excludeOwn($query, $requester, $user);
            }

            $row = $query->toBase()->selectRaw('count(*) AS count, '.($amount !== null ? "COALESCE(SUM({$amount}), 0)" : 'NULL').' AS amount')->first();
            if ($row !== null && (int) $row->count > 0) {
                $queue[] = ['label' => $label, 'count' => (int) $row->count, 'amount' => $row->amount !== null ? (float) $row->amount : null, 'href' => $href];
            }
        }

        return $queue;
    }

    /**
     * @param  Builder<covariant Model>  $query
     */
    private function excludeOwn(Builder $query, string $requester, User $user): void
    {
        if ($requester === 'employee') {
            $query->whereDoesntHave('employee', fn (Builder $employee) => $employee->where('user_id', $user->id));

            return;
        }

        $query->where(fn (Builder $q) => $q->whereNull($requester)->orWhere($requester, '!=', $user->id));
    }

    /**
     * @return list<array{string, string, Builder<covariant Model>, string, string|null, string}>
     */
    private function sources(): array
    {
        return [
            ['expense', 'Expenses', Expense::where('status', ExpenseStatus::Pending->value), 'user_id', 'amount', '/admin/requests/finance'],
            ['supplier_invoice', 'Supplier invoices', SupplierInvoice::where('status', SupplierInvoiceStatus::PendingApproval), 'submitted_by', 'total_amount', '/finance/payables'],
            ['purchase_order', 'Purchase orders', PurchaseOrder::where('status', PurchaseOrderStatus::PendingApproval), 'created_by', 'total_amount', '/inventory/purchase-orders'],
            ['requisition', 'Purchase requisitions', PurchaseRequisition::where('status', PurchaseRequisitionStatus::Pending), 'requested_by', null, '/inventory/requisitions'],
            ['subcontractor_certificate', 'Subcontractor certificates', SubcontractorCertificate::where('status', SubcontractorCertificateStatus::Pending), 'submitted_by', 'net_payable', '/contracts/subcontractors'],
            ['client_certificate', 'Client certificates', ClientPaymentCertificate::whereIn('status', ClientCertificateStatus::certifiable()), 'prepared_by', 'total_certified_amount', '/finance/client-certificates'],
            ['change_order', 'Change orders', ChangeOrder::where('status', ChangeOrderStatus::PendingApproval), 'submitted_by', null, '/finance/projects'],
            ['muster_roll', 'Muster rolls', MusterRoll::where('status', MusterRollStatus::Submitted), 'created_by', 'total_net_amount', '/labor/muster-rolls'],
            ['payroll', 'Payroll', PayrollRun::where('status', PayrollRunStatus::Draft), 'prepared_by', 'total_net_pay', '/payroll'],
            ['leave', 'Leave requests', LeaveRequest::where('status', LeaveStatus::Pending->value), 'employee', null, '/admin/requests/leave-approvals'],
            ['inventory_loan', 'Equipment loans', InventoryLoan::where('status', LoanStatus::Pending->value), 'requested_by_user_id', null, '/admin/requests/items'],
        ];
    }
}
