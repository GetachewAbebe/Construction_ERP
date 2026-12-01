<?php

declare(strict_types=1);

namespace App\Http\Controllers\HR;

use App\Enums\LeaveStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\HR\StoreLeaveRequest;
use App\Mail\NewLeaveRequestMail;
use App\Models\Employee;
use App\Models\EmployeeOnLeave;
use App\Models\LeaveRequest;
use App\Models\User;
use App\Notifications\LeaveRequestStatusNotification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;

class LeaveRequestController extends Controller
{
    public function index(Request $request): InertiaResponse
    {
        $view = $request->input('view', 'active');

        if ($view === 'logs') {
            $approved = EmployeeOnLeave::with('employee', 'approver')
                ->latest('approved_at')
                ->paginate(20)
                ->withQueryString();

            return Inertia::render('HR/Leaves/Index', [
                'approved' => $approved,
                'view' => $view,
                'q' => $request->q ?? '',
                'status' => $request->status ?? '',
            ]);
        }

        $query = LeaveRequest::with('employee');

        // Search Scope
        if ($request->filled('q')) {
            $search = $request->q;
            $query->whereHas('employee', function ($q) use ($search) {
                $q->where('first_name', 'like', "%{$search}%")
                    ->orWhere('last_name', 'like', "%{$search}%");
            });
        }

        // Status Filter
        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        $requests = $query->latest()
            ->paginate(20)
            ->withQueryString();
        $requests->getCollection()->each(fn (LeaveRequest $leave) => $leave->setAttribute('can', $this->abilities($leave)));

        $pendingCount = LeaveRequest::where('status', LeaveStatus::Pending->value)->count();
        $approvedCount = LeaveRequest::where('status', LeaveStatus::Approved->value)->count();
        $rejectedCount = LeaveRequest::where('status', LeaveStatus::Rejected->value)->count();

        return Inertia::render('HR/Leaves/Index', [
            'requests' => $requests,
            'pendingCount' => $pendingCount,
            'approvedCount' => $approvedCount,
            'rejectedCount' => $rejectedCount,
            'view' => $view,
            'q' => $request->q ?? '',
            'status' => $request->status ?? '',
        ]);
    }

    public function create(): InertiaResponse
    {
        $employees = Employee::orderBy('last_name')->orderBy('first_name')->get(['id', 'first_name', 'last_name']);

        return Inertia::render('HR/Leaves/Create', compact('employees'));
    }

    public function store(StoreLeaveRequest $request): RedirectResponse
    {
        $data = $request->validated();

        $leaveRequest = LeaveRequest::create($data);

        // Notify Administrators
        $admins = User::withAnyRole(['Administrator']);
        if ($admins->isEmpty()) {
            $admins = User::where('id', 1)->get();
        }

        rescue(function () use ($admins, $leaveRequest): void {
            Notification::send($admins, new LeaveRequestStatusNotification($leaveRequest, 'request'));
            $currentUser = auth()->user();
            if ($currentUser instanceof User) {
                foreach ($admins as $admin) {
                    Mail::to($admin->email)->send(new NewLeaveRequestMail($leaveRequest, $currentUser));
                }
            }
        });

        return redirect()->route('hr.leaves.index')
            ->with('success', 'Leave request successfully filed and queued for administrative review.');
    }

    public function getLeaveDates(Employee $employee): JsonResponse
    {
        $leaves = LeaveRequest::where('employee_id', $employee->id)
            ->whereIn('status', [LeaveStatus::Pending->value, LeaveStatus::Approved->value])
            ->select('start_date', 'end_date', 'status')
            ->get()
            ->map(function ($l) {
                return [
                    'start' => $l->start_date->toDateString(),
                    'end' => $l->end_date->toDateString(),
                    'status' => $l->status,
                ];
            });

        return response()->json($leaves);
    }

    public function show(LeaveRequest $leave): InertiaResponse
    {
        $leave->load('employee');
        $leave->setAttribute('can', $this->abilities($leave));

        return Inertia::render('HR/Leaves/Show', compact('leave'));
    }

    /**
     * @return array{approve: bool, reject: bool}
     */
    private function abilities(LeaveRequest $leave): array
    {
        return [
            'approve' => Gate::allows('approve', $leave),
            'reject' => Gate::allows('reject', $leave),
        ];
    }
}
