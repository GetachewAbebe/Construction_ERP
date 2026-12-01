<?php

declare(strict_types=1);

/*
|--------------------------------------------------------------------------
| Accounts payable
|--------------------------------------------------------------------------
*/
return [
    /*
    | Three-way match: an invoice unit price may differ from the PO price by at most
    | this percentage. Larger differences are refused (amend the PO or get a credit note).
    */
    'price_tolerance_percent' => (float) env('PAYABLES_PRICE_TOLERANCE_PERCENT', 2),

    /*
    | Goods receiving: a PO line may be over-received by at most this percentage
    | (0 = never more than ordered). Allow a little for bulk materials such as sand.
    */
    'over_receipt_tolerance_percent' => (float) env('PAYABLES_OVER_RECEIPT_TOLERANCE_PERCENT', 5),

    /*
    | Withholding tax (Ethiopia: 2% on supplies at or above the threshold, excl. VAT).
    | Applied by default when the invoice subtotal reaches the threshold; can be changed per invoice.
    */
    'withholding_rate' => (float) env('PAYABLES_WITHHOLDING_RATE', 2),
    'withholding_threshold' => (float) env('PAYABLES_WITHHOLDING_THRESHOLD', 10000),
    // Payments for services (e.g. subcontractors) attract withholding from this amount.
    'services_withholding_threshold' => (float) env('PAYABLES_SERVICES_WITHHOLDING_THRESHOLD', 3000),

    /*
    | Days until payment is due when the vendor's payment terms carry no number of days.
    */
    'default_payment_days' => (int) env('PAYABLES_DEFAULT_PAYMENT_DAYS', 30),
];
