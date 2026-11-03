<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Enums\ExpenseStatus;
use App\Http\Controllers\Controller;
use App\Mail\ExpenseRequestStatusMail;
use App\Models\Expense;
use App\Models\User;
use App\Notifications\ExpenseStatusNotification;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use Inertia\Inertia;
use Inertia\Response;

class ExpenseApprovalController extends Controller
{
    public function index(): Response
    {
        // Auto-clear any dangling unread expense request notifications for requests already processed
        try {
            $decidedExpenseIds = Expense::where('status', '!=', ExpenseStatus::Pending->value)->pluck('id');
            if ($decidedExpenseIds->isNotEmpty()) {
                \Illuminate\Notifications\DatabaseNotification::whereNull('read_at')
                    ->where(function ($q) {
                        $q->where('data', 'like', '%"type":"expense_request"%')
                          ->orWhere('data', 'like', '%"type": "expense_request"%');
                    })
                    ->where(function ($q) use ($decidedExpenseIds) {
                        foreach ($decidedExpenseIds as $id) {
                            $q->orWhere('data', 'like', '%"expense_id":'.$id.'%')
                              ->orWhere('data', 'like', '%"expense_id":"'.$id.'"%');
                        }
                    })
                    ->update(['read_at' => now()]);
            }
            $user = Auth::user();
            if ($user instanceof User) {
                $user->unsetRelation('unreadNotifications');
            }
        } catch (\Exception $e) {
            Log::warning('Failed to auto-clear processed expense notifications: '.$e->getMessage());
        }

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
        $this->markExpenseNotificationAsRead($expense);

        $processedExpense = \Illuminate\Support\Facades\DB::transaction(function () use ($expense) {
            /** @var Expense|null $locked */
            $locked = Expense::where('id', $expense->id)->lockForUpdate()->first();

            if (! $locked || $locked->status !== ExpenseStatus::Pending->value) {
                return null;
            }

            $locked->update([
                'status' => ExpenseStatus::Approved->value,
                'approved_by' => Auth::id(),
            ]);

            return $locked;
        });

        if (! $processedExpense) {
            return back()->with('status', 'This expenditure has already been processed.');
        }

        event(new \App\Events\ExpenseApproved($processedExpense));
        $this->markExpenseNotificationAsRead($expense);
        \Illuminate\Support\Facades\Cache::forget('admin_dashboard_aggregates');

        return back()->with('status', 'Requisition authorized successfully.')->with('success', 'Requisition authorized successfully.');
    }

    public function reject(Request $request, Expense $expense): RedirectResponse
    {
        $this->markExpenseNotificationAsRead($expense);

        $request->validate([
            'rejection_reason' => 'required|string|max:500',
        ]);

        $processedExpense = \Illuminate\Support\Facades\DB::transaction(function () use ($expense, $request) {
            /** @var Expense|null $locked */
            $locked = Expense::where('id', $expense->id)->lockForUpdate()->first();

            if (! $locked || $locked->status !== ExpenseStatus::Pending->value) {
                return null;
            }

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

        event(new \App\Events\ExpenseRejected($processedExpense));
        $this->markExpenseNotificationAsRead($expense);
        \Illuminate\Support\Facades\Cache::forget('admin_dashboard_aggregates');

        return back()->with('status', 'Requisition declined.')->with('success', 'Requisition declined.');
    }

    private function markExpenseNotificationAsRead(Expense $expense): void
    {
        try {
            \Illuminate\Notifications\DatabaseNotification::whereNull('read_at')
                ->where(function ($q) {
                    $q->where('data', 'like', '%"type":"expense_request"%')
                      ->orWhere('data', 'like', '%"type": "expense_request"%');
                })
                ->where(function ($q) use ($expense) {
                    $q->where('data', 'like', '%"expense_id":'.$expense->id.'%')
                      ->orWhere('data', 'like', '%"expense_id":"'.$expense->id.'"%')
                      ->orWhere('data', 'like', '%"expense_id": "'.$expense->id.'"%');
                })
                ->update(['read_at' => now()]);

            $user = Auth::user();
            if ($user instanceof User) {
                $user->unsetRelation('unreadNotifications');
            }
        } catch (\Exception $e) {
            Log::warning('Failed to mark expense notifications as read: '.$e->getMessage());
        }
    }
}
