<?php

declare(strict_types=1);

namespace App\Enums;

use App\Enums\Concerns\HasOptions;

enum ChangeOrderStatus: string
{
    use HasOptions;

    case PendingApproval = 'pending_approval';
    case Approved = 'approved';
    case Rejected = 'rejected';

    public function label(): string
    {
        return match ($this) {
            self::PendingApproval => 'Awaiting Approval',
            self::Approved => 'Approved',
            self::Rejected => 'Rejected',
        };
    }
}
