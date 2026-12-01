<?php

declare(strict_types=1);

namespace App\Http\Requests\Contracts;

use App\Models\ProjectCostCode;
use Illuminate\Foundation\Http\FormRequest;

class StoreSubcontractorRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'project_id' => ['nullable', 'exists:projects,id'],
            'project_cost_code_id' => ProjectCostCode::rule($this->input('project_id')),
            'name' => ['required', 'string', 'max:255'],
            'trade' => ['required', 'string', 'max:100'],
            'contract_number' => ['nullable', 'string', 'max:100', 'unique:subcontractors,contract_number'],
            'contract_sum' => ['required', 'numeric', 'min:0'],
            'contact_person' => ['nullable', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:50'],
            'email' => ['nullable', 'email', 'max:255'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }
}
