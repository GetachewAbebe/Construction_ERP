<?php

declare(strict_types=1);

namespace App\Models;

use App\Traits\LogsActivity;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class InventoryItem extends Model
{
    use LogsActivity, SoftDeletes;

    protected $table = 'inventory_items';

    /**
     * Mass-assignable attributes.
     */
    protected $fillable = [
        'item_no',
        'name',
        'description',
        'classification_id',
        'category', // Legacy
        'unit_of_measurement',
        'quantity',
        'reorder_level',
        'unit_cost',
        'store_location',
        'warehouse_id',
        'in_date',
        'status',
        'vendor_id', // Added by instruction
    ];

    /**
     * Attribute casting.
     */
    protected $casts = [
        'in_date' => 'date',
        'quantity' => 'float',
        'reorder_level' => 'float',
        'unit_cost' => 'float',
        'classification_id' => 'integer',
    ];

    /**
     * Relationship: The strategic classification this asset belongs to.
     *
     * @return BelongsTo<AssetClassification, $this>
     */
    public function classification(): BelongsTo
    {
        return $this->belongsTo(AssetClassification::class, 'classification_id');
    }

    /**
     * Relationship: The vendor / supplier of this item.
     *
     * @return BelongsTo<Vendor, $this>
     */
    public function vendor(): BelongsTo
    {
        return $this->belongsTo(Vendor::class);
    }

    /**
     * @return BelongsTo<Warehouse, $this>
     */
    public function warehouse(): BelongsTo
    {
        return $this->belongsTo(Warehouse::class);
    }

    /**
     * At or below this quantity the item needs reordering: its own level, or the company default.
     */
    public function reorderPoint(): float
    {
        return $this->reorder_level !== null ? (float) $this->reorder_level : self::defaultReorderLevel();
    }

    public function isLowOnStock(): bool
    {
        return (float) $this->quantity <= $this->reorderPoint();
    }

    public static function defaultReorderLevel(): float
    {
        return (float) config('inventory.low_stock_threshold', 5);
    }

    /**
     * Items still in stock but at or below their reorder point.
     *
     * @param  Builder<InventoryItem>  $query
     */
    public function scopeLowStock(Builder $query): void
    {
        $query->where('quantity', '>', 0)->whereRaw('quantity <= COALESCE(reorder_level, ?)', [self::defaultReorderLevel()]);
    }

    /**
     * @param  Builder<InventoryItem>  $query
     */
    public function scopeOutOfStock(Builder $query): void
    {
        $query->where('quantity', '<=', 0);
    }

    /**
     * Items above their reorder point.
     *
     * @param  Builder<InventoryItem>  $query
     */
    public function scopeInStock(Builder $query): void
    {
        $query->whereRaw('quantity > COALESCE(reorder_level, ?)', [self::defaultReorderLevel()]);
    }

    /**
     * Quantity the company owns at this location: on hand plus tools out on approved loans.
     */
    public function ownedQuantity(): float
    {
        return round((float) $this->quantity + (float) $this->on_loan_quantity, 3);
    }

    /**
     * All loans associated with this inventory item.
     *
     * @return HasMany<InventoryLoan, $this>
     */
    public function loans(): HasMany
    {
        return $this->hasMany(InventoryLoan::class, 'inventory_item_id');
    }

    /**
     * Audit logs associated with this inventory item.
     *
     * @return HasMany<InventoryLog, $this>
     */
    public function logs(): HasMany
    {
        return $this->hasMany(InventoryLog::class, 'inventory_item_id');
    }

    /**
     * Accessors / helpers
     */

    /**
     * Quantity currently out on approved loans.
     */
    public function getOnLoanQuantityAttribute(): int
    {
        return (int) $this->loans()
            ->where('status', 'approved')
            ->sum('quantity');
    }

    /**
     * Quantity available to issue or lend.
     *
     * Approving a loan already deducts it from `quantity` (and returning credits it
     * back), so on-hand stock is the available figure. Subtracting approved loans
     * again here would double-count them.
     */
    public function getAvailableQuantityAttribute(): float
    {
        return max(0.0, (float) $this->quantity);
    }
}
