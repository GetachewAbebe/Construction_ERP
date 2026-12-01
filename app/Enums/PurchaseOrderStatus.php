<?php

declare(strict_types=1);

namespace App\Enums;

use App\Enums\Concerns\HasOptions;

enum PurchaseOrderStatus: string
{
    use HasOptions;

    case PendingApproval = 'pending_approval';
    case Issued = 'issued';
    case PartiallyReceived = 'partially_received';
    case Received = 'received';
    case Cancelled = 'cancelled';
    case Rejected = 'rejected';

    public function label(): string
    {
        return match ($this) {
            self::PendingApproval => 'Awaiting Approval',
            self::Issued => 'Issued',
            self::PartiallyReceived => 'Partially Received',
            self::Received => 'Received',
            self::Cancelled => 'Cancelled',
            self::Rejected => 'Rejected',
        };
    }

    /**
     * Statuses in which goods can be received against the order.
     *
     * @return list<self>
     */
    public static function receivable(): array
    {
        return [self::Issued, self::PartiallyReceived];
    }

    /**
     * Statuses in which received goods can be invoiced by the supplier.
     *
     * @return list<self>
     */
    public static function invoiceable(): array
    {
        return [self::Issued, self::PartiallyReceived, self::Received];
    }
}
