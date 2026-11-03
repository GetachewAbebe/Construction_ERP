<?php

declare(strict_types=1);

namespace App\Http\Controllers\HR;

use App\Http\Controllers\Controller;
use App\Models\Attendance;
use App\Models\Employee;
use App\Services\AttendanceService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Response as InertiaResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AttendanceController extends Controller
{
    protected AttendanceService $attendanceService;

    public function __construct(AttendanceService $attendanceService)
    {
        $this->attendanceService = $attendanceService;
    }

    /**
     * Daily attendance listing with filters & stats.
     */
    public function index(Request $request): InertiaResponse
    {
        $employees = Employee::orderBy('first_name')->orderBy('last_name')->get();

        $query = Attendance::with('employee');

        // Filters
        if ($request->filled('date_from')) {
            $query->whereDate('date', '>=', $request->input('date_from'));
        }

        if ($request->filled('date_to')) {
            $query->whereDate('date', '<=', $request->input('date_to'));
        }

        if ($request->filled('employee_filter')) {
            $query->where('employee_id', $request->input('employee_filter'));
        }

        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }

        $attendances = $query
            ->orderByDesc('date')
            ->orderByDesc('clock_in')
            ->paginate(20);

        // Today stats via Service
        $today = Carbon::today();
        $todayStats = $this->attendanceService->getDailyStats($today);

        // 7-Day Trend Data for Embedded Analytics Chart
        $startDate = Carbon::today()->subDays(6);
        $recentAttendances = Attendance::whereBetween('date', [$startDate->toDateString(), $today->toDateString()])->get();

        $chartLabels = [];
        $onTimeData = [];
        $lateData = [];
        $attendanceDailyTotals = [];

        for ($i = 6; $i >= 0; $i--) {
            $dateObj = Carbon::today()->subDays($i);
            $dateStr = $dateObj->toDateString();
            $dayRecords = $recentAttendances->filter(function ($a) use ($dateStr) {
                $aDate = $a->date instanceof Carbon ? $a->date->toDateString() : substr((string) $a->date, 0, 10);
                return $aDate === $dateStr;
            });

            $onTime = $dayRecords->filter(fn ($a) => $a->morning_status === 'present' || $a->status === 'present')->count();
            $late = $dayRecords->filter(fn ($a) => $a->morning_status === 'late' || $a->status === 'late')->count();

            $chartLabels[] = $dateObj->format('D');
            $onTimeData[] = $onTime;
            $lateData[] = $late;
            $attendanceDailyTotals[] = [
                'day' => $dateObj->format('D'),
                'date' => $dateObj->format('M j'),
                'onTime' => $onTime,
                'late' => $late,
                'total' => $onTime + $late,
            ];
        }

        // Department distribution
        $departmentStats = DB::table('departments')
            ->join('employees', 'departments.id', '=', 'employees.department_id')
            ->whereNull('employees.deleted_at')
            ->select('departments.name as category', DB::raw('count(employees.id) as total'))
            ->groupBy('departments.name')
            ->orderByDesc('total')
            ->get()
            ->map(fn ($d) => [
                'category' => (string) $d->category,
                'total' => (int) $d->total,
            ]);

        $unassignedCount = Employee::whereNull('department_id')->count();
        if ($unassignedCount > 0) {
            $departmentStats->push([
                'category' => 'General Operations',
                'total' => $unassignedCount,
            ]);
        }

        // Current user's open attendance for quick check-out
        $myOpenAttendance = null;
        $user = Auth::user();
        if ($user !== null && isset($user->employee_id) && $user->employee_id) {
            $myOpenAttendance = Attendance::where('employee_id', $user->employee_id)
                ->whereDate('date', $today)
                ->whereNull('clock_out')
                ->first();
        }

        return \Inertia\Inertia::render('HR/Attendance/Index', [
            'attendances' => $attendances,
            'employees' => $employees,
            'todayStats' => $todayStats,
            'myOpenAttendance' => $myOpenAttendance,
            'chartLabels' => $chartLabels,
            'onTimeData' => $onTimeData,
            'lateData' => $lateData,
            'attendanceDailyTotals' => $attendanceDailyTotals,
            'departmentStats' => $departmentStats,
            'filters' => $request->only(['date_from', 'date_to', 'employee_filter', 'status']),
        ]);
    }

    /**
     * Display the daily batch attendance sheet for HR.
     */
    public function dailySheet(Request $request): InertiaResponse
    {
        $this->authorize('manage-attendance');

        $date = $request->filled('date') ? Carbon::parse($request->date) : Carbon::today();
        $employees = Employee::orderBy('first_name')->get();

        $attendances = Attendance::whereDate('date', $date)->get()->keyBy('employee_id');

        return \Inertia\Inertia::render('HR/Attendance/DailySheet', [
            'date' => $date->toDateString(),
            'employees' => $employees,
            'attendances' => $attendances,
            'isToday' => $date->isToday(),
        ]);
    }

    /**
     * Store bulk session-based attendance.
     */
    public function storeDailySheet(Request $request): RedirectResponse
    {
        $this->authorize('manage-attendance');

        $request->validate([
            'date' => 'required|date',
            'attendance' => 'required|array',
            'attendance.*.morning' => 'required|in:present,absent,leave,late',
            'attendance.*.afternoon' => 'required|in:present,absent,leave',
        ]);

        $date = Carbon::parse($request->date);

        DB::transaction(function () use ($request, $date) {
            foreach ($request->attendance as $employeeId => $data) {
                // Ignore if not present (both sessions absent)
                if ($data['morning'] === 'absent' && $data['afternoon'] === 'absent') {
                    continue;
                }

                $this->attendanceService->markSessionAttendance(
                    (int) $employeeId,
                    $date,
                    $data['morning'],
                    $data['afternoon'],
                    $data['note'] ?? null
                );
            }
        });

        return redirect()->route('hr.attendance.index')
            ->with('success', "Daily Attendance sheet for {$date->format('Y-m-d')} has been validated and saved.");
    }

    /**
     * Display the weekly batch attendance sheet (Monday to Saturday).
     */
    public function weeklySheet(Request $request): InertiaResponse
    {
        $this->authorize('manage-attendance');

        // Determine current week (Monday to Saturday)
        $date = $request->filled('date') ? Carbon::parse($request->date) : Carbon::today();
        $monday = (clone $date)->startOfWeek(Carbon::MONDAY);
        $saturday = (clone $monday)->addDays(5);

        $employees = Employee::orderBy('first_name')->get();

        // Fetch all attendance for these employees within the week range
        $attendances = Attendance::whereBetween('date', [$monday->toDateString(), $saturday->toDateString()])
            ->get()
            ->groupBy(['employee_id', function ($item) {
                return $item->date->toDateString();
            }]);

        return \Inertia\Inertia::render('HR/Attendance/WeeklySheet', [
            'monday' => $monday->toDateString(),
            'saturday' => $saturday->toDateString(),
            'employees' => $employees,
            'attendances' => $attendances,
            'date' => $date->toDateString(),
        ]);
    }

    /**
     * Store bulk weekly attendance.
     */
    public function storeWeeklySheet(Request $request): RedirectResponse
    {
        $this->authorize('manage-attendance');

        $request->validate([
            'week_start' => 'required|date',
            'attendance' => 'required|array',
        ]);

        $weekStart = Carbon::parse($request->week_start);

        DB::transaction(function () use ($request) {
            foreach ($request->attendance as $employeeId => $dates) {
                foreach ($dates as $dateString => $data) {
                    $morning = $data['morning'] ?? 'absent';
                    $afternoon = $data['evening'] ?? 'absent'; // Mapping 'evening' from UI to 'afternoon' in DB

                    // Ignore if both sessions are absent
                    if ($morning === 'absent' && $afternoon === 'absent') {
                        continue;
                    }

                    $this->attendanceService->markSessionAttendance(
                        (int) $employeeId,
                        Carbon::parse($dateString),
                        $morning,
                        $afternoon,
                        null
                    );
                }
            }
        });

        return redirect()->route('hr.attendance.index')
            ->with('success', 'Weekly Batch Attendance has been validated and synchronized.');
    }

    /**
     * AJAX Toggle for button-based attendance.
     */
    public function toggleSession(Request $request): JsonResponse
    {
        $this->authorize('manage-attendance');

        $request->validate([
            'employee_id' => 'required|exists:employees,id',
            'date' => 'required|date',
            'session' => 'required|in:morning,afternoon',
            'action' => 'required|in:check-in,check-out,leave,reset',
        ]);

        $employeeId = $request->employee_id;
        $date = Carbon::parse($request->date);

        // --- NEW: Strict Date Lock ---
        if (! $date->isToday()) {
            return response()->json([
                'success' => false,
                'message' => 'Attendance can only be managed for the current day ('.Carbon::today()->format('M d, Y').').',
            ], 422);
        }

        $session = $request->session;
        $action = $request->action;

        // Fetch current status
        $att = Attendance::where('employee_id', $employeeId)->where('date', $date->toDateString())->first();
        $currentStatus = $session === 'morning' ? ($att ? $att->morning_status : 'absent') : ($att ? $att->afternoon_status : 'absent');

        $newStatus = Attendance::SESSION_ABSENT;

        if ($action === 'check-in') {
            // Toggle morning
            if (in_array($currentStatus, [Attendance::SESSION_PRESENT, Attendance::SESSION_LATE])) {
                $newStatus = Attendance::SESSION_ABSENT;
            } else {
                if ($date->isToday()) {
                    $foundEmployee = Employee::find($employeeId);
                    if ($foundEmployee instanceof Employee) {
                        $tempAtt = $this->attendanceService->autoCheckIn($foundEmployee, $date);
                        $newStatus = $tempAtt->morning_status;
                    } else {
                        $newStatus = Attendance::SESSION_PRESENT;
                    }
                } else {
                    $newStatus = Attendance::SESSION_PRESENT;
                }
            }
        } elseif ($action === 'check-out') {
            // Toggle afternoon
            if ($currentStatus === Attendance::SESSION_PRESENT) {
                $newStatus = Attendance::SESSION_ABSENT;
            } else {
                if ($date->isToday()) {
                    if (! $att) {
                        $foundEmployee = Employee::find($employeeId);
                        if ($foundEmployee instanceof Employee) {
                            $att = $this->attendanceService->autoCheckIn($foundEmployee, $date);
                        }
                    }
                    if ($att instanceof Attendance) {
                        $tempAtt = $this->attendanceService->autoCheckOut($att, $date);
                        $newStatus = $tempAtt->afternoon_status;
                    } else {
                        $newStatus = Attendance::SESSION_PRESENT;
                    }
                } else {
                    $newStatus = Attendance::SESSION_PRESENT;
                }
            }
        }

        $attendance = $this->attendanceService->toggleSessionStatus(
            (int) $employeeId,
            $date->toDateString(),
            $session,
            $newStatus
        );

        return response()->json([
            'success' => true,
            'status' => $session === 'morning' ? $attendance->morning_status : $attendance->afternoon_status,
            'time' => ($session === 'morning' ? ($attendance->clock_in ? $attendance->clock_in->format('H:i') : null) : ($attendance->clock_out ? $attendance->clock_out->format('H:i') : null)),
            'total_credit' => $attendance->total_credit,
        ]);
    }

    /**
     * Weekly Salary Analysis report based on attendance credits.
     */
    public function weeklySalary(Request $request): InertiaResponse
    {
        $this->authorize('view-payroll');

        // Default to current week (starting Monday)
        $date = $request->filled('week_start') ? Carbon::parse($request->week_start) : Carbon::now()->startOfWeek();

        $employees = Employee::orderBy('first_name')->get();
        $analysis = [];

        foreach ($employees as $employee) {
            $analysis[] = $this->attendanceService->calculateWeeklySalaryAnalysis($employee, $date);
            // We'll wrap the employee in the result
            $analysis[count($analysis) - 1]['employee'] = $employee;
        }

        return \Inertia\Inertia::render('HR/Attendance/WeeklySalary', [
            'weekStart' => $date->toDateString(),
            'weekEnd' => (clone $date)->addDays(6)->toDateString(),
            'analysis' => $analysis,
        ]);
    }

    /**
     * Check-in logic with simple role-based behavior.
     */
    public function checkIn(\App\Http\Requests\HR\CheckInRequest $request): RedirectResponse
    {
        $data = $request->validated();
        $user = Auth::user();
        $today = Carbon::today();

        // Determine target employee
        $employeeId = null;
        if ($user !== null && $user->can('manage-attendance') && ! empty($data['employee_id'])) {
            $employeeId = $data['employee_id'];
        } elseif ($user !== null && isset($user->employee_id)) {
            $employeeId = $user->employee_id;
        }

        if (! $employeeId) {
            return back()->with('error', 'Authentication mismatch: No linked employee profile detected.');
        }

        try {
            $employee = Employee::findOrFail($employeeId);

            // Record attendance via automated rule-based service
            $attendance = $this->attendanceService->autoCheckIn($employee);

            return back()->with('success', "Access granted: {$employee->name} checked in successfully at ".$attendance->clock_in?->format('H:i').' ('.strtoupper((string) $attendance->morning_status).')');

        } catch (\Exception $e) {
            \Log::error('Attendance check-in failed: '.$e->getMessage());

            return back()->with('error', 'System failure during access recording.');
        }
    }

    /**
     * Check-out logic with basic authorization.
     */
    public function checkOut(Request $request, int $id): RedirectResponse
    {
        $attendance = Attendance::with('employee')->findOrFail($id);
        $user = Auth::user();

        // If user is not HR/admin, they can only check out themselves
        if ($user !== null && ! $user->can('manage-attendance')) {
            if (isset($user->employee_id) && $user->employee_id !== $attendance->employee_id) {
                abort(403, 'You are not allowed to check out this employee.');
            }
        }

        if ($attendance->clock_out) {
            return back()->with('error', 'Employee already checked out.');
        }

        $this->attendanceService->autoCheckOut($attendance);

        return back()->with('success', 'Checked out successfully at '.$attendance->clock_out?->format('H:i').' ('.strtoupper((string) $attendance->afternoon_status).')');
    }

    /**
     * Monthly summary page (per employee & department).
     */
    public function monthlySummary(Request $request): InertiaResponse
    {
        $this->authorize('view-payroll');

        $now = Carbon::now();

        $year = (int) $request->input('year', $now->year);
        $month = (int) $request->input('month', $now->month);
        $departmentFilter = $request->input('department');

        // Departments list for filter
        $departments = \App\Models\Department::orderBy('name')->pluck('name');

        $summary = $this->attendanceService->buildMonthlySummaryData($year, $month, $departmentFilter);

        return \Inertia\Inertia::render('HR/Attendance/MonthlySummary', [
            'perEmployee' => $summary['perEmployee']->values(),
            'totalEmployeesInScope' => $summary['totalEmployeesInScope'],
            'totalCreditsInScope' => $summary['totalCreditsInScope'],
            'year' => $year,
            'month' => $month,
            'departmentFilter' => $departmentFilter,
            'departments' => $departments,
            'startOfMonth' => $summary['startOfMonth']->toDateString(),
            'endOfMonth' => $summary['endOfMonth']->toDateString(),
        ]);
    }

    /**
     * CSV export for monthly summary (same filters as page).
     */
    public function exportMonthlySummaryCsv(Request $request): StreamedResponse
    {
        $this->authorize('view-payroll');

        $now = Carbon::now();

        $year = (int) $request->input('year', $now->year);
        $month = (int) $request->input('month', $now->month);
        $departmentFilter = $request->input('department');

        $summary = $this->attendanceService->buildMonthlySummaryData($year, $month, $departmentFilter);

        $perEmployee = $summary['perEmployee'];
        $startOfMonth = $summary['startOfMonth'];

        $filename = sprintf(
            'attendance_summary_%s_%d-%02d.csv',
            $departmentFilter ?: 'all',
            $year,
            $month
        );

        $headers = [
            'Content-Type' => 'text/csv',
            'Content-Disposition' => 'attachment; filename="'.$filename.'"',
            'Cache-Control' => 'no-store, no-cache',
        ];

        return response()->streamDownload(function () use ($perEmployee, $startOfMonth) {
            $handle = fopen('php://output', 'w');
            if ($handle === false) {
                return;
            }

            // Header row
            fputcsv($handle, [
                'Employee ID',
                'Employee Name',
                'Department',
                'Month',
                'Present Days',
                'Late Days',
                'Records',
                'Total Hours',
                'Avg Hours/Day',
            ]);

            foreach ($perEmployee as $summaryRow) {
                $employee = $summaryRow['employee'];

                fputcsv($handle, [
                    $employee->id,
                    $employee->first_name.' '.$employee->last_name,
                    $employee->department,
                    $startOfMonth->format('Y-m'),
                    $summaryRow['present_days'],
                    $summaryRow['late_days'],
                    $summaryRow['records'],
                    $summaryRow['total_hours'],
                    $summaryRow['avg_hours'],
                ]);
            }

            fclose($handle);
        }, $filename, $headers);
    }

    /**
     * Export filtered attendance records as a CSV spreadsheet.
     */
    public function exportCsv(Request $request): StreamedResponse
    {
        $query = Attendance::with('employee');

        if ($request->filled('date_from')) {
            $query->whereDate('date', '>=', $request->input('date_from'));
        }

        if ($request->filled('date_to')) {
            $query->whereDate('date', '<=', $request->input('date_to'));
        }

        if ($request->filled('employee_filter')) {
            $query->where('employee_id', $request->input('employee_filter'));
        }

        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }

        $filename = 'attendance_records_'.date('Y-m-d_His').'.csv';

        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => "attachment; filename=\"{$filename}\"",
            'Pragma' => 'no-cache',
            'Cache-Control' => 'must-revalidate, post-check=0, pre-check=0',
            'Expires' => '0',
        ];

        $callback = function () use ($query) {
            $handle = fopen('php://output', 'w');
            if ($handle === false) {
                return;
            }
            fputs($handle, "\xEF\xBB\xBF");

            fputcsv($handle, [
                'ID',
                'Date',
                'Employee Name',
                'Employee Code',
                'Status',
                'Clock In',
                'Clock Out',
                'Work Hours',
                'Overtime (Hours)',
            ]);

            $query->orderByDesc('date')->orderByDesc('clock_in')->chunk(200, function ($records) use ($handle) {
                foreach ($records as $rec) {
                    $name = $rec->employee ? ($rec->employee->first_name.' '.$rec->employee->last_name) : 'N/A';
                    $code = $rec->employee?->employee_id ?? 'N/A';

                    fputcsv($handle, [
                        $rec->id,
                        $rec->date ? (string) $rec->date : '',
                        $name,
                        $code,
                        ucfirst((string) $rec->status),
                        $rec->clock_in ?? '',
                        $rec->clock_out ?? '',
                        $rec->work_hours ?? '0.00',
                        $rec->overtime_hours ?? '0.00',
                    ]);
                }
            });

            fclose($handle);
        };

        return response()->stream($callback, 200, $headers);
    }
}
