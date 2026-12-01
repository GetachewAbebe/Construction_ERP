<?php

declare(strict_types=1);

namespace App\Http\Requests\Labor;

use App\Services\Labor\MusterRollService;
use Illuminate\Foundation\Http\FormRequest;

/**
 * @phpstan-import-type MusterRollData from MusterRollService
 */
class StoreMusterRollRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'project_id' => ['required', 'exists:projects,id'],
            'date' => ['required', 'date'],
            'title' => ['nullable', 'string', 'max:255'],
            'supervisor_id' => ['nullable', 'exists:users,id'],
            'notes' => ['nullable', 'string'],
            'status' => ['nullable', 'string', 'in:draft,submitted'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.casual_laborer_id' => ['required', 'exists:casual_laborers,id'],
            'items.*.trade' => ['required', 'string', 'max:100'],
            'items.*.attendance_status' => ['required', 'string', 'in:full_day,half_day,absent,overtime_only'],
            'items.*.days_worked' => ['required', 'numeric', 'min:0', 'max:1'],
            'items.*.daily_rate' => ['required', 'numeric', 'min:0'],
            'items.*.overtime_hours' => ['nullable', 'numeric', 'min:0'],
            'items.*.overtime_rate' => ['nullable', 'numeric', 'min:0'],
            'items.*.deduction_amount' => ['nullable', 'numeric', 'min:0'],
            'items.*.task_assigned' => ['nullable', 'string', 'max:255'],
            'items.*.remarks' => ['nullable', 'string', 'max:255'],
        ];
    }

    /**
     * @return MusterRollData
     */
    public function payload(): array
    {
        /** @var MusterRollData */
        return $this->validated();
    }
}
