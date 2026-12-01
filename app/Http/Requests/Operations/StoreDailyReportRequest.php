<?php

declare(strict_types=1);

namespace App\Http\Requests\Operations;

use Illuminate\Foundation\Http\FormRequest;

class StoreDailyReportRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'project_id' => ['required', 'exists:projects,id'],
            'report_date' => ['required', 'date'],
            'weather' => ['required', 'string', 'max:100'],
            'manpower_count' => ['required', 'integer', 'min:0'],
            'work_performed' => ['required', 'string'],
            'materials_received' => ['nullable', 'string'],
            'machinery_deployed' => ['nullable', 'string'],
            'safety_incidents' => ['nullable', 'string'],
            'photos' => ['nullable', 'array'],
            'photos.*' => ['nullable', 'image', 'max:10240'],
        ];
    }
}
