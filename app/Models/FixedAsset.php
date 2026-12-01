<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\FixedAssetStatus;
use App\Services\DocumentNumbers;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $asset_no
 * @property string $name
 * @property string $category
 * @property string|null $serial_number
 * @property string|null $description
 * @property int|null $equipment_id
 * @property int|null $project_id
 * @property string $acquired_via
 * @property int|null $inventory_item_id
 * @property Carbon $acquisition_date
 * @property string $cost
 * @property string $residual_value
 * @property int $useful_life_months
 * @property string $accumulated_depreciation
 * @property FixedAssetStatus $status
 * @property Carbon|null $disposed_at
 * @property string|null $disposal_proceeds
 * @property string|null $disposal_gain_loss
 * @property int|null $created_by
 */
class FixedAsset extends Model
{
    public const CATEGORIES = [
        'heavy_equipment' => 'Heavy equipment & machinery',
        'vehicles' => 'Vehicles',
        'tools' => 'Tools & small equipment',
        'buildings' => 'Buildings & site structures',
        'office_it' => 'Office & IT equipment',
        'furniture' => 'Furniture & fittings',
    ];

    protected $fillable = [
        'asset_no', 'name', 'category', 'serial_number', 'description', 'equipment_id', 'project_id',
        'acquired_via', 'inventory_item_id', 'acquisition_date', 'cost', 'residual_value', 'useful_life_months',
        'accumulated_depreciation', 'status', 'disposed_at', 'disposal_proceeds', 'disposal_gain_loss', 'created_by',
    ];

    protected $casts = [
        'status' => FixedAssetStatus::class,
        'acquisition_date' => 'date',
        'disposed_at' => 'date',
        'cost' => 'decimal:2',
        'residual_value' => 'decimal:2',
        'accumulated_depreciation' => 'decimal:2',
        'disposal_proceeds' => 'decimal:2',
        'disposal_gain_loss' => 'decimal:2',
    ];

    protected $appends = ['net_book_value', 'monthly_depreciation'];

    public static function nextNumber(): string
    {
        return DocumentNumbers::next('fixed_assets', 'asset_no', 'FA-'.date('Y').'-');
    }

    public function getNetBookValueAttribute(): float
    {
        return round((float) $this->cost - (float) $this->accumulated_depreciation, 2);
    }

    public function getMonthlyDepreciationAttribute(): float
    {
        return round(((float) $this->cost - (float) $this->residual_value) / max(1, $this->useful_life_months), 2);
    }

    public function remainingDepreciable(): float
    {
        return max(0.0, round((float) $this->cost - (float) $this->residual_value - (float) $this->accumulated_depreciation, 2));
    }

    /**
     * @return BelongsTo<Project, $this>
     */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    /**
     * @return BelongsTo<Equipment, $this>
     */
    public function equipment(): BelongsTo
    {
        return $this->belongsTo(Equipment::class);
    }

    /**
     * @return HasMany<DepreciationLine, $this>
     */
    public function depreciationLines(): HasMany
    {
        return $this->hasMany(DepreciationLine::class);
    }
}
