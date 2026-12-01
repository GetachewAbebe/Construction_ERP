<?php

declare(strict_types=1);

namespace App\Http\Requests\Inventory;

use App\Models\ProjectCostCode;
use Illuminate\Foundation\Http\FormRequest;

class StorePurchaseOrderRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'purchase_requisition_id' => 'nullable|exists:purchase_requisitions,id',
            'project_id' => 'nullable|exists:projects,id',
            'vendor_id' => 'required|exists:vendors,id',
            'order_date' => 'required|date',
            'delivery_due_date' => 'nullable|date|after_or_equal:order_date',
            'delivery_site' => 'nullable|string|max:255',
            'payment_terms' => 'nullable|string|max:255',
            'tax_rate' => 'nullable|numeric|min:0|max:100',
            'notes' => 'nullable|string',
            'project_cost_code_id' => ProjectCostCode::rule($this->input('project_id')),
            'items' => 'required|array|min:1',
            'items.*.inventory_item_id' => 'nullable|exists:inventory_items,id',
            'items.*.item_name' => 'required|string|max:255',
            'items.*.unit_of_measurement' => 'required|string|max:50',
            'items.*.quantity' => 'required|numeric|min:0.01',
            'items.*.unit_price' => 'required|numeric|min:0',
        ];
    }
}
