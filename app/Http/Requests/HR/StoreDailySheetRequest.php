<?php

declare(strict_types=1);

namespace App\Http\Requests\HR;

use Illuminate\Foundation\Http\FormRequest;

class StoreDailySheetRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('manage-attendance') ?? false;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'date' => 'required|date',
            'attendance' => 'required|array',
            'attendance.*.morning' => 'required|in:present,absent,leave,late',
            'attendance.*.afternoon' => 'required|in:present,absent,leave',
        ];
    }
}
