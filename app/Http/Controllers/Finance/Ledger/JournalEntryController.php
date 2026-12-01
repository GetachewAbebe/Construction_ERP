<?php

declare(strict_types=1);

namespace App\Http\Controllers\Finance\Ledger;

use App\Http\Controllers\Controller;
use App\Http\Requests\Finance\ReverseJournalEntryRequest;
use App\Http\Requests\Finance\StoreJournalEntryRequest;
use App\Models\JournalEntry;
use App\Models\LedgerAccount;
use App\Models\Project;
use App\Services\Ledger\Ledger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class JournalEntryController extends Controller
{
    public function __construct(private readonly Ledger $ledger) {}

    public function index(Request $request): Response
    {
        $validated = $request->validate([
            'q' => ['nullable', 'string', 'max:100'],
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date'],
            'account_id' => ['nullable', 'integer', 'exists:ledger_accounts,id'],
            'project_id' => ['nullable', 'integer', 'exists:projects,id'],
        ]);

        $entries = JournalEntry::query()
            ->with(['lines.account:id,code,name', 'poster:id,first_name,last_name', 'project:id,name', 'reversedBy:id,entry_no,reversal_of_id'])
            ->when($validated['q'] ?? null, function ($query, string $q) {
                $query->where(fn ($sub) => $sub->where('entry_no', 'ilike', "%{$q}%")->orWhere('description', 'ilike', "%{$q}%"));
            })
            ->when($validated['from'] ?? null, fn ($query, string $d) => $query->whereDate('entry_date', '>=', $d))
            ->when($validated['to'] ?? null, fn ($query, string $d) => $query->whereDate('entry_date', '<=', $d))
            ->when($validated['account_id'] ?? null, fn ($query, $id) => $query->whereHas('lines', fn ($l) => $l->where('ledger_account_id', $id)))
            ->when($validated['project_id'] ?? null, fn ($query, $id) => $query->where('project_id', $id))
            ->orderByDesc('entry_date')
            ->orderByDesc('id')
            ->paginate(25)
            ->withQueryString();

        return Inertia::render('Finance/Ledger/Journal', [
            'entries' => $entries,
            'filters' => $validated,
            'accounts' => LedgerAccount::orderBy('code')->get(['id', 'code', 'name']),
            'projects' => Project::orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Finance/Ledger/JournalCreate', [
            'accounts' => LedgerAccount::where('is_active', true)->orderBy('code')->get(['id', 'code', 'name', 'type']),
            'projects' => Project::orderBy('name')->get(['id', 'name']),
        ]);
    }

    /**
     * Manual journal: opening balances, accruals, corrections.
     */
    public function store(StoreJournalEntryRequest $request): RedirectResponse
    {
        $validated = $request->validated();

        $accounts = LedgerAccount::whereIn('id', array_column($validated['lines'], 'ledger_account_id'))->get()->keyBy('id');
        $projectId = isset($validated['project_id']) ? (int) $validated['project_id'] : null;

        $lines = [];
        foreach ($validated['lines'] as $l) {
            /** @var LedgerAccount $account */
            $account = $accounts->get((int) $l['ledger_account_id']);
            $lines[] = [
                'account' => $account,
                'debit' => (string) ($l['debit'] ?? '0'),
                'credit' => (string) ($l['credit'] ?? '0'),
                'memo' => isset($l['memo']) ? (string) $l['memo'] : null,
                'project_id' => isset($l['project_id']) ? (int) $l['project_id'] : $projectId,
            ];
        }

        $entry = $this->ledger->post(
            $validated['entry_date'],
            $validated['description'],
            $lines,
            event: JournalEntry::EVENT_MANUAL,
            projectId: $projectId,
            postedBy: (int) Auth::id(),
        );

        return redirect()->route('finance.ledger.journal.index')->with('success', "Journal entry {$entry->entry_no} posted.");
    }

    public function reverse(ReverseJournalEntryRequest $request, JournalEntry $entry): RedirectResponse
    {
        $validated = $request->validated();

        $reversal = $this->ledger->reverse(
            $entry,
            $validated['reversal_date'] ?? now(),
            $validated['reason'],
            (int) Auth::id(),
        );

        return back()->with('success', "{$entry->entry_no} reversed by {$reversal->entry_no}.");
    }
}
