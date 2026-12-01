<?php

declare(strict_types=1);

namespace App\Enums;

use App\Enums\Concerns\HasOptions;

enum UserStatus: string
{
    use HasOptions;

    case Active = 'Active';
    case Inactive = 'Inactive';
    case Suspended = 'Suspended';

    public function label(): string
    {
        return $this->value;
    }
}
