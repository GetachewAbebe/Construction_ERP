<?php

declare(strict_types=1);

namespace App\Http\Controllers\Inventory;

use App\Http\Controllers\Controller;
use App\Http\Requests\Inventory\StoreWarehouseRequest;
use App\Http\Requests\Inventory\TransferStockRequest;
use App\Http\Requests\Inventory\UpdateWarehouseRequest;
use App\Models\InventoryItem;
use App\Models\Project;
use App\Models\Warehouse;
use App\Services\InventoryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class WarehouseController extends Controller
{
    public function index(): Response
    {
        $warehouses = Warehouse::with('project:id,name')
            ->withCount(['items as stocked_items_count' => fn ($q) => $q->where('quantity', '>', 0)])
            ->orderBy('name')
            ->get()
            ->map(fn (Warehouse $w) => $w->toArray() + [
                'stock_value' => (float) InventoryItem::where('warehouse_id', $w->id)->sum(DB::raw('quantity * unit_cost')),
            ]);

        return Inertia::render('Inventory/Warehouses/Index', [
            'warehouses' => $warehouses,
            'projects' => Project::orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function store(StoreWarehouseRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        Warehouse::create($validated + ['is_active' => true]);

        return back()->with('success', "Warehouse {$validated['name']} created.");
    }

    public function update(UpdateWarehouseRequest $request, Warehouse $warehouse): RedirectResponse
    {
        $validated = $request->validated();

        if (! $validated['is_active'] && InventoryItem::where('warehouse_id', $warehouse->id)->where('quantity', '>', 0)->exists()) {
            return back()->with('error', "{$warehouse->name} still holds stock. Transfer it out before deactivating.");
        }

        $warehouse->update($validated);

        return back()->with('success', "Warehouse {$warehouse->name} updated.");
    }

    /**
     * Items with stock in a warehouse (for the transfer form).
     */
    public function stock(Warehouse $warehouse): JsonResponse
    {
        return response()->json(
            InventoryItem::where('warehouse_id', $warehouse->id)->where('quantity', '>', 0)
                ->orderBy('name')->get(['id', 'item_no', 'name', 'unit_of_measurement', 'quantity', 'unit_cost'])
        );
    }

    /**
     * Move stock between warehouses (no change in value).
     */
    public function transfer(TransferStockRequest $request, InventoryService $stock): RedirectResponse
    {
        $validated = $request->validated();

        $item = InventoryItem::with('warehouse')->findOrFail((int) $validated['inventory_item_id']);
        $to = Warehouse::findOrFail((int) $validated['to_warehouse_id']);
        $stock->transfer($item, $to, (float) $validated['quantity'], $validated['remarks'] ?? null);

        return back()->with('success', "Moved {$validated['quantity']} {$item->unit_of_measurement} of {$item->name} to {$to->name}.");
    }
}
