<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class StoreAssetClassificationRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'name' => 'required|string|max:255|unique:asset_classifications,name',
            'code' => 'nullable|string|max:10|unique:asset_classifications,code',
            'description' => 'nullable|string',
            'icon_identifier' => 'nullable|string|max:50',
            'parent_id' => 'nullable|exists:asset_classifications,id',
        ];
    }
}
