<?php

declare(strict_types=1);

namespace App\Http\Controllers\Finance;

use App\Http\Controllers\Controller;
use App\Http\Requests\Finance\StoreClientAdvanceRequest;
use App\Http\Requests\Finance\StoreClientRetentionReleaseRequest;
use App\Models\ClientAdvanceReceipt;
use App\Models\ClientRetentionRelease;
use App\Models\Project;
use App\Models\User;
use App\Services\Projects\ContractSettlementService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Client receivables: aging of certified amounts, advances received, retention released.
 */
class ReceivablesController extends Controller
{
    public function __construct(private readonly ContractSettlementService $settlement) {}

    public function index(Request $request): Response
    {
        $asOf = Carbon::parse($request->validate(['as_of' => ['nullable', 'date']])['as_of'] ?? now())->toDateString();

        return Inertia::render('Finance/Receivables/Index', [
            'aging' => $this->settlement->receivablesAging($asOf),
            'asOf' => $asOf,
            'projects' => Project::orderBy('name')->get(['id', 'name']),
            'advances' => ClientAdvanceReceipt::with('project:id,name')->latest('receipt_date')->limit(50)->get(),
            'releases' => ClientRetentionRelease::with('project:id,name')->latest('release_date')->limit(50)->get(),
        ]);
    }

    public function storeAdvance(StoreClientAdvanceRequest $request): RedirectResponse
    {
        $validated = $request->payload();
        /** @var User $user */
        $user = Auth::user();
        $receipt = $this->settlement->receiveClientAdvance(Project::findOrFail($request->integer('project_id')), $validated, $user);

        return back()->with('success', "Advance {$receipt->receipt_no} of ".number_format((float) $receipt->amount, 2).' ETB recorded.');
    }

    public function storeRetentionRelease(StoreClientRetentionReleaseRequest $request): RedirectResponse
    {
        $validated = $request->payload();
        /** @var User $user */
        $user = Auth::user();
        $release = $this->settlement->releaseClientRetention(Project::findOrFail($request->integer('project_id')), $validated, $user);

        return back()->with('success', "Retention release {$release->release_no} of ".number_format((float) $release->amount, 2).' ETB recorded.');
    }
}
