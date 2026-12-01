<?php

declare(strict_types=1);

namespace App\Http\Requests\Finance;

use App\Models\StatutoryRemittance;
use App\Services\Tax\RemittanceService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * @phpstan-import-type RemittanceData from RemittanceService
 */
class StoreStatutoryRemittanceRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'type' => ['required', Rule::in(array_keys(StatutoryRemittance::TYPES))],
            'period' => ['required', 'date_format:Y-m'],
            'payment_date' => ['required', 'date', 'before_or_equal:today'],
            'amount' => ['nullable', 'numeric', 'min:0.01'],
            'payment_method' => ['required', 'in:Bank Transfer,CPO,Cheque,Cash'],
            'reference' => ['nullable', 'string', 'max:100'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }

    /**
     * @return RemittanceData
     */
    public function payload(): array
    {
        /** @var RemittanceData */
        return $this->validated();
    }
}
