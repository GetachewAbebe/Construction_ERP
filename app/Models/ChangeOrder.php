<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\ChangeOrderStatus;
use App\Services\DocumentNumbers;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * Variation to a project: changes the contract value and/or moves budget between cost codes.
 *
 * @property int $id
 * @property string $change_order_no
 * @property int $project_id
 * @property string $title
 * @property string|null $description
 * @property string $reason
 * @property string $contract_change
 * @property ChangeOrderStatus $status
 * @property int|null $submitted_by
 * @property int|null $approved_by
 * @property Carbon|null $approved_at
 * @property string|null $rejection_reason
 * @property-read Collection<int, ChangeOrderLine> $lines
 */
class ChangeOrder extends Model
{
    public const REASONS = ['client_instruction', 'design_change', 'site_condition', 'internal'];

    protected $fillable = [
        'change_order_no', 'project_id', 'title', 'description', 'reason', 'contract_change',
        'status', 'submitted_by', 'approved_by', 'approved_at', 'rejection_reason',
    ];

    protected $casts = [
        'status' => ChangeOrderStatus::class,
        'contract_change' => 'decimal:2',
        'approved_at' => 'datetime',
    ];

    public static function nextNumber(): string
    {
        return DocumentNumbers::next('change_orders', 'change_order_no', 'CO-'.date('Y').'-');
    }

    /**
     * @return HasMany<ChangeOrderLine, $this>
     */
    public function lines(): HasMany
    {
        return $this->hasMany(ChangeOrderLine::class);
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
    public function submitter(): BelongsTo
    {
        return $this->belongsTo(User::class, 'submitted_by');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }
}
