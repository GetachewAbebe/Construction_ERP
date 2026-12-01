<?php

declare(strict_types=1);

namespace App\Enums;

use App\Enums\Concerns\HasOptions;

enum SubcontractorCertificateStatus: string
{
    use HasOptions;

    case Pending = 'pending';
    case Approved = 'approved';
    case Paid = 'paid';
    case Rejected = 'rejected';

    public function label(): string
    {
        return match ($this) {
            self::Pending => 'Awaiting Approval',
            self::Approved => 'Approved',
            self::Paid => 'Paid',
            self::Rejected => 'Rejected',
        };
    }

    /**
     * Statuses that count as certified work (cost and payable recognised).
     *
     * @return list<self>
     */
    public static function certified(): array
    {
        return [self::Approved, self::Paid];
    }
}
