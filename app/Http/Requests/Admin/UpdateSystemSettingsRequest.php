<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class UpdateSystemSettingsRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'company_name' => 'required|string|max:255',
            'company_email' => 'required|email|max:255',
            'company_phone' => 'nullable|string|max:50',
            'company_address' => 'nullable|string|max:500',
            'timezone' => 'required|string|max:100',
            'date_format' => 'required|string|max:50',
            'currency' => 'required|string|max:10',
            'items_per_page' => 'required|integer|min:5|max:100',
        ];
    }
}
