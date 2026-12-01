<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Enums\LoanStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\RejectRequest;
use App\Mail\InventoryLoanStatusMail;
use App\Models\InventoryItem;
use App\Models\InventoryLoan;
use App\Models\User;
use App\Notifications\InventoryLoanStatusNotification;
use App\Services\ApprovalNotices;
use App\Services\InventoryService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use Inertia\Inertia;
use Inertia\Response;

class InventoryLoanApprovalController extends Controller
{
    public function __construct(private readonly InventoryService $inventoryService, private readonly ApprovalNotices $notices) {}

    public function index(): Response
    {
        Gate::authorize('approveAny', InventoryLoan::class);

        $this->notices->markAllDecided(ApprovalNotices::LOAN, InventoryLoan::where('status', '!=', LoanStatus::Pending->value));

        $pendingLoans = InventoryLoan::with(['item', 'employee'])
            ->where('status', LoanStatus::Pending->value)
            ->latest()
            ->paginate(15)
            ->withQueryString();

        $historyLoans = InventoryLoan::with(['item', 'employee'])
            ->where('status', '!=', LoanStatus::Pending->value)
            ->latest()
            ->paginate(15)
            ->withQueryString();

        $stats = [
            'pending_count' => InventoryLoan::where('status', LoanStatus::Pending->value)->count(),
            'active_borrowed' => InventoryLoan::where('status', LoanStatus::Approved->value)->whereNull('returned_at')->count(),
            'approved_this_month' => InventoryLoan::where('status', LoanStatus::Approved->value)
                ->whereMonth('approved_at', now()->month)
                ->count(),
        ];

        return Inertia::render('Admin/Requests/LoanApprovals', [
            'pendingLoans' => $pendingLoans,
            'historyLoans' => $historyLoans,
            'stats' => $stats,
        ]);
    }

    public function approve(InventoryLoan $loan): RedirectResponse
    {
        $this->notices->markDecided(ApprovalNotices::LOAN, $loan);

        if ($loan->status !== LoanStatus::Pending->value) {
            return back()->with('status', 'This request has already been processed.');
        }

        return DB::transaction(function () use ($loan) {
            // Lock the loan row and re-check status inside the transaction so two
            // concurrent approvals can't both deduct stock for the same request.
            $loan = InventoryLoan::whereKey($loan->id)->lockForUpdate()->first();

            if (! $loan || $loan->status !== LoanStatus::Pending->value) {
                return back()->with('status', 'This request has already been processed.');
            }

            // Lock the item row so two loans on the same item can't both pass the
            // stock check against a stale quantity.
            $item = InventoryItem::whereKey($loan->inventory_item_id)->lockForUpdate()->first();

            if (! $item) {
                return back()->with('error', 'Linked item not found for this request.');
            }

            Gate::authorize('approve', $loan);

            if ($item->quantity < $loan->quantity) {
                return back()->with('error', 'Not enough stock to approve this request.');
            }

            $employeeName = $loan->employee ? $loan->employee->name : 'N/A';

            $this->inventoryService->logLoanChange(
                $item,
                -$loan->quantity,
                'loan_approved',
                "Approved loan ID: {$loan->id} for employee: {$employeeName}"
            );

            $loan->status = LoanStatus::Approved->value;
            $loan->approved_by = (int) auth()->id();
            $loan->approved_at = now();
            $loan->save();

            DB::afterCommit(fn () => $this->notifyParties($loan));

            return back()->with('status', 'Loan approved and item quantity updated.');
        });
    }

    public function reject(RejectRequest $request, InventoryLoan $loan): RedirectResponse
    {
        $this->notices->markDecided(ApprovalNotices::LOAN, $loan);

        if ($loan->status !== LoanStatus::Pending->value) {
            return back()->with('status', 'This request has already been processed.');
        }

        return DB::transaction(function () use ($loan, $request) {
            // Lock the loan row and re-check so a concurrent approve can't deduct
            // stock for a request that we are rejecting (and vice versa).
            $loan = InventoryLoan::whereKey($loan->id)->lockForUpdate()->first();

            if (! $loan || $loan->status !== LoanStatus::Pending->value) {
                return back()->with('status', 'This request has already been processed.');
            }

            Gate::authorize('reject', $loan);

            $loan->status = LoanStatus::Rejected->value;
            $loan->rejected_by = (int) auth()->id();
            $loan->rejected_at = now();
            $loan->rejection_reason = $request->validated('rejection_reason');
            $loan->save();

            DB::afterCommit(fn () => $this->notifyParties($loan));

            return back()->with('status', 'Loan request rejected.');
        });
    }

    private function notifyParties(InventoryLoan $loan): void
    {
        if ($loan->employee && $loan->employee->user) {
            rescue(function () use ($loan): void {
                $loan->employee->user->notify(new InventoryLoanStatusNotification($loan, 'status_change'));
            });

            rescue(function () use ($loan): void {
                Mail::to($loan->employee->user->email)
                    ->send(new InventoryLoanStatusMail($loan, $loan->employee->user));
            });
        }

        rescue(function () use ($loan): void {
            $inventoryManagers = User::withAnyRole(['InventoryManager']);
            if ($inventoryManagers->isNotEmpty()) {
                Notification::send($inventoryManagers, new InventoryLoanStatusNotification($loan, 'status_update'));
            }
        });

        $this->notices->markDecided(ApprovalNotices::LOAN, $loan);
    }
}
