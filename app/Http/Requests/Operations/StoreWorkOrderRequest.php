<?php

declare(strict_types=1);

namespace App\Http\Requests\Operations;

use App\Services\Maintenance\WorkOrderService;
use Illuminate\Foundation\Http\FormRequest;

/**
 * @phpstan-import-type WorkOrderData from WorkOrderService
 */
class StoreWorkOrderRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'equipment_id' => ['required', 'exists:equipment,id'],
            'project_id' => ['nullable', 'exists:projects,id'],
            'order_type' => ['required', 'string', 'in:preventive,breakdown,inspection,tire_tracks'],
            'priority' => ['required', 'string', 'in:routine,urgent,critical_downtime'],
            'title' => ['required', 'string', 'max:255'],
            'operating_hours' => ['required', 'numeric', 'min:0'],
            'fault_description' => ['nullable', 'string'],
            'assigned_mechanic_id' => ['nullable', 'exists:users,id'],
            'start_date' => ['nullable', 'date'],
            'labor_cost' => ['nullable', 'numeric', 'min:0'],
            'external_cost' => ['nullable', 'numeric', 'min:0'],
            'notes' => ['nullable', 'string'],
            'parts' => ['nullable', 'array'],
            'parts.*.inventory_item_id' => ['nullable', 'exists:inventory_items,id'],
            'parts.*.part_name' => ['required_with:parts', 'string', 'max:255'],
            'parts.*.part_number' => ['nullable', 'string', 'max:100'],
            'parts.*.quantity' => ['required_with:parts', 'numeric', 'min:0.01'],
            'parts.*.unit_of_measurement' => ['nullable', 'string', 'max:50'],
            'parts.*.unit_price' => ['nullable', 'numeric', 'min:0'],
        ];
    }

    /**
     * @return WorkOrderData
     */
    public function payload(): array
    {
        /** @var WorkOrderData */
        return $this->validated();
    }
}
