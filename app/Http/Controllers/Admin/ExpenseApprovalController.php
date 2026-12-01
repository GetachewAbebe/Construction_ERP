<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Enums\ExpenseStatus;
use App\Events\ExpenseApproved;
use App\Events\ExpenseRejected;
use App\Http\Controllers\Controller;
use App\Http\Requests\RejectRequest;
use App\Models\Expense;
use App\Services\ApprovalNotices;
use App\Services\Ledger\Postings\ExpensePostings;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class ExpenseApprovalController extends Controller
{
    public function __construct(private readonly ExpensePostings $expensePostings, private readonly ApprovalNotices $notices) {}

    public function index(): Response
    {
        Gate::authorize('approveAny', Expense::class);

        $this->notices->markAllDecided(ApprovalNotices::EXPENSE, Expense::where('status', '!=', ExpenseStatus::Pending->value));

        $pendingExpenses = Expense::with(['project', 'user'])
            ->where('status', ExpenseStatus::Pending->value)
            ->latest()
            ->paginate(15)
            ->withQueryString();

        $historyExpenses = Expense::with(['project', 'user'])
            ->where('status', '!=', ExpenseStatus::Pending->value)
            ->latest()
            ->paginate(15)
            ->withQueryString();

        $stats = [
            'pending_count' => Expense::where('status', ExpenseStatus::Pending->value)->count(),
            'pending_amount' => (float) Expense::where('status', ExpenseStatus::Pending->value)->sum('amount'),
            'approved_this_month' => (float) Expense::where('status', ExpenseStatus::Approved->value)
                ->whereMonth('updated_at', now()->month)
                ->sum('amount'),
        ];

        return Inertia::render('Admin/Requests/FinanceApprovals', [
            'pendingExpenses' => $pendingExpenses,
            'historyExpenses' => $historyExpenses,
            'stats' => $stats,
        ]);
    }

    public function approve(Expense $expense): RedirectResponse
    {
        $this->notices->markDecided(ApprovalNotices::EXPENSE, $expense);

        $processedExpense = DB::transaction(function () use ($expense) {
            /** @var Expense|null $locked */
            $locked = Expense::where('id', $expense->id)->lockForUpdate()->first();

            if (! $locked || $locked->status !== ExpenseStatus::Pending->value) {
                return null;
            }

            Gate::authorize('approve', $locked);

            $locked->update([
                'status' => ExpenseStatus::Approved->value,
                'approved_by' => Auth::id(),
            ]);

            $this->expensePostings->expenseApproved($locked);

            return $locked;
        });

        if (! $processedExpense) {
            return back()->with('status', 'This expenditure has already been processed.');
        }

        event(new ExpenseApproved($processedExpense));
        $this->notices->markDecided(ApprovalNotices::EXPENSE, $expense);

        return back()->with('status', 'Requisition authorized successfully.')->with('success', 'Requisition authorized successfully.');
    }

    public function reject(RejectRequest $request, Expense $expense): RedirectResponse
    {
        $this->notices->markDecided(ApprovalNotices::EXPENSE, $expense);

        $processedExpense = DB::transaction(function () use ($expense, $request) {
            /** @var Expense|null $locked */
            $locked = Expense::where('id', $expense->id)->lockForUpdate()->first();

            if (! $locked || $locked->status !== ExpenseStatus::Pending->value) {
                return null;
            }

            Gate::authorize('reject', $locked);

            $locked->update([
                'status' => ExpenseStatus::Rejected->value,
                'rejected_by' => Auth::id(),
                'rejection_reason' => $request->rejection_reason,
            ]);

            return $locked;
        });

        if (! $processedExpense) {
            return back()->with('status', 'This expenditure has already been processed.');
        }

        event(new ExpenseRejected($processedExpense));
        $this->notices->markDecided(ApprovalNotices::EXPENSE, $expense);

        return back()->with('status', 'Requisition declined.')->with('success', 'Requisition declined.');
    }
}
