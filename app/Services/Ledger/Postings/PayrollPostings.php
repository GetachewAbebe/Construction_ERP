<?php

declare(strict_types=1);

namespace App\Services\Ledger\Postings;

use App\Models\JournalEntry;
use App\Models\PayrollRun;
use App\Models\StatutoryRemittance;

/** Staff payroll, and the taxes and pension paid to the authorities. */
class PayrollPostings extends Posting
{
    /**
     * Payroll approved.
     *
     *   Dr  staff salaries & allowances  (gross pay)
     *   Dr  employer pension contribution
     *   Cr  employment income tax payable
     *   Cr  pension payable              (employee + employer share)
     *   Cr  other payroll deductions payable
     *   Cr  salaries payable             (net pay owed to staff)
     */
    public function payrollApproved(PayrollRun $run): ?JournalEntry
    {
        if ((float) $run->total_gross <= 0) {
            return null;
        }

        $period = sprintf('%04d-%02d', $run->period_year, $run->period_month);

        return $this->ledger->post(
            $run->period_end,
            "Payroll {$run->run_no} ({$period})",
            [
                ['account' => 'staff_salaries', 'debit' => (float) $run->total_gross, 'memo' => 'Gross pay'],
                ['account' => 'employer_pension', 'debit' => (float) $run->total_employer_pension, 'memo' => 'Employer pension share'],
                ['account' => 'income_tax_payable', 'credit' => (float) $run->total_income_tax, 'memo' => "PAYE {$period}"],
                ['account' => 'pension_payable', 'credit' => round((float) $run->total_employee_pension + (float) $run->total_employer_pension, 2), 'memo' => "Pension {$period}"],
                ['account' => 'payroll_deductions_payable', 'credit' => (float) $run->total_other_deductions, 'memo' => 'Other deductions'],
                ['account' => 'salaries_payable', 'credit' => (float) $run->total_net_pay, 'memo' => 'Net pay'],
            ],
            $run,
            self::EVENT_APPROVED,
            null,
            $run->approved_by,
        );
    }

    /**
     * Net salaries paid out.
     *
     *   Dr  salaries payable
     *   Cr  bank / cash
     */
    public function payrollPaid(PayrollRun $run): ?JournalEntry
    {
        $amount = (float) $run->total_net_pay;
        if ($amount <= 0) {
            return null;
        }

        return $this->ledger->post(
            $run->paid_at ?? now(),
            "Salary payment {$run->run_no}",
            [
                ['account' => 'salaries_payable', 'debit' => $amount, 'memo' => 'Net pay'],
                ['account' => $this->cashOrBank((string) $run->payment_method), 'credit' => $amount, 'memo' => trim("{$run->payment_method} {$run->payment_reference}")],
            ],
            $run,
            self::EVENT_PAID,
            null,
            $run->paid_by,
        );
    }

    /**
     * Tax / statutory liability paid to the authority.
     *
     *   VAT:    Dr VAT output (cleared)  Cr VAT input (offset)  Cr bank (net paid)
     *   Others: Dr liability             Cr bank
     */
    public function statutoryRemitted(StatutoryRemittance $remittance): ?JournalEntry
    {
        [$role, $label] = StatutoryRemittance::TYPES[$remittance->type];
        $paid = (float) $remittance->amount_paid;
        $ref = trim("{$remittance->payment_method} {$remittance->reference}");

        $lines = $remittance->type === 'vat'
            ? [
                ['account' => 'vat_output', 'debit' => (float) $remittance->vat_output_cleared, 'memo' => "VAT {$remittance->period_label}"],
                ['account' => 'vat_input', 'credit' => (float) $remittance->vat_input_cleared, 'memo' => 'Input VAT offset'],
                ['account' => $this->cashOrBank($remittance->payment_method), 'credit' => $paid, 'memo' => $ref],
            ]
            : [
                ['account' => $role, 'debit' => $paid, 'memo' => "{$label} {$remittance->period_label}"],
                ['account' => $this->cashOrBank($remittance->payment_method), 'credit' => $paid, 'memo' => $ref],
            ];

        return $this->ledger->post(
            $remittance->payment_date,
            "{$label} remittance {$remittance->period_label} ({$remittance->remittance_no})",
            $lines,
            $remittance,
            self::EVENT_PAID,
            null,
            $remittance->paid_by,
        );
    }
}
