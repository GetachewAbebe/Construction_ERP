<?php

declare(strict_types=1);

namespace App\Http\Requests\Finance;

use App\Models\ProjectCostCode;
use Illuminate\Foundation\Http\FormRequest;

class StoreExpenseRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'project_id' => 'required|exists:projects,id',
            'project_cost_code_id' => ProjectCostCode::rule($this->input('project_id')),
            'category' => 'required|string|max:255',
            'amount' => 'required|numeric|min:0.01',
            'description' => 'nullable|string',
            'expense_date' => 'required|date',
            'reference_no' => 'nullable|string|max:255',
            'attachment' => 'nullable|file|mimes:pdf,jpg,jpeg,png,webp|max:10240',
        ];
    }
}
