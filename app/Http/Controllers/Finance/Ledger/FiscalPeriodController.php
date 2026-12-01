<?php

declare(strict_types=1);

namespace App\Http\Controllers\Finance\Ledger;

use App\Enums\FiscalPeriodStatus;
use App\Http\Controllers\Controller;
use App\Models\FiscalPeriod;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class FiscalPeriodController extends Controller
{
    public function index(): Response
    {
        // Make sure the current month is listed even before anything is posted in it.
        FiscalPeriod::forDate(now());

        $periods = FiscalPeriod::with('closer:id,first_name,last_name')
            ->withCount('entries')
            ->withSum('entries', 'total_amount')
            ->orderByDesc('start_date')
            ->get();

        return Inertia::render('Finance/Ledger/Periods', [
            'periods' => $periods,
            'canReopen' => Gate::allows('reopen', FiscalPeriod::class),
        ]);
    }

    public function close(FiscalPeriod $period): RedirectResponse
    {
        DB::transaction(function () use ($period) {
            // Same lock the Ledger takes when posting, so a close cannot race a posting.
            $locked = FiscalPeriod::whereKey($period->id)->lockForUpdate()->firstOrFail();
            $locked->update([
                'status' => FiscalPeriodStatus::Closed,
                'closed_by' => Auth::id(),
                'closed_at' => now(),
            ]);
        });

        return back()->with('success', "Period {$period->name} closed. No further postings are allowed in it.");
    }

    public function reopen(FiscalPeriod $period): RedirectResponse
    {
        Gate::authorize('reopen', $period);

        $period->update(['status' => FiscalPeriodStatus::Open, 'closed_by' => null, 'closed_at' => null]);

        return back()->with('success', "Period {$period->name} reopened.");
    }
}
