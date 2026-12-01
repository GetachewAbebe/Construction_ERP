<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $depreciation_run_id
 * @property int $fixed_asset_id
 * @property string $amount
 * @property string $accumulated_after
 */
class DepreciationLine extends Model
{
    protected $fillable = ['depreciation_run_id', 'fixed_asset_id', 'amount', 'accumulated_after'];

    protected $casts = ['amount' => 'decimal:2', 'accumulated_after' => 'decimal:2'];

    /**
     * @return BelongsTo<DepreciationRun, $this>
     */
    public function run(): BelongsTo
    {
        return $this->belongsTo(DepreciationRun::class, 'depreciation_run_id');
    }
}
