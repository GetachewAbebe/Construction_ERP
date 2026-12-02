<?php

declare(strict_types=1);

namespace App\Services\Dashboards;

use App\Enums\PurchaseOrderStatus;
use App\Enums\PurchaseRequisitionStatus;
use App\Models\Equipment;
use App\Models\InventoryItem;
use App\Models\PurchaseOrder;
use App\Models\PurchaseRequisition;
use App\Services\Ledger\LedgerReports;
use Illuminate\Support\Facades\DB;

/** Figures for the inventory dashboard: stock, the procurement pipeline and the fleet. */
class InventoryOverview
{
    public function __construct(private readonly LedgerReports $reports) {}

    /**
     * @return array<string, float|int>
     */
    public function stock(): array
    {
        return [
            'value' => $this->reports->accountBalance('inventory'),
            'items' => InventoryItem::count(),
            'toReorder' => InventoryItem::lowStock()->count(),
            'outOfStock' => InventoryItem::outOfStock()->count(),
            'uncosted' => InventoryItem::where('quantity', '>', 0)->where('unit_cost', '<=', 0)->count(),
        ];
    }

    /**
     * Items at or below their reorder point, emptiest first relative to that point.
     *
     * @return list<array<string, mixed>>
     */
    public function reorderList(int $limit = 8): array
    {
        return array_values(InventoryItem::with('warehouse:id,name')
            ->whereRaw('quantity <= COALESCE(reorder_level, ?)', [InventoryItem::defaultReorderLevel()])
            ->orderByRaw('quantity / NULLIF(COALESCE(reorder_level, ?), 0) NULLS FIRST', [InventoryItem::defaultReorderLevel()])
            ->orderBy('name')
            ->take($limit)
            ->get()
            ->map(fn (InventoryItem $item): array => [
                'id' => $item->id,
                'itemNo' => $item->item_no,
                'name' => $item->name,
                'warehouse' => $item->warehouse?->name,
                'quantity' => (float) $item->quantity,
                'reorderPoint' => $item->reorderPoint(),
                'unit' => $item->unit_of_measurement,
            ])
            ->all());
    }

    /**
     * Requisitions and orders on their way from request to delivery.
     *
     * @return array<string, float|int>
     */
    public function procurement(): array
    {
        $receivable = array_map(fn (PurchaseOrderStatus $status): string => $status->value, PurchaseOrderStatus::receivable());
        $open = DB::table('purchase_order_items as i')
            ->join('purchase_orders as po', 'po.id', '=', 'i.purchase_order_id')
            ->whereNull('po.deleted_at')
            ->whereIn('po.status', $receivable)
            ->selectRaw('COUNT(DISTINCT po.id) AS orders, COALESCE(SUM(GREATEST(i.quantity - i.quantity_received, 0) * i.unit_price), 0) AS value')
            ->first();

        return [
            'requisitionsPending' => PurchaseRequisition::where('status', PurchaseRequisitionStatus::Pending)->count(),
            'requisitionsToOrder' => PurchaseRequisition::where('status', PurchaseRequisitionStatus::Approved)->count(),
            'ordersPendingApproval' => PurchaseOrder::where('status', PurchaseOrderStatus::PendingApproval)->count(),
            'ordersAwaitingDelivery' => (int) ($open->orders ?? 0),
            'openOrderValue' => (float) ($open->value ?? 0),
            'deliveriesOverdue' => PurchaseOrder::whereIn('status', $receivable)->whereDate('delivery_due_date', '<', now()->toDateString())->count(),
        ];
    }

    /**
     * Orders still to be delivered, the most urgent first.
     *
     * @return list<array<string, mixed>>
     */
    public function expectedDeliveries(int $limit = 6): array
    {
        $today = now()->startOfDay();

        return array_values(PurchaseOrder::with(['vendor:id,name', 'project:id,name'])
            ->whereIn('status', PurchaseOrderStatus::receivable())
            ->orderByRaw('delivery_due_date IS NULL, delivery_due_date')
            ->take($limit)
            ->get()
            ->map(fn (PurchaseOrder $order): array => [
                'id' => $order->id,
                'number' => $order->po_no,
                'vendor' => $order->vendor?->name,
                'project' => $order->project?->name,
                'due' => $order->delivery_due_date?->toDateString(),
                'overdue' => $order->delivery_due_date !== null && $order->delivery_due_date->lt($today),
                'status' => $order->status->value,
                'statusLabel' => $order->status->label(),
                'total' => (float) $order->total_amount,
            ])
            ->all());
    }

    /**
     * @return array<string, int>
     */
    public function fleet(): array
    {
        $counts = Equipment::groupBy('status')->selectRaw('status, COUNT(*) AS n')->pluck('n', 'status');
        $sum = fn (array $statuses): int => (int) collect($statuses)->sum(fn (string $status) => $counts[$status] ?? 0);

        return [
            'total' => (int) $counts->sum(),
            'operational' => $sum(['operational', 'active']),
            'maintenance' => $sum(['maintenance', 'under_maintenance', 'in_service']),
            'breakdown' => $sum(['breakdown']),
            'standby' => $sum(['standby']),
            'serviceDue' => Equipment::whereNotNull('next_service_hours')->whereRaw('operating_hours >= (next_service_hours - 25)')->count(),
        ];
    }
}
