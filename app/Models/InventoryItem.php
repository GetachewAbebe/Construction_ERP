<?php

declare(strict_types=1);

namespace App\Models;

use App\Traits\LogsActivity;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class InventoryItem extends Model
{
    /** @use HasFactory<\Database\Factories\InventoryItemFactory> */
    use HasFactory, LogsActivity, SoftDeletes;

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
        'store_location',
        'in_date',
        'status',
        'vendor_id', // Added by instruction
    ];

    /**
     * Attribute casting.
     */
    protected $casts = [
        'in_date' => 'date',
        'quantity' => 'integer',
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
     * Available quantity (stock minus approved loans).
     * If you don't want this yet, you can remove this accessor.
     */
    public function getAvailableQuantityAttribute(): int
    {
        $available = (int) $this->quantity - $this->on_loan_quantity;

        return $available > 0 ? $available : 0;
    }
}
