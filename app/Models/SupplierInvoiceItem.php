<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $supplier_invoice_id
 * @property int $purchase_order_item_id
 * @property string $item_name
 * @property string $unit_of_measurement
 * @property string $quantity
 * @property string $po_unit_price
 * @property string $unit_price
 * @property string $line_total
 * @property-read PurchaseOrderItem|null $purchaseOrderItem
 */
class SupplierInvoiceItem extends Model
{
    protected $fillable = [
        'supplier_invoice_id', 'purchase_order_item_id', 'item_name', 'unit_of_measurement',
        'quantity', 'po_unit_price', 'unit_price', 'line_total',
    ];

    protected $casts = [
        'quantity' => 'decimal:2',
        'po_unit_price' => 'decimal:2',
        'unit_price' => 'decimal:2',
        'line_total' => 'decimal:2',
    ];

    /**
     * @return BelongsTo<SupplierInvoice, $this>
     */
    public function invoice(): BelongsTo
    {
        return $this->belongsTo(SupplierInvoice::class, 'supplier_invoice_id');
    }

    /**
     * @return BelongsTo<PurchaseOrderItem, $this>
     */
    public function purchaseOrderItem(): BelongsTo
    {
        return $this->belongsTo(PurchaseOrderItem::class);
    }
}
