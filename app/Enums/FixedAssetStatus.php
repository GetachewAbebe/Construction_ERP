<?php

declare(strict_types=1);

namespace App\Enums;

use App\Enums\Concerns\HasOptions;

enum FixedAssetStatus: string
{
    use HasOptions;

    case Active = 'active';
    case FullyDepreciated = 'fully_depreciated';
    case Disposed = 'disposed';

    public function label(): string
    {
        return match ($this) {
            self::Active => 'Active',
            self::FullyDepreciated => 'Fully Depreciated',
            self::Disposed => 'Disposed',
        };
    }
}
