<?php

declare(strict_types=1);

namespace App\Http\Controllers\Finance\Ledger;

use App\Http\Controllers\Controller;
use App\Models\FiscalPeriod;
use App\Models\Project;
use App\Services\Ledger\LedgerReports;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Inertia\Inertia;
use Inertia\Response;

class LedgerReportController extends Controller
{
    public function __construct(private readonly LedgerReports $reports) {}

    public function trialBalance(Request $request): Response
    {
        $validated = $request->validate([
            'as_of' => ['nullable', 'date'],
            'project_id' => ['nullable', 'integer', 'exists:projects,id'],
        ]);
        $asOf = Carbon::parse($validated['as_of'] ?? now())->toDateString();
        $projectId = isset($validated['project_id']) ? (int) $validated['project_id'] : null;

        return Inertia::render('Finance/Ledger/TrialBalance', [
            'report' => $this->reports->trialBalance($asOf, $projectId),
            'filters' => ['as_of' => $asOf, 'project_id' => $projectId],
            'projects' => Project::orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function profitAndLoss(Request $request): Response
    {
        $validated = $request->validate([
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date', 'after_or_equal:from'],
            'project_id' => ['nullable', 'integer', 'exists:projects,id'],
        ]);
        $from = Carbon::parse($validated['from'] ?? FiscalPeriod::yearStart())->toDateString();
        $to = Carbon::parse($validated['to'] ?? now())->toDateString();
        $projectId = isset($validated['project_id']) ? (int) $validated['project_id'] : null;

        return Inertia::render('Finance/Ledger/ProfitLoss', [
            'report' => $this->reports->profitAndLoss($from, $to, $projectId),
            'filters' => ['from' => $from, 'to' => $to, 'project_id' => $projectId],
            'projects' => Project::orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function balanceSheet(Request $request): Response
    {
        $validated = $request->validate(['as_of' => ['nullable', 'date']]);
        $asOf = Carbon::parse($validated['as_of'] ?? now())->toDateString();

        return Inertia::render('Finance/Ledger/BalanceSheet', [
            'report' => $this->reports->balanceSheet($asOf),
            'filters' => ['as_of' => $asOf],
        ]);
    }
}
