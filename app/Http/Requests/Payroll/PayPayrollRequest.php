<?php

declare(strict_types=1);

namespace App\Http\Requests\Payroll;

use App\Services\Payroll\PayrollService;
use Illuminate\Foundation\Http\FormRequest;

/**
 * @phpstan-import-type SalaryPaymentData from PayrollService
 */
class PayPayrollRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'paid_at' => ['required', 'date', 'before_or_equal:today'],
            'payment_method' => ['required', 'string', 'in:Bank Transfer,Cash,Cheque'],
            'payment_reference' => ['nullable', 'string', 'max:100'],
        ];
    }

    /**
     * @return SalaryPaymentData
     */
    public function payload(): array
    {
        /** @var SalaryPaymentData */
        return $this->validated();
    }
}
