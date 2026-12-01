<?php

declare(strict_types=1);

namespace App\Services\Ledger\Postings;

use App\Services\Ledger\Ledger;

/**
 * Translates operational documents into journal entries, one subclass per business area.
 *
 * Every posting is idempotent (one entry per document + event) and must be called
 * inside the same DB transaction that changes the document's status, so the
 * books and the document can never disagree.
 */
abstract class Posting
{
    public const EVENT_APPROVED = 'approved';

    public const EVENT_RECEIVED = 'received';

    public const EVENT_CERTIFIED = 'certified';

    public const EVENT_PAID = 'paid';

    public function __construct(protected readonly Ledger $ledger) {}

    protected function cashOrBank(string $paymentMethod): string
    {
        $cashMethods = array_map('mb_strtolower', (array) config('ledger.cash_payment_methods', ['cash']));

        return in_array(mb_strtolower(trim($paymentMethod)), $cashMethods, true) ? 'cash' : 'bank';
    }
}
