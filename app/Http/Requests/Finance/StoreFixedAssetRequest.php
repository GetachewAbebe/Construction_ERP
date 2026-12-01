<?php

declare(strict_types=1);

namespace App\Http\Requests\Finance;

use App\Models\FixedAsset;
use App\Services\Assets\FixedAssetService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * @phpstan-import-type AssetData from FixedAssetService
 */
class StoreFixedAssetRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'category' => ['required', Rule::in(array_keys(FixedAsset::CATEGORIES))],
            'serial_number' => ['nullable', 'string', 'max:100'],
            'description' => ['nullable', 'string', 'max:2000'],
            'equipment_id' => ['nullable', 'integer', 'exists:equipment,id'],
            'project_id' => ['nullable', 'integer', 'exists:projects,id'],
            'acquired_via' => ['required', Rule::in(['opening', 'bank', 'cash', 'inventory'])],
            'inventory_item_id' => ['required_if:acquired_via,inventory', 'nullable', 'integer', 'exists:inventory_items,id'],
            'acquisition_date' => ['required', 'date', 'before_or_equal:today'],
            'cost' => ['required_unless:acquired_via,inventory', 'nullable', 'numeric', 'min:0'],
            'residual_value' => ['nullable', 'numeric', 'min:0'],
            'useful_life_months' => ['required', 'integer', 'min:1', 'max:600'],
            'opening_accumulated_depreciation' => ['nullable', 'numeric', 'min:0'],
        ];
    }

    /**
     * @return AssetData
     */
    public function payload(): array
    {
        /** @var AssetData */
        return $this->validated();
    }
}
