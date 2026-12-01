<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $material_issue_id
 * @property int $inventory_item_id
 * @property string $item_name
 * @property string $unit_of_measurement
 * @property string $quantity
 * @property string $returned_quantity
 * @property string $unit_cost
 * @property string $value
 */
class MaterialIssueItem extends Model
{
    protected $fillable = ['material_issue_id', 'inventory_item_id', 'item_name', 'unit_of_measurement', 'quantity', 'returned_quantity', 'unit_cost', 'value'];

    protected $casts = [
        'quantity' => 'decimal:3',
        'returned_quantity' => 'decimal:3',
        'unit_cost' => 'decimal:4',
        'value' => 'decimal:2',
    ];

    /**
     * @return BelongsTo<InventoryItem, $this>
     */
    public function item(): BelongsTo
    {
        return $this->belongsTo(InventoryItem::class, 'inventory_item_id');
    }
}
