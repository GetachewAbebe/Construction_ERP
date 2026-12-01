<?php

declare(strict_types=1);

namespace App\Models;

use App\Services\DocumentNumbers;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * Supplier credit note against an invoice: a price allowance or goods returned to the supplier.
 *
 * @property int $id
 * @property string $credit_note_no
 * @property string|null $vendor_credit_note_no
 * @property int $supplier_invoice_id
 * @property int $vendor_id
 * @property string $type
 * @property Carbon $credit_date
 * @property string $reason
 * @property string $subtotal
 * @property string $tax_amount
 * @property string $withholding_amount
 * @property string $net_amount
 * @property int|null $created_by
 * @property-read SupplierInvoice $invoice
 * @property-read Collection<int, SupplierCreditNoteItem> $items
 */
class SupplierCreditNote extends Model
{
    public const TYPE_PRICE_ADJUSTMENT = 'price_adjustment';

    public const TYPE_GOODS_RETURN = 'goods_return';

    protected $fillable = [
        'credit_note_no', 'vendor_credit_note_no', 'supplier_invoice_id', 'vendor_id', 'type', 'credit_date',
        'reason', 'subtotal', 'tax_amount', 'withholding_amount', 'net_amount', 'created_by',
    ];

    protected $casts = [
        'credit_date' => 'date',
        'subtotal' => 'decimal:2',
        'tax_amount' => 'decimal:2',
        'withholding_amount' => 'decimal:2',
        'net_amount' => 'decimal:2',
    ];

    public static function nextNumber(): string
    {
        return DocumentNumbers::next('supplier_credit_notes', 'credit_note_no', 'SCN-'.date('Y').'-');
    }

    /**
     * @return BelongsTo<SupplierInvoice, $this>
     */
    public function invoice(): BelongsTo
    {
        return $this->belongsTo(SupplierInvoice::class, 'supplier_invoice_id');
    }

    /**
     * @return HasMany<SupplierCreditNoteItem, $this>
     */
    public function items(): HasMany
    {
        return $this->hasMany(SupplierCreditNoteItem::class);
    }
}
