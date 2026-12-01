<?php

declare(strict_types=1);

namespace App\Http\Requests\Payroll;

use Illuminate\Foundation\Http\FormRequest;

class UpdatePayslipRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'absent_days' => ['nullable', 'numeric', 'min:0', 'max:'.(int) config('payroll.days_per_month', 30)],
            'taxable_allowances' => ['nullable', 'numeric', 'min:0'],
            'non_taxable_allowances' => ['nullable', 'numeric', 'min:0'],
            'overtime' => ['nullable', 'numeric', 'min:0'],
            'other_deductions' => ['nullable', 'numeric', 'min:0'],
            'other_deductions_note' => ['nullable', 'string', 'max:255'],
        ];
    }
}
