<?php

declare(strict_types=1);

namespace App\Http\Controllers\HR;

use App\Http\Controllers\Controller;
use App\Models\Attendance;
use App\Models\Department;
use App\Models\Employee;
use App\Services\AttendanceService;
use App\Services\CsvExport;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

/** Pay worked out from attendance credits. */
class AttendancePayController extends Controller
{
    public function __construct(private readonly AttendanceService $attendance) {}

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
            $analysis[] = $this->attendance->calculateWeeklySalaryAnalysis($employee, $date);
            // We'll wrap the employee in the result
            $analysis[count($analysis) - 1]['employee'] = $employee;
        }

        return Inertia::render('HR/Attendance/WeeklySalary', [
            'weekStart' => $date->toDateString(),
            'weekEnd' => (clone $date)->addDays(6)->toDateString(),
            'analysis' => $analysis,
        ]);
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
        $departments = Department::orderBy('name')->pluck('name');

        $summary = $this->attendance->buildMonthlySummaryData($year, $month, $departmentFilter);

        return Inertia::render('HR/Attendance/MonthlySummary', [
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

        $year = (int) $request->input('year', now()->year);
        $month = (int) $request->input('month', now()->month);
        $department = $request->input('department');
        $summary = $this->attendance->buildMonthlySummaryData($year, $month, $department);

        return CsvExport::download(
            sprintf('attendance_summary_%s_%d-%02d.csv', Str::slug((string) $department) ?: 'all', $year, $month),
            ['Employee ID', 'Employee Name', 'Department', 'Month', 'Records', 'Present Days', 'Late Days', 'Credits', 'Payable Amount'],
            $summary['perEmployee']->map(fn (array $row): array => [
                $row['employee']->id,
                $row['employee']->name,
                $row['employee']->department,
                sprintf('%d-%02d', $year, $month),
                $row['records'],
                $row['present_days'],
                $row['late_days'],
                $row['total_credits'],
                round($row['payable_amount'], 2),
            ]),
        );
    }
}
