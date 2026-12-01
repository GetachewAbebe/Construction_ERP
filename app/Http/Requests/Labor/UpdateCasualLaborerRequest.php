<?php

declare(strict_types=1);

namespace App\Http\Requests\Labor;

class UpdateCasualLaborerRequest extends StoreCasualLaborerRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return parent::rules() + ['is_active' => ['required', 'boolean']];
    }
}
