<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $change_order_id
 * @property int $project_cost_code_id
 * @property string $budget_change
 * @property-read ProjectCostCode $costCode
 */
class ChangeOrderLine extends Model
{
    protected $fillable = ['change_order_id', 'project_cost_code_id', 'budget_change'];

    protected $casts = ['budget_change' => 'decimal:2'];

    /**
     * @return BelongsTo<ProjectCostCode, $this>
     */
    public function costCode(): BelongsTo
    {
        return $this->belongsTo(ProjectCostCode::class, 'project_cost_code_id');
    }
}
