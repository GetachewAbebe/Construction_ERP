<?php

declare(strict_types=1);

namespace App\Http\Requests\Inventory;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;

class StoreInventoryItemRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var User|null $user */
        $user = $this->user();

        // Support both production (with spaces) and local (camelCase) role names
        return $user !== null && $user->hasAnyRole([
            'InventoryManager',
            'Administrator',
        ]);
    }

    protected function prepareForValidation(): void
    {
        if ($this->filled('quantity')) {
            $this->merge([
                'quantity' => preg_replace('/[^\d.\-]/', '', (string) $this->input('quantity')),
            ]);
        }
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'item_no' => ['required', 'string', 'max:255'],
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:1000'],
            'classification_id' => ['nullable', 'exists:asset_classifications,id'],
            'unit_of_measurement' => ['required', 'string', 'max:255'],
            'quantity' => ['required', 'numeric', 'min:0', 'decimal:0,3'],
            // Empty: the company default (config inventory.low_stock_threshold) applies.
            'reorder_level' => ['nullable', 'numeric', 'min:0', 'decimal:0,3'],
            'warehouse_id' => ['required', 'integer', 'exists:warehouses,id'],
            'in_date' => ['required', 'date'],
            // Value of the opening quantity; required when stock is entered.
            'unit_cost' => ['required_unless:quantity,0', 'nullable', 'numeric', 'min:0'],
        ];
    }
}
