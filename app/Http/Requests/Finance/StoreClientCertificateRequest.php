<?php

declare(strict_types=1);

namespace App\Http\Requests\Finance;

use Illuminate\Foundation\Http\FormRequest;

class StoreClientCertificateRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'project_id' => 'required|exists:projects,id',
            'period_start' => 'required|date',
            'period_end' => 'required|date|after_or_equal:period_start',
            'submission_date' => 'required|date',
            'client_name' => 'nullable|string|max:255',
            'consultant_name' => 'nullable|string|max:255',
            'work_description' => 'required|string|max:1000',
            'cumulative_gross_amount' => 'required|numeric|min:0',
            'previous_gross_amount' => 'required|numeric|min:0',
            'materials_on_site' => 'nullable|numeric|min:0',
            'retention_rate' => 'nullable|numeric|min:0|max:100',
            'advance_recoupment_rate' => 'nullable|numeric|min:0|max:100',
            'other_deductions' => 'nullable|numeric|min:0',
            'tax_rate' => 'nullable|numeric|min:0|max:100',
            'notes' => 'nullable|string',
        ];
    }
}
