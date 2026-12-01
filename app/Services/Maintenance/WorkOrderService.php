<?php

declare(strict_types=1);

namespace App\Services\Maintenance;

use App\Enums\ExpenseStatus;
use App\Enums\WorkOrderStatus;
use App\Models\Equipment;
use App\Models\EquipmentLog;
use App\Models\Expense;
use App\Models\InventoryItem;
use App\Models\MaintenanceWorkOrder;
use App\Models\MaintenanceWorkOrderPart;
use App\Models\User;
use App\Services\Approvals\ApprovalException;
use App\Services\InventoryService;
use App\Services\Ledger\Postings\ExpensePostings;
use App\Services\Ledger\Postings\StockPostings;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

/**
 * Equipment repairs and services. Completing a work order issues its parts from stock,
 * returns the machine to service and books the cost to the project.
 *
 * @phpstan-type WorkOrderData array{equipment_id: int|string, project_id?: int|string|null, order_type: string, priority: string, title: string, operating_hours: float|int|string, fault_description?: string|null, assigned_mechanic_id?: int|string|null, start_date?: string|null, labor_cost?: float|int|string|null, external_cost?: float|int|string|null, notes?: string|null, parts?: array<int, array{inventory_item_id?: int|string|null, part_name: string, part_number?: string|null, quantity: float|int|string, unit_of_measurement?: string|null, unit_price?: float|int|string|null}>|null}
 * @phpstan-type CompletionData array{work_performed: string, final_operating_hours?: float|int|string|null, downtime_hours?: float|int|string|null}
 */
class WorkOrderService
{
    /** A preventive service moves the next one this many operating hours ahead. */
    private const SERVICE_INTERVAL_HOURS = 250.0;

    public function __construct(
        private readonly InventoryService $stock,
        private readonly StockPostings $stockPostings, private readonly ExpensePostings $expensePostings,
    ) {}

    /**
     * @param  WorkOrderData  $data
     */
    public function open(array $data, User $author): MaintenanceWorkOrder
    {
        return DB::transaction(function () use ($data, $author) {
            /** @var Equipment $machine */
            $machine = Equipment::findOrFail((int) $data['equipment_id']);

            $order = MaintenanceWorkOrder::create([
                'work_order_no' => MaintenanceWorkOrder::generateWorkOrderNo(),
                'equipment_id' => $machine->id,
                'project_id' => $data['project_id'] ?? $machine->project_id,
                'order_type' => $data['order_type'],
                'priority' => $data['priority'],
                'status' => WorkOrderStatus::InProgress,
                'title' => $data['title'],
                'operating_hours' => $data['operating_hours'],
                'fault_description' => $data['fault_description'] ?? null,
                'assigned_mechanic_id' => $data['assigned_mechanic_id'] ?? null,
                'start_date' => $data['start_date'] ?? now(),
                'labor_cost' => $data['labor_cost'] ?? 0,
                'external_cost' => $data['external_cost'] ?? 0,
                'notes' => $data['notes'] ?? null,
                'created_by' => $author->id,
            ]);

            $machine->update([
                'status' => $data['order_type'] === MaintenanceWorkOrder::TYPE_BREAKDOWN ? 'breakdown' : 'maintenance',
            ]);

            foreach ($data['parts'] ?? [] as $line) {
                $part = new MaintenanceWorkOrderPart([
                    'maintenance_work_order_id' => $order->id,
                    'inventory_item_id' => $line['inventory_item_id'] ?? null,
                    'part_name' => $line['part_name'],
                    'part_number' => $line['part_number'] ?? null,
                    'quantity' => $line['quantity'],
                    'unit_of_measurement' => $line['unit_of_measurement'] ?? 'pcs',
                    'unit_price' => $line['unit_price'] ?? 0,
                ]);
                $part->calculateTotal();
                $part->save();
            }

            $this->refreshCosts($order);

            return $order;
        });
    }

    /**
     * @param  CompletionData  $data
     */
    public function complete(MaintenanceWorkOrder $workOrder, array $data, User $user): MaintenanceWorkOrder
    {
        return DB::transaction(function () use ($workOrder, $data, $user) {
            /** @var MaintenanceWorkOrder $order */
            $order = MaintenanceWorkOrder::whereKey($workOrder->id)->lockForUpdate()->firstOrFail();
            if (! $order->status->isOpen()) {
                throw new ApprovalException("Work order {$order->work_order_no} is {$order->status->label()} and cannot be completed.");
            }

            $partsValue = $this->issueParts($order);
            $this->refreshCosts($order);

            // Checked on the final cost: the parts have just been re-priced at stock cost.
            Gate::forUser($user)->authorize('complete', $order);

            $order->fill([
                'status' => WorkOrderStatus::Completed,
                'completed_date' => now(),
                'completed_by' => $user->id,
                'work_performed' => $data['work_performed'],
                'downtime_hours' => $data['downtime_hours'] ?? $order->downtime_hours,
            ]);
            $this->returnToService($order, isset($data['final_operating_hours']) ? (float) $data['final_operating_hours'] : null, $user);

            $this->bookCost($order, $partsValue, $user);

            return $order;
        });
    }

    /**
     * Issue spare parts and lubricants at moving-average cost, and re-price them to it so the
     * work order, the expense and the stock value agree. Never-costed items keep the typed price.
     *
     * @return float value taken out of stock
     */
    private function issueParts(MaintenanceWorkOrder $order): float
    {
        $value = 0.0;

        foreach ($order->parts()->whereNotNull('inventory_item_id')->orderBy('id')->get() as $part) {
            $item = InventoryItem::whereKey($part->inventory_item_id)->first();
            if (! $item) {
                continue;
            }

            $log = $this->stock->issue(
                $item,
                (float) $part->quantity,
                "Work Order {$order->work_order_no}",
                "Installed on {$order->equipment->name} ({$order->equipment->plate_number})",
                $order,
                $order->project_id,
                (float) $part->unit_price,
            );

            $partValue = abs((float) $log->value);
            $part->update(['unit_price' => round((float) $log->unit_cost, 2), 'total_price' => $partValue]);
            $value += $partValue;
        }

        return round($value, 2);
    }

    private function returnToService(MaintenanceWorkOrder $order, ?float $finalHours, User $user): void
    {
        $machine = $order->equipment;
        $preventive = $order->order_type === MaintenanceWorkOrder::TYPE_PREVENTIVE;

        if ($finalHours !== null && $finalHours > (float) $machine->operating_hours) {
            $machine->operating_hours = $finalHours;
            $order->operating_hours = $finalHours;
        }
        if ($preventive) {
            $machine->next_service_hours = (float) $machine->operating_hours + self::SERVICE_INTERVAL_HOURS;
        }
        $machine->status = 'operational';
        $machine->save();

        EquipmentLog::create([
            'equipment_id' => $machine->id,
            'user_id' => $user->id,
            'log_type' => $preventive ? 'service' : 'repair',
            'hours_at_log' => $machine->operating_hours,
            'cost' => $order->total_cost,
            'description' => "Closed Work Order #{$order->work_order_no}: {$order->title}",
            'logged_at' => now()->toDateString(),
        ]);
    }

    /** Charge the project; without one, still take the parts out of the inventory account. */
    private function bookCost(MaintenanceWorkOrder $order, float $partsValue, User $user): void
    {
        if (! $order->project_id || (float) $order->total_cost <= 0) {
            $order->save();
            $this->stockPostings->workOrderPartsIssued($order, $partsValue);

            return;
        }

        $expense = Expense::findOr($order->expense_id, fn () => new Expense);
        $expense->fill([
            'project_id' => $order->project_id,
            'user_id' => $user->id,
            'amount' => $order->total_cost,
            'category' => 'Equipment',
            'description' => "Machinery Maintenance #{$order->work_order_no}: {$order->equipment->name} ({$order->title})",
            'expense_date' => now()->toDateString(),
            'reference_no' => $order->work_order_no,
            'status' => ExpenseStatus::Approved->value,
            'approved_by' => $user->id,
        ])->save();

        // Linked before posting: the ledger splits the cost between stock parts and services.
        $order->expense_id = $expense->id;
        $order->save();

        $this->expensePostings->expenseApproved($expense);
    }

    private function refreshCosts(MaintenanceWorkOrder $order): void
    {
        $parts = (float) $order->parts()->sum('total_price');

        $order->update([
            'parts_cost' => $parts,
            'total_cost' => round($parts + (float) $order->labor_cost + (float) $order->external_cost, 2),
        ]);
    }
}
