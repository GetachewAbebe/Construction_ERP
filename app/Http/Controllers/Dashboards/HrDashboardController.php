<?php

declare(strict_types=1);

namespace App\Http\Controllers\Dashboards;

use App\Enums\LeaveStatus;
use App\Http\Controllers\Controller;
use App\Models\Department;
use App\Models\Employee;
use App\Models\EmployeeOnLeave;
use App\Models\LeaveRequest;
use App\Models\User;
use App\Services\AttendanceService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class HrDashboardController extends Controller
{
    public function __invoke(Request $request, AttendanceService $attendance): Response
    {
        /** @var User $user */
        $user = $request->user();
        $today = now()->toDateString();
        $active = Employee::where('status', 'Active')->count();
        $week = $attendance->lastSevenDays();
        $counts = $week[array_key_last($week)];

        return Inertia::render('Dashboards/HrDashboard', [
            'today' => [
                'active' => $active,
                'onTime' => $counts['onTime'],
                'late' => $counts['late'],
                'present' => $counts['total'],
                'onLeave' => EmployeeOnLeave::where('start_date', '<=', $today)->where('end_date', '>=', $today)->distinct()->count('employee_id'),
                'attendanceRate' => $active > 0 ? min(100, (int) round($counts['total'] / $active * 100)) : 0,
                'punctualityRate' => $counts['total'] > 0 ? (int) round($counts['onTime'] / $counts['total'] * 100) : 0,
            ],
            'week' => array_map(fn (array $day): array => ['month' => $day['day'], 'onTime' => $day['onTime'], 'late' => $day['late']], $week),
            'pendingLeaveCount' => LeaveRequest::where('status', LeaveStatus::Pending->value)->count(),
            'pendingLeaves' => LeaveRequest::with('employee.department_rel:id,name')
                ->where('status', LeaveStatus::Pending->value)
                ->whereHas('employee')
                ->oldest('start_date')
                ->take(6)
                ->get()
                ->map(fn (LeaveRequest $leave): array => [
                    'id' => $leave->id,
                    'name' => $leave->employee?->name,
                    'department' => $leave->employee?->department_rel?->name,
                    'start' => $leave->start_date->toDateString(),
                    'end' => $leave->end_date->toDateString(),
                    'days' => (int) $leave->start_date->diffInDays($leave->end_date) + 1,
                    'reason' => $leave->reason,
                    // The policy decides: never one's own request, and only within the approver's authority.
                    'canApprove' => Gate::forUser($user)->allows('approve', $leave),
                ])
                ->values(),
            'departments' => Department::has('employees')->withCount('employees as total')->orderByDesc('total')->get(['id', 'name'])
                ->map(fn (Department $department): array => ['name' => $department->name, 'count' => (int) $department->getAttribute('total')])
                ->values(),
            'newStaff' => Employee::with(['department_rel:id,name', 'position_rel:id,title'])
                ->latest('hire_date')
                ->take(5)
                ->get()
                ->map(fn (Employee $employee): array => [
                    'id' => $employee->id,
                    'name' => $employee->name,
                    'position' => $employee->position_rel?->title,
                    'department' => $employee->department_rel?->name,
                    'hired' => $employee->hire_date?->toDateString(),
                ])
                ->values(),
        ]);
    }
}
