<?php

declare(strict_types=1);

namespace App\Http\Requests\Projects;

use App\Models\Project;
use App\Models\ProjectCostCode;
use App\Services\Projects\CostControlService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * @phpstan-import-type CostCodeData from CostControlService
 */
class StoreCostCodeRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        /** @var Project $project */
        $project = $this->route('project');

        return [
            'code' => ['required', 'string', 'max:30', Rule::unique('project_cost_codes', 'code')->where('project_id', $project->id)],
            'name' => ['required', 'string', 'max:255'],
            'category' => ['required', Rule::in(ProjectCostCode::CATEGORIES)],
            'original_budget' => ['nullable', 'numeric', 'min:0'],
        ];
    }

    /**
     * @return CostCodeData
     */
    public function payload(): array
    {
        /** @var CostCodeData */
        return $this->validated();
    }
}
