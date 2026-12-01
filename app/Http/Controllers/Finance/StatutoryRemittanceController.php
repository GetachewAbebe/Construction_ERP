<?php

declare(strict_types=1);

namespace App\Http\Controllers\Finance;

use App\Http\Controllers\Controller;
use App\Http\Requests\Finance\StoreStatutoryRemittanceRequest;
use App\Models\StatutoryRemittance;
use App\Models\User;
use App\Services\Tax\RemittanceService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class StatutoryRemittanceController extends Controller
{
    public function __construct(private readonly RemittanceService $remittances) {}

    public function index(): Response
    {
        return Inertia::render('Finance/Tax/Index', [
            'outstanding' => $this->remittances->outstanding(),
            'history' => StatutoryRemittance::with('payer:id,first_name,last_name')->latest('payment_date')->latest('id')->limit(100)->get()
                ->map(fn (StatutoryRemittance $r) => $r->toArray() + ['label' => $r->label()]),
            'lastPeriod' => now()->subMonthNoOverflow()->format('Y-m'),
        ]);
    }

    public function store(StoreStatutoryRemittanceRequest $request): RedirectResponse
    {
        $validated = $request->payload();

        /** @var User $user */
        $user = Auth::user();
        $r = $this->remittances->remit($validated, $user);

        return back()->with('success', "{$r->label()} for {$r->period_label} recorded ({$r->remittance_no}): ".number_format((float) $r->amount_paid, 2).' ETB paid.');
    }
}
