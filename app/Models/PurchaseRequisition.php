<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\PurchaseRequisitionStatus;
use App\Services\DocumentNumbers;
use App\Traits\LogsActivity;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * @property PurchaseRequisitionStatus $status
 */
class PurchaseRequisition extends Model
{
    use LogsActivity, SoftDeletes;

    protected $fillable = [
        'requisition_no',
        'project_id',
        'requested_by',
        'required_date',
        'priority',
        'status',
        'purpose',
        'remarks',
        'approved_by',
        'approved_at',
        'rejection_reason',
    ];

    protected $casts = [
        'status' => PurchaseRequisitionStatus::class,
        'required_date' => 'date',
        'approved_at' => 'datetime',
    ];

    public static function generateRequisitionNo(): string
    {
        return DocumentNumbers::next('purchase_requisitions', 'requisition_no', 'PR-'.date('Y').'-');
    }

    /** Number shown on the create form; not reserved. */
    public static function previewRequisitionNo(): string
    {
        return DocumentNumbers::peek('purchase_requisitions', 'requisition_no', 'PR-'.date('Y').'-');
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
    public function requester(): BelongsTo
    {
        return $this->belongsTo(User::class, 'requested_by');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    /**
     * @return HasMany<PurchaseRequisitionItem, $this>
     */
    public function items(): HasMany
    {
        return $this->hasMany(PurchaseRequisitionItem::class);
    }

    /**
     * @return HasMany<PurchaseOrder, $this>
     */
    public function purchaseOrders(): HasMany
    {
        return $this->hasMany(PurchaseOrder::class);
    }

    public function getTotalEstimatedAmountAttribute(): float
    {
        return (float) $this->items->sum(function ($item) {
            return (float) $item->quantity_requested * (float) $item->estimated_unit_price;
        });
    }
}
