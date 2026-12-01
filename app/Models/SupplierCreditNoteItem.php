<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $supplier_credit_note_id
 * @property int $supplier_invoice_item_id
 * @property string $quantity
 * @property string $unit_price
 * @property string $line_total
 * @property string $stock_value
 * @property-read SupplierInvoiceItem $invoiceItem
 */
class SupplierCreditNoteItem extends Model
{
    protected $fillable = ['supplier_credit_note_id', 'supplier_invoice_item_id', 'quantity', 'unit_price', 'line_total', 'stock_value'];

    protected $casts = ['quantity' => 'decimal:2', 'unit_price' => 'decimal:2', 'line_total' => 'decimal:2', 'stock_value' => 'decimal:2'];

    /**
     * @return BelongsTo<SupplierInvoiceItem, $this>
     */
    public function invoiceItem(): BelongsTo
    {
        return $this->belongsTo(SupplierInvoiceItem::class, 'supplier_invoice_item_id');
    }
}
