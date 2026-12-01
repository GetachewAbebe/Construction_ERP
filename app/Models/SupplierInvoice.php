<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\SupplierInvoiceStatus;
use App\Services\DocumentNumbers;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $invoice_no
 * @property string $vendor_invoice_no
 * @property int $vendor_id
 * @property int $purchase_order_id
 * @property int|null $project_id
 * @property Carbon $invoice_date
 * @property Carbon $due_date
 * @property string $subtotal
 * @property string $tax_rate
 * @property string $tax_amount
 * @property string $total_amount
 * @property string $withholding_rate
 * @property string $withholding_amount
 * @property string $net_payable
 * @property string $price_variance
 * @property string $amount_paid
 * @property string $credited_amount
 * @property string $balance_due
 * @property SupplierInvoiceStatus $status
 * @property int|null $submitted_by
 * @property int|null $approved_by
 * @property Carbon|null $approved_at
 * @property string|null $rejection_reason
 * @property string|null $notes
 * @property-read Collection<int, SupplierInvoiceItem> $items
 * @property-read Vendor|null $vendor
 * @property-read PurchaseOrder|null $purchaseOrder
 */
class SupplierInvoice extends Model
{
    protected $fillable = [
        'invoice_no', 'vendor_invoice_no', 'vendor_id', 'purchase_order_id', 'project_id',
        'invoice_date', 'due_date', 'subtotal', 'tax_rate', 'tax_amount', 'total_amount',
        'withholding_rate', 'withholding_amount', 'net_payable', 'price_variance',
        'amount_paid', 'credited_amount', 'balance_due', 'status', 'submitted_by', 'approved_by', 'approved_at',
        'rejection_reason', 'notes',
    ];

    protected $casts = [
        'status' => SupplierInvoiceStatus::class,
        'invoice_date' => 'date',
        'due_date' => 'date',
        'approved_at' => 'datetime',
        'subtotal' => 'decimal:2',
        'tax_rate' => 'decimal:2',
        'tax_amount' => 'decimal:2',
        'total_amount' => 'decimal:2',
        'withholding_rate' => 'decimal:2',
        'withholding_amount' => 'decimal:2',
        'net_payable' => 'decimal:2',
        'price_variance' => 'decimal:2',
        'amount_paid' => 'decimal:2',
        'credited_amount' => 'decimal:2',
        'balance_due' => 'decimal:2',
    ];

    public static function nextNumber(): string
    {
        return DocumentNumbers::next('supplier_invoices', 'invoice_no', 'SINV-'.date('Y').'-');
    }

    public function isOverdue(): bool
    {
        return in_array($this->status, SupplierInvoiceStatus::open(), true) && $this->due_date->isPast() && ! $this->due_date->isToday();
    }

    /**
     * @return HasMany<SupplierInvoiceItem, $this>
     */
    public function items(): HasMany
    {
        return $this->hasMany(SupplierInvoiceItem::class);
    }

    /**
     * @return HasMany<SupplierCreditNote, $this>
     */
    public function creditNotes(): HasMany
    {
        return $this->hasMany(SupplierCreditNote::class);
    }

    /**
     * @return HasMany<SupplierPayment, $this>
     */
    public function payments(): HasMany
    {
        return $this->hasMany(SupplierPayment::class);
    }

    /**
     * @return BelongsTo<Vendor, $this>
     */
    public function vendor(): BelongsTo
    {
        return $this->belongsTo(Vendor::class);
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
