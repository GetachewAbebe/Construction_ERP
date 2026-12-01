<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\WorkOrderStatus;
use App\Services\DocumentNumbers;
use App\Traits\LogsActivity;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $work_order_no
 * @property int $equipment_id
 * @property int|null $project_id
 * @property string $order_type
 * @property string $priority
 * @property WorkOrderStatus $status
 * @property string $title
 * @property float $operating_hours
 * @property string|null $fault_description
 * @property string|null $work_performed
 * @property int|null $assigned_mechanic_id
 * @property Carbon|null $start_date
 * @property Carbon|null $completed_date
 * @property float $downtime_hours
 * @property float $parts_cost
 * @property float $labor_cost
 * @property float $external_cost
 * @property float $total_cost
 * @property int|null $expense_id
 * @property string|null $notes
 * @property int|null $created_by
 * @property int|null $completed_by
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property Carbon|null $deleted_at
 * @property-read Equipment $equipment
 * @property-read Project|null $project
 * @property-read User|null $assignedMechanic
 * @property-read User|null $creator
 * @property-read User|null $completer
 * @property-read Expense|null $expense
 * @property-read Collection<int, MaintenanceWorkOrderPart> $parts
 */
class MaintenanceWorkOrder extends Model
{
    use LogsActivity, SoftDeletes;

    public const TYPE_PREVENTIVE = 'preventive';

    public const TYPE_BREAKDOWN = 'breakdown';

    public const TYPE_INSPECTION = 'inspection';

    public const TYPE_TIRE_TRACKS = 'tire_tracks';

    public const PRIORITY_ROUTINE = 'routine';

    public const PRIORITY_URGENT = 'urgent';

    public const PRIORITY_CRITICAL = 'critical_downtime';

    protected $fillable = [
        'work_order_no',
        'equipment_id',
        'project_id',
        'order_type',
        'priority',
        'status',
        'title',
        'operating_hours',
        'fault_description',
        'work_performed',
        'assigned_mechanic_id',
        'start_date',
        'completed_date',
        'downtime_hours',
        'parts_cost',
        'labor_cost',
        'external_cost',
        'total_cost',
        'expense_id',
        'notes',
        'created_by',
        'completed_by',
    ];

    protected $casts = [
        'status' => WorkOrderStatus::class,
        'operating_hours' => 'decimal:2',
        'downtime_hours' => 'decimal:2',
        'parts_cost' => 'decimal:2',
        'labor_cost' => 'decimal:2',
        'external_cost' => 'decimal:2',
        'total_cost' => 'decimal:2',
        'start_date' => 'datetime',
        'completed_date' => 'datetime',
    ];

    public static function generateWorkOrderNo(): string
    {
        return DocumentNumbers::next('maintenance_work_orders', 'work_order_no', 'WO-'.date('Y').'-');
    }

    /**
     * @return BelongsTo<Equipment, $this>
     */
    public function equipment(): BelongsTo
    {
        // Archived machines keep their maintenance history.
        return $this->belongsTo(Equipment::class)->withTrashed();
    }

    /**
     * @return BelongsTo<Project, $this>
     */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function assignedMechanic(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_mechanic_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function completer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'completed_by');
    }

    /**
     * @return BelongsTo<Expense, $this>
     */
    public function expense(): BelongsTo
    {
        return $this->belongsTo(Expense::class);
    }

    /**
     * @return HasMany<MaintenanceWorkOrderPart, $this>
     */
    public function parts(): HasMany
    {
        return $this->hasMany(MaintenanceWorkOrderPart::class);
    }
}
