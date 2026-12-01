<?php

declare(strict_types=1);

namespace App\Http\Requests\Projects;

use Illuminate\Foundation\Http\FormRequest;

class SaveMilestoneRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'title' => 'required|string|max:255',
            'wbs_code' => 'nullable|string|max:50',
            'description' => 'nullable|string',
            'start_date' => 'nullable|date',
            'due_date' => 'nullable|date|after_or_equal:start_date',
            'progress' => 'nullable|integer|min:0|max:100',
            'weight_pct' => 'nullable|numeric|min:0|max:100',
            'allocated_budget' => 'nullable|numeric|min:0',
            'status' => 'nullable|string|in:pending,in_progress,completed,delayed',
            'order' => 'nullable|integer|min:0',
        ];
    }
}
