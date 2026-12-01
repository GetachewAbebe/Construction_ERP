<?php

declare(strict_types=1);

namespace App\Models;

use App\Services\DocumentNumbers;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $remittance_no
 * @property string $type
 * @property string $period_label
 * @property Carbon $payment_date
 * @property string $amount_paid
 * @property string $vat_output_cleared
 * @property string $vat_input_cleared
 * @property string $payment_method
 * @property string|null $reference
 * @property string|null $notes
 * @property int|null $paid_by
 */
class StatutoryRemittance extends Model
{
    /** Remittance type => [ledger role of the liability, label, authority]. */
    public const TYPES = [
        'vat' => ['vat_output', 'VAT', 'Ministry of Revenues'],
        'withholding_tax' => ['withholding_tax', 'Withholding tax (2%)', 'Ministry of Revenues'],
        'income_tax' => ['income_tax_payable', 'Employment income tax (PAYE)', 'Ministry of Revenues'],
        'pension' => ['pension_payable', 'Pension contributions', 'Private Organization Employees Pension Agency'],
        'payroll_deductions' => ['payroll_deductions_payable', 'Other payroll deductions', 'Various'],
    ];

    protected $fillable = [
        'remittance_no', 'type', 'period_label', 'payment_date', 'amount_paid', 'vat_output_cleared',
        'vat_input_cleared', 'payment_method', 'reference', 'notes', 'paid_by',
    ];

    protected $casts = [
        'payment_date' => 'date',
        'amount_paid' => 'decimal:2',
        'vat_output_cleared' => 'decimal:2',
        'vat_input_cleared' => 'decimal:2',
    ];

    public static function nextNumber(): string
    {
        return DocumentNumbers::next('statutory_remittances', 'remittance_no', 'REM-'.date('Y').'-');
    }

    public function label(): string
    {
        return self::TYPES[$this->type][1] ?? $this->type;
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function payer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'paid_by');
    }
}
