<?php

declare(strict_types=1);

namespace App\Http\Controllers\Dashboards;

use App\Enums\LeaveStatus;
use App\Http\Controllers\Controller;
use App\Models\Department;
use App\Models\Employee;
use App\Models\EmployeeOnLeave;
use App\Models\LeaveRequest;
use App\Services\AttendanceService;
use Inertia\Inertia;
use Inertia\Response;

class HrDashboardController extends Controller
{
    public function __invoke(AttendanceService $attendance): Response
    {
        $today = now()->toDateString();
        $activeEmployees = Employee::where('status', 'Active')->count();
        $trend = $attendance->lastSevenDays();
        $todayCounts = $trend[array_key_last($trend)];

        return Inertia::render('Dashboards/HrDashboard', [
            'employeeCount' => Employee::count(),
            'activeEmployees' => $activeEmployees,
            'onLeaveTodayCount' => EmployeeOnLeave::where('start_date', '<=', $today)
                ->where('end_date', '>=', $today)
                ->distinct()
                ->count('employee_id'),
            'pendingLeaveApprovals' => LeaveRequest::where('status', LeaveStatus::Pending->value)->count(),
            'latestEmployees' => Employee::with(['department_rel', 'position_rel'])->latest('created_at')->take(6)->get(),
            'pendingLeaves' => LeaveRequest::with(['employee.department_rel', 'employee.user'])
                ->where('status', LeaveStatus::Pending->value)
                ->latest('id')
                ->take(6)
                ->get(),
            'departmentStats' => Department::has('employees')->withCount('employees as total')->orderByDesc('total')->get(['id', 'name']),
            'chartLabels' => array_column($trend, 'day'),
            'onTimeData' => array_column($trend, 'onTime'),
            'lateData' => array_column($trend, 'late'),
            'presentToday' => $todayCounts['onTime'],
            'lateToday' => $todayCounts['late'],
            'attendanceRate' => $activeEmployees > 0 ? min(100, (int) round($todayCounts['total'] / $activeEmployees * 100)) : 0,
            'punctualityRate' => $todayCounts['total'] > 0 ? (int) round($todayCounts['onTime'] / $todayCounts['total'] * 100) : 0,
        ]);
    }
}
