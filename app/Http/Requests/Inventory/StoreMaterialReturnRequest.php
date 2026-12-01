<?php

declare(strict_types=1);

namespace App\Http\Requests\Inventory;

use App\Services\MaterialReturnService;
use Illuminate\Foundation\Http\FormRequest;

/**
 * @phpstan-import-type ReturnData from MaterialReturnService
 */
class StoreMaterialReturnRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'return_date' => ['required', 'date', 'before_or_equal:today'],
            'returned_by_name' => ['required', 'string', 'max:255'],
            'reason' => ['nullable', 'string', 'max:500'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.material_issue_item_id' => ['required', 'integer'],
            'items.*.quantity' => ['required', 'numeric', 'min:0', 'decimal:0,3'],
        ];
    }

    /**
     * @return ReturnData
     */
    public function payload(): array
    {
        /** @var ReturnData */
        return $this->validated();
    }
}
