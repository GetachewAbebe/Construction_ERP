<?php

declare(strict_types=1);

namespace App\Http\Requests\Operations;

use App\Services\Maintenance\WorkOrderService;
use Illuminate\Foundation\Http\FormRequest;

/**
 * @phpstan-import-type CompletionData from WorkOrderService
 */
class CompleteWorkOrderRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'final_operating_hours' => ['nullable', 'numeric', 'min:0'],
            'downtime_hours' => ['nullable', 'numeric', 'min:0'],
            'work_performed' => ['required', 'string'],
        ];
    }

    /**
     * @return CompletionData
     */
    public function payload(): array
    {
        /** @var CompletionData */
        return $this->validated();
    }
}
