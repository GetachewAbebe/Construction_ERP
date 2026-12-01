<?php

declare(strict_types=1);

namespace App\Models;

use App\Traits\LogsActivity;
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
