<?php

declare(strict_types=1);

namespace App\Models;

use App\Services\DocumentNumbers;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ClientPaymentReceipt extends Model
{
    protected $fillable = [
        'client_payment_certificate_id',
        'receipt_no',
        'payment_date',
        'amount',
        'payment_method',
        'bank_name',
        'transaction_reference',
        'received_by',
        'notes',
    ];

    protected $casts = [
        'payment_date' => 'date',
        'amount' => 'decimal:2',
    ];

    public static function generateReceiptNo(): string
    {
        return DocumentNumbers::next('client_payment_receipts', 'receipt_no', 'CRCP-'.date('Y').'-');
    }

    /**
     * @return BelongsTo<ClientPaymentCertificate, $this>
     */
    public function certificate(): BelongsTo
    {
        return $this->belongsTo(ClientPaymentCertificate::class, 'client_payment_certificate_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function receiver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'received_by');
    }
}
