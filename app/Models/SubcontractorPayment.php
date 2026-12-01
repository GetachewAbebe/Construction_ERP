<?php

declare(strict_types=1);

namespace App\Models;

use App\Services\DocumentNumbers;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * Payment to a subcontractor against a certificate, or release of retention held.
 *
 * @property int $id
 * @property string $payment_no
 * @property int $subcontractor_id
 * @property int|null $subcontractor_certificate_id
 * @property string $type
 * @property Carbon $payment_date
 * @property string $gross_amount
 * @property string $withholding_rate
 * @property string $withholding_amount
 * @property string $net_paid
 * @property string $payment_method
 * @property string|null $reference
 * @property int|null $paid_by
 * @property-read Subcontractor $subcontractor
 * @property-read SubcontractorCertificate|null $certificate
 */
class SubcontractorPayment extends Model
{
    public const TYPE_CERTIFICATE = 'certificate';

    public const TYPE_RETENTION = 'retention_release';

    protected $fillable = [
        'payment_no', 'subcontractor_id', 'subcontractor_certificate_id', 'type', 'payment_date', 'gross_amount',
        'withholding_rate', 'withholding_amount', 'net_paid', 'payment_method', 'reference', 'paid_by',
    ];

    protected $casts = [
        'payment_date' => 'date',
        'gross_amount' => 'decimal:2',
        'withholding_rate' => 'decimal:2',
        'withholding_amount' => 'decimal:2',
        'net_paid' => 'decimal:2',
    ];

    public static function nextNumber(): string
    {
        return DocumentNumbers::next('subcontractor_payments', 'payment_no', 'SCP-'.date('Y').'-');
    }

    /**
     * @return BelongsTo<Subcontractor, $this>
     */
    public function subcontractor(): BelongsTo
    {
        return $this->belongsTo(Subcontractor::class);
    }

    /**
     * @return BelongsTo<SubcontractorCertificate, $this>
     */
    public function certificate(): BelongsTo
    {
        return $this->belongsTo(SubcontractorCertificate::class, 'subcontractor_certificate_id');
    }
}
