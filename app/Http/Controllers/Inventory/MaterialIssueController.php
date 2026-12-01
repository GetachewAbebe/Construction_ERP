<?php

declare(strict_types=1);

namespace App\Http\Controllers\Inventory;

use App\Enums\ProjectStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Inventory\StoreMaterialIssueRequest;
use App\Http\Requests\Inventory\StoreMaterialReturnRequest;
use App\Models\InventoryItem;
use App\Models\MaterialIssue;
use App\Models\MaterialIssueItem;
use App\Models\Project;
use App\Models\ProjectCostCode;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\InventoryService;
use App\Services\Ledger\Postings\StockPostings;
use App\Services\MaterialReturnService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Store issue vouchers: materials leave a warehouse and are charged to a project at cost.
 */
class MaterialIssueController extends Controller
{
    public function __construct(private readonly StockPostings $stockPostings) {}

    public function index(Request $request): Response
    {
        $issues = MaterialIssue::with(['warehouse:id,name', 'project:id,name', 'issuer:id,first_name,last_name'])
            ->withCount('items')
            ->when($request->integer('project_id'), fn ($q, $id) => $q->where('project_id', $id))
            ->orderByDesc('issue_date')
            ->orderByDesc('id')
            ->paginate(20)
            ->withQueryString();

        return Inertia::render('Inventory/Issues/Index', [
            'issues' => $issues,
            'projects' => Project::orderBy('name')->get(['id', 'name']),
            'filters' => ['project_id' => $request->integer('project_id') ?: null],
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Inventory/Issues/Create', [
            'warehouses' => Warehouse::where('is_active', true)->orderBy('name')->get(['id', 'name', 'code', 'project_id']),
            'projects' => Project::whereIn('status', ProjectStatus::open())->orderBy('name')->get(['id', 'name']),
            'costCodes' => ProjectCostCode::options(),
            'items' => InventoryItem::where('quantity', '>', 0)
                ->orderBy('name')
                ->get(['id', 'item_no', 'name', 'unit_of_measurement', 'quantity', 'unit_cost', 'warehouse_id']),
        ]);
    }

    public function store(StoreMaterialIssueRequest $request, InventoryService $stock): RedirectResponse
    {
        $validated = $request->validated();

        $issue = DB::transaction(function () use ($validated, $stock) {
            $issue = MaterialIssue::create([
                'issue_no' => MaterialIssue::nextNumber(),
                'warehouse_id' => (int) $validated['warehouse_id'],
                'project_id' => (int) $validated['project_id'],
                'project_cost_code_id' => $validated['project_cost_code_id'] ?? null,
                'issue_date' => $validated['issue_date'],
                'issued_to' => $validated['issued_to'],
                'purpose' => $validated['purpose'] ?? null,
                'issued_by' => Auth::id(),
                'total_value' => 0,
            ]);

            $total = 0;
            foreach ($validated['items'] as $i => $line) {
                $item = InventoryItem::find((int) $line['inventory_item_id']);
                if (! $item || $item->warehouse_id !== $issue->warehouse_id) {
                    throw ValidationException::withMessages(["items.{$i}.inventory_item_id" => 'Item is not stocked in the selected warehouse.']);
                }

                $log = $stock->issue($item, (float) $line['quantity'], 'material_issue', "Issued to {$issue->issued_to} ({$issue->issue_no})", $issue, $issue->project_id);
                $value = abs((float) $log->value);
                $total += (int) round($value * 100);

                MaterialIssueItem::create([
                    'material_issue_id' => $issue->id,
                    'inventory_item_id' => $item->id,
                    'item_name' => $item->name,
                    'unit_of_measurement' => $item->unit_of_measurement,
                    'quantity' => (float) $line['quantity'],
                    'unit_cost' => (float) $log->unit_cost,
                    'value' => $value,
                ]);
            }

            $issue->update(['total_value' => $total / 100]);
            $this->stockPostings->materialIssued($issue);

            return $issue;
        });

        return redirect()->route('inventory.issues.show', $issue)
            ->with('success', "Store issue {$issue->issue_no} recorded; ".number_format((float) $issue->total_value, 2).' ETB charged to the project.');
    }

    public function show(MaterialIssue $issue): Response
    {
        $issue->load(['items', 'warehouse', 'project:id,name', 'issuer:id,first_name,last_name', 'returns.receiver:id,first_name,last_name']);

        return Inertia::render('Inventory/Issues/Show', ['issue' => $issue]);
    }

    /**
     * Unused materials returned from site against this issue voucher.
     */
    public function storeReturn(StoreMaterialReturnRequest $request, MaterialIssue $issue, MaterialReturnService $returns): RedirectResponse
    {
        $validated = $request->payload();

        /** @var User $user */
        $user = Auth::user();
        $return = $returns->record($issue, $validated, $user);

        return back()->with('success', "Return {$return->return_no} received into store; ".number_format((float) $return->total_value, 2).' ETB credited back to the project.');
    }
}
