<?php

declare(strict_types=1);

namespace App\Http\Requests\Contracts;

use Illuminate\Foundation\Http\FormRequest;

class StoreSubcontractorCertificateRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'period_start' => ['required', 'date'],
            'period_end' => ['required', 'date', 'after_or_equal:period_start'],
            'work_description' => ['required', 'string', 'max:2000'],
            'gross_amount' => ['required', 'numeric', 'min:1'],
            'retention_percent' => ['nullable', 'numeric', 'min:0', 'max:100'],
        ];
    }
}
