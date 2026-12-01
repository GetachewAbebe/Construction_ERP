<?php

declare(strict_types=1);

namespace App\Http\Requests\Inventory;

use App\Models\PurchaseRequisition;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;

class ApprovePurchaseRequisitionRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'items' => 'nullable|array',
            'items.*.id' => 'required|exists:purchase_requisition_items,id',
            'items.*.quantity_approved' => 'required|numeric|min:0',
        ];
    }

    /**
     * @return array<int, callable(Validator): void>
     */
    public function after(): array
    {
        return [function (Validator $validator): void {
            /** @var PurchaseRequisition $requisition */
            $requisition = $this->route('requisition');
            $requested = $requisition->items()->pluck('quantity_requested', 'id');

            foreach ((array) $this->input('items', []) as $i => $item) {
                $limit = $requested[$item['id'] ?? 0] ?? null;
                if ($limit !== null && round((float) ($item['quantity_approved'] ?? 0) - (float) $limit, 3) > 0) {
                    $validator->errors()->add("items.{$i}.quantity_approved", 'The approved quantity cannot exceed the quantity requested.');
                }
            }
        }];
    }
}
