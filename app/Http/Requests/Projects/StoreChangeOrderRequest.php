<?php

declare(strict_types=1);

namespace App\Http\Requests\Projects;

use App\Models\ChangeOrder;
use App\Services\Projects\CostControlService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * @phpstan-import-type ChangeOrderData from CostControlService
 */
class StoreChangeOrderRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:5000'],
            'reason' => ['required', Rule::in(ChangeOrder::REASONS)],
            'contract_change' => ['nullable', 'numeric'],
            'lines' => ['nullable', 'array', 'max:50'],
            'lines.*.project_cost_code_id' => ['required', 'integer', 'distinct'],
            'lines.*.budget_change' => ['required', 'numeric'],
        ];
    }

    /**
     * @return ChangeOrderData
     */
    public function payload(): array
    {
        /** @var ChangeOrderData */
        return $this->validated();
    }
}
