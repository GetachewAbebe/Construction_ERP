<?php

declare(strict_types=1);

namespace App\Http\Controllers\Inventory;

use App\Http\Controllers\Controller;
use App\Http\Requests\Inventory\StoreInventoryItemRequest;
use App\Http\Requests\Inventory\UpdateInventoryItemRequest;
use App\Models\AssetClassification;
use App\Models\InventoryItem;
use App\Services\InventoryService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Inertia\Response;

class InventoryItemController extends Controller
{
    protected InventoryService $inventoryService;

    public function __construct(InventoryService $inventoryService)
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
        try {
            $vendors = \App\Models\Vendor::active()->orderBy('name')->get();
        } catch (\Throwable $e) {
            $vendors = \App\Models\Vendor::orderBy('name')->get();
        }

        return Inertia::render('Inventory/Items/Create', compact('classifications', 'vendors'));
    }

    public function store(StoreInventoryItemRequest $request): RedirectResponse
    {
        $data = $request->validated();

        if (isset($data['vendor_id']) && ! \Illuminate\Support\Facades\Schema::hasColumn('inventory_items', 'vendor_id')) {
            unset($data['vendor_id']);
        }

        try {
            // Check for existing item with same item_no and store_location
            $exists = InventoryItem::where('item_no', $data['item_no'])
                ->where('store_location', $data['store_location'])
                ->exists();

            if ($exists) {
                return back()->withInput()->with('error', 'An item with this ID already exists in this location.');
            }

            DB::transaction(function () use ($data) {
                $item = InventoryItem::create($data);

                // Log initial stock via Service if needed or manual
                \App\Models\InventoryLog::create([
                    'inventory_item_id' => $item->id,
                    'user_id' => auth()->id(),
                    'change_amount' => $item->quantity,
                    'previous_quantity' => 0,
                    'new_quantity' => $item->quantity,
                    'reason' => 'Initial Entry',
                    'remarks' => 'New inventory item created',
                ]);
            });

            return redirect()->route('inventory.items.index')
                ->with('success', 'Inventory item added successfully.');

        } catch (\Exception $e) {
            Log::error('Inventory creation failed: '.$e->getMessage());

            return back()->withInput()->with('error', 'Failed to save inventory item.');
        }
    }

    public function edit(InventoryItem $item): Response
    {
        $classifications = AssetClassification::orderBy('name')->get();
        try {
            $vendors = \App\Models\Vendor::active()->orderBy('name')->get();
        } catch (\Throwable $e) {
            $vendors = \App\Models\Vendor::orderBy('name')->get();
        }

        return Inertia::render('Inventory/Items/Edit', compact('item', 'classifications', 'vendors'));
    }

    public function update(UpdateInventoryItemRequest $request, InventoryItem $item): RedirectResponse
    {
        $data = $request->validated();

        try {
            $newQuantity = $data['quantity'];
            unset($data['quantity']); // Quantity usually handled via adjustments Service

            DB::transaction(function () use ($item, $data, $newQuantity) {
                $item->update($data);

                // If quantity changed, log it via Service
                if ($item->quantity != $newQuantity) {
                    $this->inventoryService->adjustQuantity($item, $newQuantity, 'Manual Adjustment', 'Updated via item edit form');
                }
            });

            return redirect()->route('inventory.items.index')
                ->with('success', 'Inventory record updated.');

        } catch (\Exception $e) {
            Log::error('Inventory update failed: '.$e->getMessage());

            return back()->withInput()->with('error', 'Failed to update record.');
        }
    }

    public function destroy(InventoryItem $item): RedirectResponse
    {
        try {
            DB::transaction(function () use ($item) {
                $item->delete();
            });

            return redirect()
                ->route('inventory.items.index')
                ->with('success', 'Item deleted.');
        } catch (\Throwable $e) {
            Log::error('InventoryItem delete failed', ['message' => $e->getMessage(), 'id' => $item->id]);

            return back()->with('error', 'Could not delete the item.');
        }
    }
}
