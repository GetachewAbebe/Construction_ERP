<?php

declare(strict_types=1);

/*
|--------------------------------------------------------------------------
| Payroll (Ethiopia)
|--------------------------------------------------------------------------
| VERIFY WITH YOUR ACCOUNTANT before the first live run.
|
| Monthly employment income tax schedule. Each bracket: [upper limit (null = no limit),
| rate %, deduction]. Tax = taxable income x rate - deduction.
| Default: the 2025 schedule (Income Tax Proclamation amendment, 2025):
|   0 - 2,000 0% | 2,001 - 4,000 15% - 300 | 4,001 - 7,000 20% - 500 | 7,001 - 10,000 25% - 850
|   10,001 - 14,000 30% - 1,350 | over 14,000 35% - 2,050
| The earlier schedule (Proclamation 979/2016) was:
|   0 - 600 0% | 601 - 1,650 10% - 60 | 1,651 - 3,200 15% - 142.50 | 3,201 - 5,250 20% - 302.50
|   5,251 - 7,800 25% - 565 | 7,801 - 10,900 30% - 955 | over 10,900 35% - 1,500
*/
return [
    'income_tax_brackets' => [
        [2000, 0, 0],
        [4000, 15, 300],
        [7000, 20, 500],
        [10000, 25, 850],
        [14000, 30, 1350],
        [null, 35, 2050],
    ],

    // Pension (Private Organization Employees' Pension Proclamation): % of basic salary.
    'employee_pension_rate' => (float) env('PAYROLL_EMPLOYEE_PENSION_RATE', 7),
    'employer_pension_rate' => (float) env('PAYROLL_EMPLOYER_PENSION_RATE', 11),

    // Absence deduction = basic salary / this many days x absent days.
    'days_per_month' => (int) env('PAYROLL_DAYS_PER_MONTH', 30),

    // Who may prepare a payroll run. Approvers (never the preparer) are in config/approvals.php.
    'preparer_roles' => ['Administrator', 'HumanResourceManager', 'FinancialManager'],
];
