<?php

declare(strict_types=1);

namespace App\Http\Controllers\Inventory;

use App\Http\Controllers\Controller;
use App\Http\Requests\Inventory\StoreInventoryItemRequest;
use App\Http\Requests\Inventory\UpdateInventoryItemRequest;
use App\Models\AssetClassification;
use App\Models\InventoryItem;
use App\Models\Vendor;
use App\Models\Warehouse;
use App\Services\InventoryService;
use App\Services\Ledger\Postings\StockPostings;
use App\Services\StockException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;
use Inertia\Response;

class InventoryItemController extends Controller
{
    protected InventoryService $inventoryService;

    public function __construct(InventoryService $inventoryService, private readonly StockPostings $stockPostings)
    {
        $this->inventoryService = $inventoryService;
    }

    public function index(Request $request): Response
    {
        $q = trim((string) $request->input('q', ''));
        $loc = trim((string) $request->input('store_location', ''));
        $from = $request->input('from_date');
        $to = $request->input('to_date');
        $status = $request->input('status');
        $classification_id = $request->input('classification_id');

        $query = InventoryItem::query()
            ->when($q !== '', function ($query) use ($q) {
                $query->where(function ($qq) use ($q) {
                    $lowerQ = mb_strtolower($q);
                    $qq->where(DB::raw('LOWER(item_no)'), 'like', "%{$lowerQ}%")
                        ->orWhere(DB::raw('LOWER(name)'), 'like', "%{$lowerQ}%")
                        ->orWhere(DB::raw('LOWER(description)'), 'like', "%{$lowerQ}%");
                });
            })
            ->when($loc !== '', fn ($query) => $query->where('store_location', $loc))
            ->when($from, fn ($query) => $query->whereDate('in_date', '>=', $from))
            ->when($to, fn ($query) => $query->whereDate('in_date', '<=', $to))
            ->when($classification_id, fn ($query) => $query->where('classification_id', $classification_id))
            ->when($status, function ($query) use ($status) {
                if ($status === 'in_stock') {
                    $query->where('quantity', '>', 5);
                } elseif ($status === 'low_stock') {
                    $query->where('quantity', '<=', 5)->where('quantity', '>', 0);
                } elseif ($status === 'out_of_stock') {
                    $query->where('quantity', '<=', 0);
                }
            }, function ($query) use ($q, $loc) {
                // Default behavior: Hide deleted items unless searching or filtering by location
                if ($q === '' && $loc === '') {
                    $query->where('quantity', '>', 0);
                }
            });

        // Global totals for the analytic cards - Synchronized with Dashboard logic
        $totals = [
            'total_items' => InventoryItem::count(),
            'low_stock_count' => InventoryItem::where('quantity', '>', 0)->where('quantity', '<=', 5)->count(),
        ];

        $items = $query->latest('created_at')
            ->paginate(15)
            ->withQueryString();

        // Unique store locations for the filter
        $storeLocations = InventoryItem::whereNotNull('store_location')
            ->distinct()
            ->orderBy('store_location')
            ->pluck('store_location');

        $classifications = AssetClassification::orderBy('name')->get();

        return Inertia::render('Inventory/Items/Index', compact('items', 'totals', 'q', 'loc', 'from', 'to', 'storeLocations', 'classifications'));
    }

    public function create(): Response
    {
        $classifications = AssetClassification::orderBy('name')->get();
        $vendors = Vendor::active()->orderBy('name')->get();

        $warehouses = Warehouse::where('is_active', true)->orderBy('name')->get(['id', 'code', 'name']);

        return Inertia::render('Inventory/Items/Create', compact('classifications', 'vendors', 'warehouses'));
    }

    public function store(StoreInventoryItemRequest $request): RedirectResponse
    {
        $data = $request->validated();

        if (isset($data['vendor_id']) && ! Schema::hasColumn('inventory_items', 'vendor_id')) {
            unset($data['vendor_id']);
        }

        $warehouse = Warehouse::findOrFail((int) $data['warehouse_id']);
        $quantity = (float) $data['quantity'];
        $unitCost = (float) ($data['unit_cost'] ?? 0);
        unset($data['quantity'], $data['unit_cost']);

        if (InventoryItem::where('item_no', $data['item_no'])->where('warehouse_id', $warehouse->id)->exists()) {
            return back()->withInput()->with('error', "Item {$data['item_no']} already exists in {$warehouse->name}. Receive or transfer stock into it instead.");
        }

        DB::transaction(function () use ($data, $warehouse, $quantity, $unitCost) {
            $item = InventoryItem::create($data + [
                'store_location' => $warehouse->name,
                'quantity' => 0,
                'unit_cost' => 0,
            ]);

            if ($quantity > 0) {
                // Opening stock: valued at the given cost and posted against opening balance equity.
                $log = $this->inventoryService->receive($item, $quantity, $unitCost, 'Initial Entry', 'New inventory item created');
                $this->stockPostings->inventoryRevalued($log, 'opening_balance_equity', "Opening stock: {$item->name} ({$warehouse->name})");
            }
        });

        return redirect()->route('inventory.items.index')
            ->with('success', 'Inventory item added successfully.');
    }

    public function edit(InventoryItem $item): Response
    {
        $classifications = AssetClassification::orderBy('name')->get();
        $vendors = Vendor::active()->orderBy('name')->get();

        $warehouses = Warehouse::orderBy('name')->get(['id', 'code', 'name']);

        return Inertia::render('Inventory/Items/Edit', compact('item', 'classifications', 'vendors', 'warehouses'));
    }

    public function update(UpdateInventoryItemRequest $request, InventoryItem $item): RedirectResponse
    {
        $data = $request->validated();
        $newQuantity = (float) $data['quantity'];
        $openingCost = isset($data['opening_unit_cost']) ? (float) $data['opening_unit_cost'] : null;
        unset($data['quantity'], $data['opening_unit_cost']);

        if ((int) $data['warehouse_id'] !== (int) $item->warehouse_id && $item->ownedQuantity() > 0) {
            return back()->withInput()->with('error', 'This item holds stock. Use a stock transfer to move it to another warehouse.');
        }

        DB::transaction(function () use ($item, $data, $newQuantity, $openingCost) {
            $warehouse = Warehouse::findOrFail((int) $data['warehouse_id']);
            $item->update($data + ['store_location' => $warehouse->name]);

            if ($openingCost !== null) {
                $this->inventoryService->setOpeningCost($item, $openingCost);
            }

            // Count corrections are valued and posted to inventory adjustments.
            if (abs((float) $item->fresh()?->quantity - $newQuantity) > 0.0005) {
                $this->inventoryService->adjustQuantity($item, $newQuantity, 'Manual Adjustment', 'Updated via item edit form');
            }
        });

        return redirect()->route('inventory.items.index')
            ->with('success', 'Inventory record updated.');
    }

    public function destroy(InventoryItem $item): RedirectResponse
    {
        if ($item->ownedQuantity() > 0) {
            throw new StockException("{$item->name} still holds stock. Issue, transfer or adjust it to zero before deleting it.");
        }

        $item->delete();

        return redirect()
            ->route('inventory.items.index')
            ->with('success', 'Item deleted.');
    }
}
