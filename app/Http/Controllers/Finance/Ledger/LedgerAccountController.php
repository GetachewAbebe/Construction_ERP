<?php

declare(strict_types=1);

namespace App\Http\Controllers\Finance\Ledger;

use App\Http\Controllers\Controller;
use App\Http\Requests\Finance\StoreLedgerAccountRequest;
use App\Http\Requests\Finance\UpdateLedgerAccountRequest;
use App\Models\LedgerAccount;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class LedgerAccountController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Finance/Ledger/Accounts', [
            'accounts' => LedgerAccount::orderBy('code')->withCount('lines')->get(),
            'types' => LedgerAccount::TYPES,
        ]);
    }

    public function store(StoreLedgerAccountRequest $request): RedirectResponse
    {
        $validated = $request->validated();

        LedgerAccount::create($validated + ['is_system' => false, 'is_active' => true]);

        return back()->with('success', "Account {$validated['code']} {$validated['name']} created.");
    }

    public function update(UpdateLedgerAccountRequest $request, LedgerAccount $account): RedirectResponse
    {
        $validated = $request->validated();

        if ($account->is_system && ! $validated['is_active']) {
            return back()->with('error', "Account {$account->code} is used by automatic postings and cannot be deactivated.");
        }

        // Code and type are fixed once created: changing them would rewrite history.
        $account->update($validated);

        return back()->with('success', "Account {$account->code} updated.");
    }
}
