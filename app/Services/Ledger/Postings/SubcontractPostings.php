<?php

declare(strict_types=1);

namespace App\Services\Ledger\Postings;

use App\Models\JournalEntry;
use App\Models\SubcontractorCertificate;
use App\Models\SubcontractorPayment;

/** Subcontractor certificates, payments and retention. */
class SubcontractPostings extends Posting
{
    /**
     * Subcontractor payment certificate approved.
     *
     *   Dr  subcontract costs           (gross work done)
     *   Cr  subcontractor payable       (net payable now)
     *   Cr  retention payable           (withheld retention)
     */
    public function subcontractorCertificateApproved(SubcontractorCertificate $certificate): ?JournalEntry
    {
        $gross = (float) $certificate->gross_amount;
        if ($gross <= 0) {
            return null;
        }

        $certificate->loadMissing('subcontractor');
        $name = $certificate->subcontractor->name ?? 'Subcontractor';
        $no = $certificate->certificate_number;

        return $this->ledger->post(
            $certificate->created_at ?? now(),
            "Subcontractor certificate {$no} ({$name})",
            [
                ['account' => 'subcontract_cost', 'debit' => $gross, 'memo' => $name, 'cost_code_id' => $certificate->subcontractor?->project_cost_code_id],
                ['account' => 'subcontractor_payable', 'credit' => (float) $certificate->net_payable, 'memo' => "{$no} net payable"],
                ['account' => 'retention_payable', 'credit' => (float) $certificate->retention_amount, 'memo' => "{$no} retention {$certificate->retention_percent}%"],
            ],
            $certificate,
            self::EVENT_APPROVED,
            $certificate->project_id,
            $certificate->approved_by,
        );
    }

    /**
     * Payment to a subcontractor: certificate settlement or retention release.
     *
     *   Dr  subcontractor payable / retention payable   (amount settled)
     *   Cr  withholding tax payable                     (2% on services)
     *   Cr  cash / bank                                  (net paid)
     */
    public function subcontractorPaid(SubcontractorPayment $payment): ?JournalEntry
    {
        $payment->loadMissing('subcontractor');
        $name = $payment->subcontractor->name ?? 'Subcontractor';
        $retention = $payment->type === SubcontractorPayment::TYPE_RETENTION;

        return $this->ledger->post(
            $payment->payment_date,
            ($retention ? 'Retention release' : 'Subcontractor payment')." {$payment->payment_no} to {$name}",
            [
                ['account' => $retention ? 'retention_payable' : 'subcontractor_payable', 'debit' => (float) $payment->gross_amount, 'memo' => $name],
                ['account' => 'withholding_tax', 'credit' => (float) $payment->withholding_amount, 'memo' => "WHT {$payment->withholding_rate}%"],
                ['account' => $this->cashOrBank($payment->payment_method), 'credit' => (float) $payment->net_paid, 'memo' => trim("{$payment->payment_method} {$payment->reference}")],
            ],
            $payment,
            self::EVENT_PAID,
            $payment->subcontractor->project_id ?? null,
            $payment->paid_by,
        );
    }
}
