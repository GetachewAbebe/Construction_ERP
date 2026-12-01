<?php

declare(strict_types=1);

namespace App\Models;

use App\Services\DocumentNumbers;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $payment_no
 * @property int $supplier_invoice_id
 * @property int $vendor_id
 * @property Carbon $payment_date
 * @property string $amount
 * @property string $payment_method
 * @property string|null $bank_name
 * @property string|null $reference
 * @property int|null $paid_by
 * @property string|null $notes
 * @property-read SupplierInvoice|null $invoice
 */
class SupplierPayment extends Model
{
    protected $fillable = [
        'payment_no', 'supplier_invoice_id', 'vendor_id', 'payment_date', 'amount',
        'payment_method', 'bank_name', 'reference', 'paid_by', 'notes',
    ];

    protected $casts = [
        'payment_date' => 'date',
        'amount' => 'decimal:2',
    ];

    public static function nextNumber(): string
    {
        return DocumentNumbers::next('supplier_payments', 'payment_no', 'SPAY-'.date('Y').'-');
    }

    /**
     * @return BelongsTo<SupplierInvoice, $this>
     */
    public function invoice(): BelongsTo
    {
        return $this->belongsTo(SupplierInvoice::class, 'supplier_invoice_id');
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
    public function payer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'paid_by');
    }
}
