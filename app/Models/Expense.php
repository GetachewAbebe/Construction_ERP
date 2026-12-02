<?php

declare(strict_types=1);

namespace App\Models;

use App\Traits\LogsActivity;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Carbon;

/**
 * App\Models\Expense
 *
 * @property int $id
 * @property int $project_id
 * @property int $user_id
 * @property float $amount
 * @property string $category
 * @property string|null $description
 * @property Carbon $expense_date
 * @property string|null $reference_no
 * @property string $status
 * @property int|null $approved_by
 * @property int|null $rejected_by
 * @property string|null $rejection_reason
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property Carbon|null $deleted_at
 * @property-read Project $project
 * @property-read User|null $user
 * @property-read User|null $approvedBy
 * @property-read User|null $rejectedBy
 * @property int|null $project_cost_code_id
 */
class Expense extends Model
{
    use LogsActivity, SoftDeletes;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'project_id',
        'user_id',
        'amount',
        'category',
        'description',
        'expense_date',
        'reference_no',
        'attachment_path',
        'status',
        'approved_by',
        'rejected_by',
        'rejection_reason',
        'payment_status',
        'paid_at',
        'paid_by',
        'payment_method',
        'payment_reference',
        'project_cost_code_id',
    ];

    /**
     * The accessors to append to the model's array form.
     *
     * @var list<string>
     */
    protected $appends = [
        'attachment_url',
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'expense_date' => 'date',
        'paid_at' => 'date',
        'amount' => 'decimal:2',
    ];

    /**
     * URL of the receipt; the file is private and served to finance users only.
     * Null when the expense was loaded without its attachment column (e.g. `expense:id,amount`).
     */
    public function getAttachmentUrlAttribute(): ?string
    {
        if (! array_key_exists('attachment_path', $this->getAttributes())) {
            return null;
        }

        return $this->attachment_path
            ? route('finance.expenses.attachment', $this->id)
            : null;
    }

    /**
     * Get the construction site project that owns this field expenditure.
     *
     * @return BelongsTo<Project, $this>
     */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    /**
     * Get the operator user who logged this transaction entry.
     *
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get the management user who approved this resource usage request.
     *
     * @return BelongsTo<User, $this>
     */
    public function approvedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    /**
     * Get the management auditor who rejected this transaction allocation.
     *
     * @return BelongsTo<User, $this>
     */
    public function rejectedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'rejected_by');
    }
}
