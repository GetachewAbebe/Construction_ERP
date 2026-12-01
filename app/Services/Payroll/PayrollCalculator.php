<?php

declare(strict_types=1);

namespace App\Services\Payroll;

/**
 * Pure payslip arithmetic (no database). See config/payroll.php for rates.
 */
class PayrollCalculator
{
    /**
     * Monthly employment income tax for a taxable income.
     */
    public function incomeTax(float $taxableIncome): float
    {
        if ($taxableIncome <= 0) {
            return 0.0;
        }

        /** @var list<array{0: float|int|null, 1: float|int, 2: float|int}> $brackets */
        $brackets = (array) config('payroll.income_tax_brackets', []);
        foreach ($brackets as [$upTo, $rate, $deduction]) {
            if ($upTo === null || $taxableIncome <= (float) $upTo) {
                return max(0.0, round($taxableIncome * (float) $rate / 100 - (float) $deduction, 2));
            }
        }

        return 0.0;
    }

    /**
     * @param  array{basic_salary: float, absent_days?: float, taxable_allowances?: float, non_taxable_allowances?: float, overtime?: float, other_deductions?: float}  $in
     * @return array{basic_salary: float, absent_days: float, absence_deduction: float, earned_basic: float, taxable_allowances: float, non_taxable_allowances: float, overtime: float, gross_pay: float, taxable_income: float, income_tax: float, employee_pension: float, employer_pension: float, other_deductions: float, net_pay: float}
     */
    public function payslip(array $in): array
    {
        $basic = round(max(0.0, $in['basic_salary']), 2);
        $days = (int) config('payroll.days_per_month', 30);
        $absent = round(min(max(0.0, (float) ($in['absent_days'] ?? 0)), (float) $days), 2);
        $absence = round($basic / $days * $absent, 2);
        $earned = round($basic - $absence, 2);

        $taxableAllow = round(max(0.0, (float) ($in['taxable_allowances'] ?? 0)), 2);
        $nonTaxableAllow = round(max(0.0, (float) ($in['non_taxable_allowances'] ?? 0)), 2);
        $overtime = round(max(0.0, (float) ($in['overtime'] ?? 0)), 2);
        $other = round(max(0.0, (float) ($in['other_deductions'] ?? 0)), 2);

        $gross = round($earned + $taxableAllow + $nonTaxableAllow + $overtime, 2);
        $taxable = round($earned + $taxableAllow + $overtime, 2);
        $tax = $this->incomeTax($taxable);
        $employeePension = round($earned * (float) config('payroll.employee_pension_rate', 7) / 100, 2);
        $employerPension = round($earned * (float) config('payroll.employer_pension_rate', 11) / 100, 2);
        $net = round($gross - $tax - $employeePension - $other, 2);

        return [
            'basic_salary' => $basic,
            'absent_days' => $absent,
            'absence_deduction' => $absence,
            'earned_basic' => $earned,
            'taxable_allowances' => $taxableAllow,
            'non_taxable_allowances' => $nonTaxableAllow,
            'overtime' => $overtime,
            'gross_pay' => $gross,
            'taxable_income' => $taxable,
            'income_tax' => $tax,
            'employee_pension' => $employeePension,
            'employer_pension' => $employerPension,
            'other_deductions' => $other,
            'net_pay' => $net,
        ];
    }
}
