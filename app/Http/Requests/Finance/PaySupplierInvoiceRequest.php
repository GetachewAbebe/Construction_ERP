<?php

declare(strict_types=1);

namespace App\Http\Requests\Finance;

use App\Services\Payables\PayablesService;
use Illuminate\Foundation\Http\FormRequest;

/**
 * @phpstan-import-type SupplierPaymentData from PayablesService
 */
class PaySupplierInvoiceRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'amount' => ['required', 'numeric', 'min:0.01'],
            'payment_date' => ['required', 'date', 'before_or_equal:today'],
            'payment_method' => ['required', 'string', 'in:Bank Transfer,CPO,Cheque,Cash'],
            'bank_name' => ['nullable', 'string', 'max:100'],
            'reference' => ['nullable', 'string', 'max:100'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }

    /**
     * @return SupplierPaymentData
     */
    public function payload(): array
    {
        /** @var SupplierPaymentData */
        return $this->validated();
    }
}
