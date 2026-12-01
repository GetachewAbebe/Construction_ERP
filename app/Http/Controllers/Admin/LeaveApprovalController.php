<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Enums\LeaveStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\RejectRequest;
use App\Mail\LeaveRequestStatusMail;
use App\Models\EmployeeOnLeave;
use App\Models\LeaveRequest;
use App\Models\User;
use App\Notifications\LeaveRequestStatusNotification;
use App\Services\ApprovalNotices;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use Inertia\Inertia;
use Inertia\Response;

class LeaveApprovalController extends Controller
{
    public function __construct(private readonly ApprovalNotices $notices) {}

    public function index(): Response
    {
        Gate::authorize('approveAny', LeaveRequest::class);

        $this->notices->markAllDecided(ApprovalNotices::LEAVE, LeaveRequest::where('status', '!=', LeaveStatus::Pending->value));

        $pending = LeaveRequest::with('employee')
            ->where('status', LeaveStatus::Pending->value)
            ->orderByDesc('id')
            ->paginate(15)
            ->withQueryString();

        $approved = EmployeeOnLeave::with(['employee', 'approver'])
            ->orderByDesc('approved_at')
            ->paginate(15)
            ->withQueryString();

        $stats = [
            'pending_count' => LeaveRequest::where('status', LeaveStatus::Pending->value)->count(),
            'approved_this_month' => EmployeeOnLeave::whereMonth('approved_at', now()->month)->count(),
            'active_on_leave_today' => EmployeeOnLeave::whereDate('start_date', '<=', today())
                ->whereDate('end_date', '>=', today())
                ->count(),
        ];

        return Inertia::render('Admin/Requests/LeaveApprovals', [
            'pending' => $pending,
            'approved' => $approved,
            'stats' => $stats,
        ]);
    }

    public function approve(LeaveRequest $leave): RedirectResponse
    {
        $this->notices->markDecided(ApprovalNotices::LEAVE, $leave);

        if ($leave->status !== LeaveStatus::Pending->value) {
            return back()->with('error', 'This request is already processed.');
        }

        Gate::authorize('approve', $leave);

        DB::transaction(function () use ($leave) {
            $leave->update([
                'status' => LeaveStatus::Approved->value,
                'approved_by' => auth()->id(),
                'approved_at' => now(),
            ]);

            EmployeeOnLeave::create([
                'employee_id' => $leave->employee_id,
                'start_date' => $leave->start_date,
                'end_date' => $leave->end_date,
                'reason' => $leave->reason,
                'approved_by' => auth()->id(),
                'approved_at' => now(),
            ]);
        });

        $this->notifyParties($leave);

        return back()->with('success', 'Leave approved and recorded.');
    }

    public function reject(RejectRequest $request, LeaveRequest $leave): RedirectResponse
    {
        $this->notices->markDecided(ApprovalNotices::LEAVE, $leave);

        if ($leave->status !== LeaveStatus::Pending->value) {
            return back()->with('error', 'This request is already processed.');
        }

        Gate::authorize('reject', $leave);

        $leave->update([
            'status' => LeaveStatus::Rejected->value,
            'rejection_reason' => $request->validated('rejection_reason'),
            'approved_by' => auth()->id(),
            'approved_at' => now(),
        ]);

        $this->notifyParties($leave);

        return back()->with('success', 'Leave rejected.');
    }

    private function notifyParties(LeaveRequest $leave): void
    {
        if ($leave->employee && $leave->employee->user) {
            rescue(function () use ($leave): void {
                $leave->employee->user->notify(new LeaveRequestStatusNotification($leave, 'status_change'));
            });

            rescue(function () use ($leave): void {
                Mail::to($leave->employee->user->email)
                    ->send(new LeaveRequestStatusMail($leave, $leave->employee->user));
            });
        }

        rescue(function () use ($leave): void {
            $hrManagers = User::withAnyRole(['HumanResourceManager']);
            if ($hrManagers->isNotEmpty()) {
                Notification::send($hrManagers, new LeaveRequestStatusNotification($leave, 'status_update'));
            }
        });

        $this->notices->markDecided(ApprovalNotices::LEAVE, $leave);
    }
}
