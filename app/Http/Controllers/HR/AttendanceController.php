<?php

declare(strict_types=1);

namespace App\Http\Controllers\HR;

use App\Http\Controllers\Controller;
use App\Http\Requests\HR\CheckInRequest;
use App\Models\Attendance;
use App\Models\Department;
use App\Models\Employee;
use App\Services\AttendanceService;
use App\Services\CsvExport;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

/** The attendance register, and employees checking in and out. */
class AttendanceController extends Controller
{
    public function __construct(private readonly AttendanceService $attendance) {}

    /**
     * Daily attendance listing with filters & stats.
     */
    public function index(Request $request): InertiaResponse
    {
        $employees = Employee::orderBy('first_name')->orderBy('last_name')->get();

        $attendances = $this->filtered($request)
            ->orderByDesc('date')
            ->orderByDesc('clock_in')
            ->paginate(20);

        // Today stats via Service
        $today = Carbon::today();
        $todayStats = $this->attendance->getDailyStats($today);

        $trend = $this->attendance->lastSevenDays();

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

        return Inertia::render('HR/Attendance/Index', [
            'attendances' => $attendances,
            'employees' => $employees,
            'todayStats' => $todayStats,
            'myOpenAttendance' => $myOpenAttendance,
            'chartLabels' => array_column($trend, 'day'),
            'onTimeData' => array_column($trend, 'onTime'),
            'lateData' => array_column($trend, 'late'),
            'departmentStats' => $departmentStats,
            'filters' => $request->only(['date_from', 'date_to', 'employee_filter', 'status']),
        ]);
    }

    /**
     * Check-in logic with simple role-based behavior.
     */
    public function checkIn(CheckInRequest $request): RedirectResponse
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

        $employee = Employee::findOrFail((int) $employeeId);

        // Record attendance via automated rule-based service
        $attendance = $this->attendance->autoCheckIn($employee);

        return back()->with('success', "Access granted: {$employee->name} checked in successfully at ".$attendance->clock_in?->format('H:i').' ('.strtoupper((string) $attendance->morning_status).')');
    }

    /**
     * Check-out logic with basic authorization.
     */
    public function checkOut(Request $request, int $id): RedirectResponse
    {
        $attendance = Attendance::with('employee')->findOrFail($id);
        $user = Auth::user();

        // If user is not HR/admin, they can only check out themselves
        if (! $user?->can('manage-attendance') && $user?->employee_id !== $attendance->employee_id) {
            abort(403, 'You are not allowed to check out this employee.');
        }

        if ($attendance->clock_out) {
            return back()->with('error', 'Employee already checked out.');
        }

        $attendance = $this->attendance->autoCheckOut($attendance);

        return back()->with('success', 'Checked out successfully at '.($attendance->clock_out?->format('H:i') ?? '').' ('.strtoupper((string) $attendance->afternoon_status).')');
    }

    /**
     * Export filtered attendance records as a CSV spreadsheet.
     */
    public function exportCsv(Request $request): StreamedResponse
    {
        $records = $this->filtered($request)->orderByDesc('date')->orderByDesc('clock_in')->lazy(200);

        return CsvExport::download(
            'attendance_records_'.date('Y-m-d_His').'.csv',
            ['ID', 'Date', 'Employee Name', 'Employee Code', 'Morning', 'Afternoon', 'Clock In', 'Clock Out', 'Credit'],
            $records->map(fn (Attendance $record): array => [
                $record->id,
                $record->date->toDateString(),
                $record->employee->name ?? 'N/A',
                $record->employee_id,
                ucfirst((string) $record->morning_status),
                ucfirst((string) $record->afternoon_status),
                $record->clock_in?->format('H:i') ?? '',
                $record->clock_out?->format('H:i') ?? '',
                (float) $record->total_credit,
            ]),
        );
    }

    /**
     * @return Builder<Attendance>
     */
    private function filtered(Request $request): Builder
    {
        return Attendance::with('employee')
            ->when($request->input('date_from'), fn (Builder $query, string $from) => $query->whereDate('date', '>=', $from))
            ->when($request->input('date_to'), fn (Builder $query, string $to) => $query->whereDate('date', '<=', $to))
            ->when($request->input('employee_filter'), fn (Builder $query, string $employee) => $query->where('employee_id', $employee))
            ->when($request->input('status'), fn (Builder $query, string $status) => $query->where('status', $status));
    }
}
