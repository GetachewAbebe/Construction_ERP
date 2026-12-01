<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * A store holding stock: central yard or a project site store.
 *
 * @property int $id
 * @property string $code
 * @property string $name
 * @property string|null $location
 * @property int|null $project_id
 * @property string|null $keeper_name
 * @property bool $is_active
 */
class Warehouse extends Model
{
    protected $fillable = ['code', 'name', 'location', 'project_id', 'keeper_name', 'is_active'];

    protected $casts = ['is_active' => 'boolean'];

    protected static function booted(): void
    {
        // Item rows keep a copy of the warehouse name for display and legacy filters.
        static::updated(function (Warehouse $warehouse): void {
            if ($warehouse->wasChanged('name')) {
                InventoryItem::where('warehouse_id', $warehouse->id)->update(['store_location' => $warehouse->name]);
            }
        });
    }

    /**
     * @return HasMany<InventoryItem, $this>
     */
    public function items(): HasMany
    {
        return $this->hasMany(InventoryItem::class);
    }

    /**
     * @return BelongsTo<Project, $this>
     */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }
}
