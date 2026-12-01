<?php

declare(strict_types=1);

namespace App\Enums;

use App\Enums\Concerns\HasOptions;

enum ClientCertificateStatus: string
{
    use HasOptions;

    case Draft = 'draft';
    case Submitted = 'submitted';
    case Certified = 'certified';
    case PartiallyPaid = 'partially_paid';
    case Paid = 'paid';
    case Disputed = 'disputed';

    public function label(): string
    {
        return match ($this) {
            self::Draft => 'Draft',
            self::Submitted => 'Under Review',
            self::Certified => 'Certified',
            self::PartiallyPaid => 'Partially Paid',
            self::Paid => 'Paid',
            self::Disputed => 'Disputed',
        };
    }

    /**
     * Statuses from which a certificate can be certified (and its revenue posted).
     *
     * @return list<self>
     */
    public static function certifiable(): array
    {
        return [self::Draft, self::Submitted, self::Disputed];
    }

    /**
     * Statuses in which client payments can be recorded.
     *
     * @return list<self>
     */
    public static function payable(): array
    {
        return [self::Certified, self::PartiallyPaid];
    }

    /**
     * Statuses that count as certified revenue.
     *
     * @return list<self>
     */
    public static function certified(): array
    {
        return [self::Certified, self::PartiallyPaid, self::Paid];
    }
}
