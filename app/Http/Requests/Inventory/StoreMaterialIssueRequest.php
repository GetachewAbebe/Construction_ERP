<?php

declare(strict_types=1);

namespace App\Http\Requests\Inventory;

use App\Models\ProjectCostCode;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreMaterialIssueRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'warehouse_id' => ['required', 'integer', Rule::exists('warehouses', 'id')->where('is_active', true)],
            'project_id' => ['required', 'integer', 'exists:projects,id'],
            'project_cost_code_id' => ProjectCostCode::rule($this->input('project_id')),
            'issue_date' => ['required', 'date', 'before_or_equal:today'],
            'issued_to' => ['required', 'string', 'max:255'],
            'purpose' => ['nullable', 'string', 'max:500'],
            'items' => ['required', 'array', 'min:1', 'max:100'],
            'items.*.inventory_item_id' => ['required', 'integer', 'distinct'],
            'items.*.quantity' => ['required', 'numeric', 'gt:0', 'decimal:0,3'],
        ];
    }
}
