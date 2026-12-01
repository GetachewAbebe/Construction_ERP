<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\MusterRollStatus;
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
 * @property string $muster_roll_no
 * @property int $project_id
 * @property Carbon $date
 * @property string|null $title
 * @property int|null $supervisor_id
 * @property int|null $approved_by
 * @property Carbon|null $approved_at
 * @property MusterRollStatus $status
 * @property int $total_workers
 * @property float $total_regular_amount
 * @property float $total_overtime_amount
 * @property float $total_deductions
 * @property float $total_net_amount
 * @property string|null $payment_method
 * @property int|null $paid_by
 * @property Carbon|null $paid_at
 * @property string|null $payout_reference
 * @property int|null $expense_id
 * @property string|null $notes
 * @property int|null $created_by
 * @property int|null $updated_by
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property Carbon|null $deleted_at
 * @property-read Project $project
 * @property-read User|null $supervisor
 * @property-read User|null $approvedBy
 * @property-read User|null $paidBy
 * @property-read Expense|null $expense
 * @property-read User|null $creator
 * @property-read Collection<int, MusterRollItem> $items
 */
class MusterRoll extends Model
{
    use LogsActivity, SoftDeletes;

    protected $fillable = [
        'muster_roll_no',
        'project_id',
        'date',
        'title',
        'supervisor_id',
        'approved_by',
        'approved_at',
        'status',
        'total_workers',
        'total_regular_amount',
        'total_overtime_amount',
        'total_deductions',
        'total_net_amount',
        'payment_method',
        'paid_by',
        'paid_at',
        'payout_reference',
        'expense_id',
        'notes',
        'created_by',
        'updated_by',
    ];

    protected $casts = [
        'status' => MusterRollStatus::class,
        'date' => 'date',
        'approved_at' => 'datetime',
        'paid_at' => 'datetime',
        'total_regular_amount' => 'decimal:2',
        'total_overtime_amount' => 'decimal:2',
        'total_deductions' => 'decimal:2',
        'total_net_amount' => 'decimal:2',
        'total_workers' => 'integer',
    ];

    public static function generateMusterRollNo(): string
    {
        return DocumentNumbers::next('muster_rolls', 'muster_roll_no', 'MR-'.date('Y').'-');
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
    public function supervisor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'supervisor_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function approvedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function paidBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'paid_by');
    }

    /**
     * @return BelongsTo<Expense, $this>
     */
    public function expense(): BelongsTo
    {
        return $this->belongsTo(Expense::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * @return HasMany<MusterRollItem, $this>
     */
    public function items(): HasMany
    {
        return $this->hasMany(MusterRollItem::class);
    }
}
