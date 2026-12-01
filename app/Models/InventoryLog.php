<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class InventoryLog extends Model
{
    protected $fillable = [
        'inventory_item_id',
        'user_id',
        'change_amount',
        'previous_quantity',
        'new_quantity',
        'reason',
        'remarks',
        'warehouse_id',
        'unit_cost',
        'value',
        'project_id',
        'source_type',
        'source_id',
    ];

    protected $casts = [
        'change_amount' => 'float',
        'previous_quantity' => 'float',
        'new_quantity' => 'float',
        'unit_cost' => 'float',
        'value' => 'float',
    ];

    /**
     * @return BelongsTo<InventoryItem, $this>
     */
    public function item(): BelongsTo
    {
        return $this->belongsTo(InventoryItem::class, 'inventory_item_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
