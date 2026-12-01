<?php

declare(strict_types=1);

namespace App\Http\Controllers\Finance;

use App\Enums\FixedAssetStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Finance\DisposeFixedAssetRequest;
use App\Http\Requests\Finance\RunDepreciationRequest;
use App\Http\Requests\Finance\StoreFixedAssetRequest;
use App\Models\DepreciationRun;
use App\Models\Equipment;
use App\Models\FixedAsset;
use App\Models\InventoryItem;
use App\Models\Project;
use App\Models\User;
use App\Services\Assets\FixedAssetService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class FixedAssetController extends Controller
{
    public function __construct(private readonly FixedAssetService $assets) {}

    public function index(Request $request): Response
    {
        $period = $request->input('period', $this->assets->nextPeriod() ?? now()->format('Y-m'));
        $preview = preg_match('/^\d{4}-\d{2}$/', (string) $period) ? $this->assets->preview((string) $period) : [];

        $all = FixedAsset::with(['project:id,name', 'equipment:id,name,plate_number'])->orderBy('asset_no')->get();

        return Inertia::render('Finance/Assets/Index', [
            'assets' => $all,
            'categories' => FixedAsset::CATEGORIES,
            'totals' => [
                'cost' => (float) $all->where('status', '!=', FixedAssetStatus::Disposed)->sum('cost'),
                'accumulated' => (float) $all->where('status', '!=', FixedAssetStatus::Disposed)->sum('accumulated_depreciation'),
            ],
            'depreciation' => [
                'period' => $period,
                'next_period' => $this->assets->nextPeriod(),
                'preview_total' => round(array_sum(array_column($preview, 'amount')), 2),
                'preview_count' => count($preview),
                'runs' => DepreciationRun::with('poster:id,first_name,last_name')->orderByDesc('period')->limit(12)->get(),
            ],
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Finance/Assets/Create', [
            'categories' => FixedAsset::CATEGORIES,
            'projects' => Project::orderBy('name')->get(['id', 'name']),
            'equipment' => Equipment::orderBy('name')->get(['id', 'name', 'plate_number']),
            'stockItems' => InventoryItem::where('quantity', '>=', 1)->orderBy('name')->get(['id', 'item_no', 'name', 'unit_cost', 'store_location']),
        ]);
    }

    public function store(StoreFixedAssetRequest $request): RedirectResponse
    {
        $validated = $request->payload();

        /** @var User $user */
        $user = Auth::user();
        $asset = $this->assets->register($validated, $user);

        return redirect()->route('finance.assets.show', $asset)->with('success', "Asset {$asset->asset_no} registered and capitalised at ".number_format((float) $asset->cost, 2).' ETB.');
    }

    public function show(FixedAsset $asset): Response
    {
        $asset->load(['project:id,name', 'equipment:id,name,plate_number', 'depreciationLines.run:id,period']);

        return Inertia::render('Finance/Assets/Show', ['asset' => $asset, 'categories' => FixedAsset::CATEGORIES]);
    }

    public function depreciate(RunDepreciationRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        /** @var User $user */
        $user = Auth::user();
        $run = $this->assets->run($validated['period'], $user);

        return redirect()->route('finance.assets.index')->with('success', "Depreciation for {$run->period} posted: ".number_format((float) $run->total_amount, 2)." ETB across {$run->asset_count} assets.");
    }

    public function dispose(DisposeFixedAssetRequest $request, FixedAsset $asset): RedirectResponse
    {
        $validated = $request->payload();
        /** @var User $user */
        $user = Auth::user();
        $this->assets->dispose($asset, $validated, $user);

        return back()->with('success', "{$asset->asset_no} disposed.");
    }
}
