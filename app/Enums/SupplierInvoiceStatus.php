<?php

declare(strict_types=1);

namespace App\Enums;

use App\Enums\Concerns\HasOptions;

enum SupplierInvoiceStatus: string
{
    use HasOptions;

    case PendingApproval = 'pending_approval';
    case Approved = 'approved';
    case PartiallyPaid = 'partially_paid';
    case Paid = 'paid';
    case Rejected = 'rejected';

    public function label(): string
    {
        return match ($this) {
            self::PendingApproval => 'Awaiting Approval',
            self::Approved => 'Approved · Unpaid',
            self::PartiallyPaid => 'Partially Paid',
            self::Paid => 'Paid',
            self::Rejected => 'Rejected',
        };
    }

    /**
     * Approved invoices with money still owed to the supplier.
     *
     * @return list<self>
     */
    public static function open(): array
    {
        return [self::Approved, self::PartiallyPaid];
    }
}
