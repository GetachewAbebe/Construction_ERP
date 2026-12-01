<?php

declare(strict_types=1);

namespace App\Services\Ledger\Postings;

use App\Models\ClientAdvanceReceipt;
use App\Models\ClientPaymentCertificate;
use App\Models\ClientPaymentReceipt;
use App\Models\ClientRetentionRelease;
use App\Models\JournalEntry;
use App\Services\Ledger\Ledger;
use App\Services\Ledger\LedgerException;

/** Client certificates (IPCs), receipts, advances and retention. */
class ReceivablePostings extends Posting
{
    /**
     * Client interim payment certificate certified by the consultant.
     *
     *   Dr  accounts receivable        (amount the client will pay, incl. VAT)
     *   Dr  retention receivable       (withheld until defects liability ends)
     *   Dr  client advances            (advance payment recovered)
     *   Dr  contract deductions        (penalties / other deductions)
     *   Cr  contract revenue           (work done this period + materials on site)
     *   Cr  VAT output payable
     */
    public function clientCertificateCertified(ClientPaymentCertificate $certificate): ?JournalEntry
    {
        $revenue = round((float) $certificate->current_gross_amount + (float) $certificate->materials_on_site, 2);
        if ($revenue <= 0) {
            return null;
        }

        $no = $certificate->certificate_no;
        $lines = [
            ['account' => 'accounts_receivable', 'debit' => (float) $certificate->total_certified_amount, 'memo' => "{$no} net payable"],
            ['account' => 'retention_receivable', 'debit' => (float) $certificate->retention_deduction, 'memo' => "{$no} retention {$certificate->retention_rate}%"],
            ['account' => 'client_advances', 'debit' => (float) $certificate->advance_deduction, 'memo' => "{$no} advance recovery"],
            ['account' => 'contract_deductions', 'debit' => (float) $certificate->other_deductions, 'memo' => "{$no} other deductions"],
            ['account' => 'contract_revenue', 'credit' => $revenue, 'memo' => "{$no} work done"],
            ['account' => 'vat_output', 'credit' => (float) $certificate->tax_amount, 'memo' => "{$no} VAT {$certificate->tax_rate}%"],
        ];

        $debits = (float) $certificate->total_certified_amount + (float) $certificate->retention_deduction
            + (float) $certificate->advance_deduction + (float) $certificate->other_deductions;
        $credits = $revenue + (float) $certificate->tax_amount;
        if (Ledger::toCents($debits) !== Ledger::toCents($credits)) {
            throw new LedgerException("Certificate {$no} cannot be posted: its deductions exceed the gross amount for the period.");
        }

        $date = $certificate->certification_date ?? now();

        return $this->ledger->post(
            $date,
            "Client IPC {$no} certified",
            $lines,
            $certificate,
            self::EVENT_CERTIFIED,
            $certificate->project_id,
            $certificate->approved_by,
        );
    }

    /**
     * Cash collected from the client against a certified IPC.
     *
     *   Dr  cash / bank
     *   Cr  accounts receivable
     */
    public function clientPaymentReceived(ClientPaymentReceipt $receipt): ?JournalEntry
    {
        $amount = (float) $receipt->amount;
        if ($amount <= 0) {
            return null;
        }

        $receipt->loadMissing('certificate');
        $certNo = $receipt->certificate->certificate_no ?? '';

        return $this->ledger->post(
            $receipt->payment_date ?? now(),
            "Client receipt {$receipt->receipt_no} for {$certNo}",
            [
                ['account' => $this->cashOrBank((string) $receipt->payment_method), 'debit' => $amount, 'memo' => trim("{$receipt->payment_method} {$receipt->bank_name} {$receipt->transaction_reference}")],
                ['account' => 'accounts_receivable', 'credit' => $amount, 'memo' => $certNo],
            ],
            $receipt,
            self::EVENT_RECEIVED,
            $receipt->certificate->project_id ?? null,
            $receipt->received_by,
        );
    }

    /**
     * Advance payment received from the client (recovered later through certificates).
     *
     *   Dr  cash / bank
     *   Cr  client advance payments
     */
    public function clientAdvanceReceived(ClientAdvanceReceipt $receipt): ?JournalEntry
    {
        return $this->ledger->post(
            $receipt->receipt_date,
            "Client advance {$receipt->receipt_no}",
            [
                ['account' => $this->cashOrBank($receipt->payment_method), 'debit' => (float) $receipt->amount, 'memo' => trim("{$receipt->payment_method} {$receipt->reference}")],
                ['account' => 'client_advances', 'credit' => (float) $receipt->amount, 'memo' => 'Advance payment'],
            ],
            $receipt,
            self::EVENT_RECEIVED,
            $receipt->project_id,
            $receipt->received_by,
        );
    }

    /**
     * Retention released by the client and collected.
     *
     *   Dr  cash / bank
     *   Cr  retention receivable
     */
    public function clientRetentionReleased(ClientRetentionRelease $release): ?JournalEntry
    {
        return $this->ledger->post(
            $release->release_date,
            "Retention release {$release->release_no}",
            [
                ['account' => $this->cashOrBank($release->payment_method), 'debit' => (float) $release->amount, 'memo' => trim("{$release->payment_method} {$release->reference}")],
                ['account' => 'retention_receivable', 'credit' => (float) $release->amount, 'memo' => $release->notes ?? 'Retention released'],
            ],
            $release,
            self::EVENT_RECEIVED,
            $release->project_id,
            $release->received_by,
        );
    }
}
