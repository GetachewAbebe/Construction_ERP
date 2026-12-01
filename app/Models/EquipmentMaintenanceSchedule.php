<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $name
 * @property string|null $equipment_type
 * @property int $interval_hours
 * @property int|null $interval_days
 * @property string|null $description
 * @property list<string>|null $checklist_tasks
 * @property bool $is_active
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class EquipmentMaintenanceSchedule extends Model
{
    protected $fillable = [
        'name',
        'equipment_type',
        'interval_hours',
        'interval_days',
        'description',
        'checklist_tasks',
        'is_active',
    ];

    protected $casts = [
        'interval_hours' => 'integer',
        'interval_days' => 'integer',
        'checklist_tasks' => 'array',
        'is_active' => 'boolean',
    ];

    /**
     * @param  Builder<self>  $query
     */
    public function scopeActive(Builder $query): void
    {
        $query->where('is_active', true);
    }
}
