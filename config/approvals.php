<?php

declare(strict_types=1);

/*
|--------------------------------------------------------------------------
| Approval controls
|--------------------------------------------------------------------------
| Business policy for who may approve what. Amounts are in ETB.
*/
return [
    /*
    | Segregation of duties: nobody may approve a request they submitted
    | themselves (expenses, requisitions, POs, loans, leave, certificates).
    | Applies to administrators too. Disable only for single-person setups.
    */
    'segregation_of_duties' => (bool) env('APPROVALS_SEGREGATION_OF_DUTIES', true),

    /*
    | Maximum amount each role may approve, per document type. A user's limit is
    | the highest of their roles. null = no limit. Roles not listed cannot approve.
    */
    'limits' => [
        'expense' => [
            'Administrator' => null,
            'FinancialManager' => (float) env('APPROVALS_EXPENSE_LIMIT_FINANCE', 500000),
        ],
        'supplier_invoice' => [
            'Administrator' => null,
            'FinancialManager' => (float) env('APPROVALS_EXPENSE_LIMIT_FINANCE', 500000),
        ],
        'purchase_order' => [
            'Administrator' => null,
        ],
        // Wage payouts and maintenance become approved project expenses without a voucher,
        // so they are limited like one.
        'muster_roll' => [
            'Administrator' => null,
            'FinancialManager' => (float) env('APPROVALS_MUSTER_ROLL_LIMIT', 500000),
            'HumanResourceManager' => (float) env('APPROVALS_MUSTER_ROLL_LIMIT', 500000),
        ],
        'work_order' => [
            'Administrator' => null,
            'InventoryManager' => (float) env('APPROVALS_WORK_ORDER_LIMIT', 500000),
        ],
    ],

    /*
    | Completing a work order worth more than this needs someone other than the person
    | who opened it. Routine services below it are not held up.
    */
    'work_order_independent_above' => (float) env('APPROVALS_WORK_ORDER_INDEPENDENT_ABOVE', 50000),

    /*
    | Purchase orders with a total (incl. VAT) at or above this amount are created
    | as "pending_approval" and cannot receive goods until approved.
    */
    'purchase_order_approval_threshold' => (float) env('APPROVALS_PO_THRESHOLD', 500000),

    /*
    | Roles that may approve or reject each document type. Types with amount limits
    | (above) are decided by the roles listed there instead.
    */
    'approvers' => [
        'subcontractor_certificate' => ['Administrator', 'FinancialManager'],
        'change_order' => ['Administrator', 'FinancialManager'],
        'client_certificate' => ['Administrator', 'FinancialManager'],
        'requisition' => ['Administrator', 'InventoryManager'],
        'inventory_loan' => ['Administrator', 'InventoryManager'],
        'leave' => ['Administrator', 'HumanResourceManager'],
        'payroll' => ['Administrator'],
    ],
];
