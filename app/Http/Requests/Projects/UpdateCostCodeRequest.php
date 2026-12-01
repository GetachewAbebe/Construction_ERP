<?php

declare(strict_types=1);

namespace App\Http\Requests\Projects;

use App\Models\ProjectCostCode;
use App\Services\Projects\CostControlService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * @phpstan-import-type CostCodeChanges from CostControlService
 */
class UpdateCostCodeRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'category' => ['required', Rule::in(ProjectCostCode::CATEGORIES)],
            'original_budget' => ['nullable', 'numeric', 'min:0'],
        ];
    }

    /**
     * @return CostCodeChanges
     */
    public function payload(): array
    {
        /** @var CostCodeChanges */
        return $this->validated();
    }
}
