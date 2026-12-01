<?php

declare(strict_types=1);

namespace App\Models;

use App\Services\DocumentNumbers;
use App\Traits\LogsActivity;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class GoodsReceivingNote extends Model
{
    use LogsActivity, SoftDeletes;

    protected $fillable = [
        'grn_no',
        'purchase_order_id',
        'project_id',
        'vendor_id',
        'received_by',
        'received_date',
        'delivery_note_no',
        'status',
        'remarks',
    ];

    protected $casts = [
        'received_date' => 'date',
    ];

    public static function generateGrnNo(): string
    {
        return DocumentNumbers::next('goods_receiving_notes', 'grn_no', 'GRN-'.date('Y').'-');
    }

    /** Number shown on the create form; not reserved. */
    public static function previewGrnNo(): string
    {
        return DocumentNumbers::peek('goods_receiving_notes', 'grn_no', 'GRN-'.date('Y').'-');
    }

    /**
     * @return BelongsTo<PurchaseOrder, $this>
     */
    public function purchaseOrder(): BelongsTo
    {
        return $this->belongsTo(PurchaseOrder::class);
    }

    /**
     * @return BelongsTo<Project, $this>
     */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    /**
     * @return BelongsTo<Vendor, $this>
     */
    public function vendor(): BelongsTo
    {
        return $this->belongsTo(Vendor::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function receiver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'received_by');
    }

    /**
     * @return HasMany<GoodsReceivingNoteItem, $this>
     */
    public function items(): HasMany
    {
        return $this->hasMany(GoodsReceivingNoteItem::class);
    }

    public function getTotalQuantityAcceptedAttribute(): float
    {
        return (float) $this->items()->sum('quantity_accepted');
    }
}
