<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property int $material_return_id
 * @property int $material_issue_item_id
 * @property int $inventory_item_id
 * @property string $quantity
 * @property string $unit_cost
 * @property string $value
 */
class MaterialReturnItem extends Model
{
    protected $fillable = ['material_return_id', 'material_issue_item_id', 'inventory_item_id', 'quantity', 'unit_cost', 'value'];

    protected $casts = ['quantity' => 'decimal:3', 'unit_cost' => 'decimal:4', 'value' => 'decimal:2'];
}
