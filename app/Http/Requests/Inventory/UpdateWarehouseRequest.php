<?php

declare(strict_types=1);

namespace App\Http\Requests\Inventory;

class UpdateWarehouseRequest extends StoreWarehouseRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return parent::rules() + ['is_active' => ['required', 'boolean']];
    }
}
