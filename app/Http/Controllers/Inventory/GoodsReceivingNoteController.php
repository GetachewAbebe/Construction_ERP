<?php

declare(strict_types=1);

namespace App\Http\Controllers\Inventory;

use App\Enums\PurchaseOrderStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Inventory\StoreGoodsReceivingNoteRequest;
use App\Models\GoodsReceivingNote;
use App\Models\GoodsReceivingNoteItem;
use App\Models\InventoryItem;
use App\Models\Project;
use App\Models\PurchaseOrder;
use App\Models\PurchaseOrderItem;
use App\Models\PurchaseRequisition;
use App\Services\InventoryService;
use App\Services\Ledger\Postings\PayablePostings;
use App\Services\QrCodeService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Illuminate\View\View;
use Inertia\Inertia;
use Inertia\Response;

class GoodsReceivingNoteController extends Controller
{
    public function __construct(private readonly PayablePostings $payablePostings, private readonly InventoryService $stock) {}

    /**
     * Display a listing of goods receiving notes.
     */
    public function index(Request $request): Response
    {
        $q = trim((string) $request->input('q', ''));
        $projectId = $request->input('project_id');
        $vendorId = $request->input('vendor_id');

        $query = GoodsReceivingNote::with(['purchaseOrder', 'project', 'vendor', 'receiver', 'items'])
            ->when($q !== '', function ($query) use ($q) {
                $query->where(function ($sub) use ($q) {
                    $lower = mb_strtolower($q);
                    $sub->where(DB::raw('LOWER(grn_no)'), 'like', "%{$lower}%")
                        ->orWhere(DB::raw('LOWER(delivery_note_no)'), 'like', "%{$lower}%")
                        ->orWhereHas('purchaseOrder', fn ($po) => $po->where(DB::raw('LOWER(po_no)'), 'like', "%{$lower}%"));
                });
            })
            ->when($projectId, fn ($query) => $query->where('project_id', $projectId))
            ->when($vendorId, fn ($query) => $query->where('vendor_id', $vendorId))
            ->orderByDesc('id');

        $notes = $query->paginate(15)->withQueryString();

        $stats = [
            'total' => GoodsReceivingNote::count(),
            'today' => GoodsReceivingNote::whereDate('received_date', now()->toDateString())->count(),
            'this_month' => GoodsReceivingNote::whereMonth('received_date', now()->month)
                ->whereYear('received_date', now()->year)
                ->count(),
        ];

        $projects = Project::select('id', 'name', 'location')->orderBy('name')->get();

        return Inertia::render('Inventory/GoodsReceiving/Index', [
            'notes' => $notes,
            'stats' => $stats,
            'projects' => $projects,
            'filters' => [
                'q' => $q,
                'project_id' => $projectId,
                'vendor_id' => $vendorId,
            ],
        ]);
    }

    /**
     * Show the form for creating a new goods receiving note (receiving against a PO).
     */
    public function create(Request $request): Response
    {
        $poId = $request->input('po_id');
        $selectedPo = null;

        if ($poId) {
            $selectedPo = PurchaseOrder::with(['vendor', 'project', 'items.inventoryItem'])
                ->where('id', $poId)
                ->whereIn('status', ['issued', 'partially_received'])
                ->first();
        }

        // List active POs awaiting full receipt
        $openOrders = PurchaseOrder::with(['vendor:id,name', 'project:id,name'])
            ->whereIn('status', ['issued', 'partially_received'])
            ->orderByDesc('id')
            ->get();

        return Inertia::render('Inventory/GoodsReceiving/Create', [
            'openOrders' => $openOrders,
            'selectedPo' => $selectedPo,
            'suggestedGrnNo' => GoodsReceivingNote::previewGrnNo(),
        ]);
    }

    /**
     * Store a newly created goods receiving note and dynamically increment warehouse inventory.
     */
    public function store(StoreGoodsReceivingNoteRequest $request): RedirectResponse
    {
        $validated = $request->validated();

        $grn = DB::transaction(function () use ($validated) {
            $po = PurchaseOrder::with('items')->lockForUpdate()->findOrFail((int) $validated['purchase_order_id']);
            if (! in_array($po->status, PurchaseOrderStatus::receivable(), true)) {
                throw ValidationException::withMessages([
                    'purchase_order_id' => "PO {$po->po_no} is {$po->status->label()} and cannot receive goods.",
                ]);
            }

            $grn = GoodsReceivingNote::create([
                'grn_no' => GoodsReceivingNote::generateGrnNo(),
                'purchase_order_id' => $po->id,
                'project_id' => $po->project_id,
                'vendor_id' => $po->vendor_id,
                'received_by' => Auth::id(),
                'received_date' => $validated['received_date'],
                'delivery_note_no' => $validated['delivery_note_no'] ?? null,
                'status' => 'received',
                'remarks' => $validated['remarks'] ?? null,
            ]);

            foreach ($validated['items'] as $itemData) {
                $qtyAccepted = (float) $itemData['quantity_accepted'];
                $qtyDelivered = (float) $itemData['quantity_delivered'];
                $qtyRejected = isset($itemData['quantity_rejected']) ? (float) $itemData['quantity_rejected'] : 0.0;

                // Lines must belong to the PO being received.
                $poItem = PurchaseOrderItem::where('purchase_order_id', $po->id)
                    ->whereKey($itemData['purchase_order_item_id'])
                    ->first();
                if (! $poItem) {
                    throw ValidationException::withMessages([
                        'items' => "Line {$itemData['item_name']} does not belong to PO {$po->po_no}.",
                    ]);
                }

                // The PO is the approved commitment: receive no more than it allows.
                $limit = (float) $poItem->quantity * (1 + (float) config('payables.over_receipt_tolerance_percent') / 100);
                if (round((float) $poItem->quantity_received + $qtyAccepted - $limit, 3) > 0) {
                    throw ValidationException::withMessages([
                        'items' => "{$poItem->item_name}: accepting {$qtyAccepted} would exceed the ordered quantity (".(float) $poItem->quantity.' ordered, '.(float) $poItem->quantity_received.' already received).',
                    ]);
                }

                // Create GRN item record
                $grnItem = GoodsReceivingNoteItem::create([
                    'goods_receiving_note_id' => $grn->id,
                    'purchase_order_item_id' => $itemData['purchase_order_item_id'],
                    'inventory_item_id' => $itemData['inventory_item_id'] ?? null,
                    'item_name' => $itemData['item_name'],
                    'unit_of_measurement' => $itemData['unit_of_measurement'],
                    'quantity_delivered' => $qtyDelivered,
                    'quantity_accepted' => $qtyAccepted,
                    'quantity_rejected' => $qtyRejected,
                    'rejection_reason' => $itemData['rejection_reason'] ?? null,
                ]);

                // Update purchase order item quantity_received
                $poItem->increment('quantity_received', $qtyAccepted);

                // If accepted > 0, update or insert into inventory_items & log it
                if ($qtyAccepted > 0) {
                    $invItem = null;
                    if (! empty($itemData['inventory_item_id'])) {
                        $invItem = InventoryItem::whereKey((int) $itemData['inventory_item_id'])->lockForUpdate()->first();
                    }

                    // Not linked by ID: match by name only when exactly one stock row has it; otherwise the warehouse is ambiguous
                    // and the line is recorded without stock (and expensed by the ledger posting).
                    if (! $invItem) {
                        $matches = InventoryItem::where(DB::raw('LOWER(name)'), mb_strtolower(trim($itemData['item_name'])))->limit(2)->get();
                        $invItem = $matches->count() === 1 ? $matches->first() : null;
                    }

                    if ($invItem) {
                        // Record which stock row was credited (it may have been matched by name).
                        if ((int) $grnItem->inventory_item_id !== $invItem->id) {
                            $grnItem->update(['inventory_item_id' => $invItem->id]);
                        }

                        // Valued at the PO price; updates the moving-average cost.
                        $this->stock->receive(
                            $invItem,
                            $qtyAccepted,
                            (float) $poItem->unit_price,
                            'grn_received',
                            "Stock receipt via {$grn->grn_no} (PO: {$po->po_no}, Delivery Note: ".($validated['delivery_note_no'] ?? 'N/A').')',
                            $grn,
                            $po->project_id,
                        );
                    }
                }
            }

            // Check if PO is now fully received or partially received
            $po->refresh();
            $po->load('items');

            $allReceived = true;
            $anyReceived = false;

            foreach ($po->items as $item) {
                if ((float) $item->quantity_received < (float) $item->quantity) {
                    $allReceived = false;
                }
                if ((float) $item->quantity_received > 0) {
                    $anyReceived = true;
                }
            }

            if ($allReceived) {
                $po->update(['status' => 'received']);
                if ($po->purchase_requisition_id) {
                    PurchaseRequisition::where('id', $po->purchase_requisition_id)->update(['status' => 'completed']);
                }
            } elseif ($anyReceived) {
                $po->update(['status' => 'partially_received']);
                if ($po->purchase_requisition_id) {
                    PurchaseRequisition::where('id', $po->purchase_requisition_id)->update(['status' => 'partially_received']);
                }
            }

            $this->payablePostings->goodsReceived($grn);

            return $grn;
        });

        return redirect()->route('inventory.goods-receiving.show', $grn->id)
            ->with('success', "Goods Receiving Note {$grn->grn_no} processed and inventory updated successfully.");
    }

    /**
     * Display the specified goods receiving note.
     */
    public function show(GoodsReceivingNote $goodsReceiving): Response
    {
        $goodsReceiving->load([
            'purchaseOrder.vendor',
            'project',
            'vendor',
            'receiver',
            'items.inventoryItem',
            'items.purchaseOrderItem',
        ]);

        return Inertia::render('Inventory/GoodsReceiving/Show', [
            'note' => $goodsReceiving,
        ]);
    }

    /**
     * Render printable corporate Store Receiving Voucher with QR code.
     */
    public function print(GoodsReceivingNote $goodsReceiving, QrCodeService $qr): View
    {
        $goodsReceiving->load(['purchaseOrder', 'project', 'vendor', 'receiver', 'items']);
        $verificationUrl = QrCodeService::verificationUrl('verify.goods-receiving', $goodsReceiving->id);
        $qrCodeSvg = $qr->svg($verificationUrl, 120, '#0f172a');

        return view('prints.goods-receiving-note', [
            'note' => $goodsReceiving,
            'qrCodeSvg' => $qrCodeSvg,
            'verificationUrl' => $verificationUrl,
        ]);
    }
}
