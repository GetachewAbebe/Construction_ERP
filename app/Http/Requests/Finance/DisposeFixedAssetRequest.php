<?php

declare(strict_types=1);

namespace App\Http\Requests\Finance;

use App\Models\FixedAsset;
use App\Services\Assets\FixedAssetService;
use Illuminate\Foundation\Http\FormRequest;

/**
 * @phpstan-import-type DisposalData from FixedAssetService
 */
class DisposeFixedAssetRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        /** @var FixedAsset $asset */
        $asset = $this->route('asset');

        return [
            'disposed_at' => ['required', 'date', 'before_or_equal:today', 'after_or_equal:'.$asset->acquisition_date->toDateString()],
            'proceeds' => ['nullable', 'numeric', 'min:0'],
            'payment_method' => ['nullable', 'in:Bank Transfer,Cash'],
        ];
    }

    /**
     * @return DisposalData
     */
    public function payload(): array
    {
        /** @var DisposalData */
        return $this->validated();
    }
}
