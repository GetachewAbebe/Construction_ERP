<?php

declare(strict_types=1);

namespace App\Http\Requests\Finance;

use App\Models\SubcontractorCertificate;
use App\Services\Projects\ContractSettlementService;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Pays a certified amount, or releases retention.
 *
 * @phpstan-import-type SubcontractorPaymentData from ContractSettlementService
 */
class PaySubcontractorRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('pay', SubcontractorCertificate::class) ?? false;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'amount' => ['required', 'numeric', 'min:0.01'],
            'payment_date' => ['required', 'date', 'before_or_equal:today'],
            'payment_method' => ['required', 'in:Bank Transfer,CPO,Cheque,Cash'],
            'reference' => ['nullable', 'string', 'max:100'],
            'withholding_rate' => ['nullable', 'numeric', 'min:0', 'max:100'],
        ];
    }

    /**
     * @return SubcontractorPaymentData
     */
    public function payload(): array
    {
        /** @var SubcontractorPaymentData */
        return $this->validated();
    }
}
