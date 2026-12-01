<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use App\Models\AssetClassification;
use Illuminate\Foundation\Http\FormRequest;

class UpdateAssetClassificationRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        /** @var AssetClassification $assetClassification */
        $assetClassification = $this->route('asset_classification');

        return [
            'name' => 'required|string|max:255|unique:asset_classifications,name,'.$assetClassification->id,
            'code' => 'required|string|max:10|unique:asset_classifications,code,'.$assetClassification->id,
            'description' => 'nullable|string',
            'icon_identifier' => 'nullable|string|max:50',
            'parent_id' => 'nullable|exists:asset_classifications,id',
        ];
    }
}
