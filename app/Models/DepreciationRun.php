<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int $id
 * @property string $period
 * @property string $total_amount
 * @property int $asset_count
 * @property int|null $posted_by
 */
class DepreciationRun extends Model
{
    protected $fillable = ['period', 'total_amount', 'asset_count', 'posted_by'];

    protected $casts = ['total_amount' => 'decimal:2'];

    /**
     * @return HasMany<DepreciationLine, $this>
     */
    public function lines(): HasMany
    {
        return $this->hasMany(DepreciationLine::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function poster(): BelongsTo
    {
        return $this->belongsTo(User::class, 'posted_by');
    }
}
