<?php

declare(strict_types=1);

/*
|--------------------------------------------------------------------------
| General Ledger posting configuration
|--------------------------------------------------------------------------
| Maps each posting role used by App\Services\Ledger\PostingRules to an
| account code in ledger_accounts. Change the code here (not in PHP) to
| redirect automatic postings to a different account.
*/
return [
    'accounts' => [
        'cash' => '1010',
        'bank' => '1020',
        'accounts_receivable' => '1200',
        'retention_receivable' => '1210',
        'inventory' => '1300',
        'vat_input' => '1400',
        'fixed_assets' => '1500',
        'accumulated_depreciation' => '1590',
        'accounts_payable' => '2100',
        'subcontractor_payable' => '2110',
        'goods_received_not_invoiced' => '2120',
        'retention_payable' => '2130',
        'accrued_expenses' => '2150',
        'vat_output' => '2200',
        'withholding_tax' => '2210',
        'income_tax_payable' => '2220',
        'pension_payable' => '2230',
        'salaries_payable' => '2240',
        'payroll_deductions_payable' => '2250',
        'client_advances' => '2300',
        'opening_balance_equity' => '3200',
        'contract_revenue' => '4000',
        'disposal_gain' => '4900',
        'materials_cost' => '5100',
        'inventory_adjustments' => '5160',
        'purchase_price_variance' => '5150',
        'labor_cost' => '5200',
        'staff_salaries' => '5210',
        'employer_pension' => '5220',
        'subcontract_cost' => '5300',
        'depreciation_expense' => '5450',
        'maintenance_cost' => '5800',
        'contract_deductions' => '5900',
        'disposal_loss' => '5950',
        'other_expense' => '5990',
    ],

    /*
    | Expense voucher category (lower-cased) => expense account code.
    | Unknown categories fall back to accounts.other_expense.
    */
    'expense_categories' => [
        'materials' => '5100',
        'fuel & machinery' => '5400',
        'labor & daily wages' => '5200',
        'labor' => '5200',
        'equipment rental' => '5410',
        'transport & logistics' => '5500',
        'permits & legal' => '5600',
        'site utilities & overhead' => '5700',
        'equipment' => '5800', // fleet maintenance work orders
        'other' => '5990',
        // Legacy short categories from the original expenses schema.
        'transport' => '5500',
        'utility' => '5700',
        'fuel' => '5400',
    ],

    /*
    | First day of the financial year as MM-DD. Default: 1 Hamle (8 July), the Ethiopian
    | government fiscal year. Used for year-to-date figures (dashboard, default P&L period).
    */
    'fiscal_year_start' => env('LEDGER_FISCAL_YEAR_START', '07-08'),

    /*
    | Payment methods (lower-cased) settled in cash; everything else is a bank movement.
    */
    'cash_payment_methods' => ['cash'],
];
