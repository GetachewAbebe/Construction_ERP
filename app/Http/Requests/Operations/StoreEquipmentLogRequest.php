<?php

declare(strict_types=1);

namespace App\Http\Requests\Operations;

use Illuminate\Foundation\Http\FormRequest;

class StoreEquipmentLogRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'log_type' => ['required', 'in:service,repair,fuel,hours_update,breakdown'],
            'hours_at_log' => ['nullable', 'numeric', 'min:0'],
            'fuel_liters' => ['nullable', 'numeric', 'min:0'],
            'cost' => ['required', 'numeric', 'min:0'],
            'description' => ['required', 'string', 'max:1000'],
            'logged_at' => ['required', 'date'],
        ];
    }
}
