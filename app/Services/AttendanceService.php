<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\Attendance;
use App\Models\AttendanceSetting;
use App\Models\Employee;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class AttendanceService
{
    /**
     * Retrieve an attendance setting value by key, with optional default fallback.
     */
    public function getSetting(string $key): string
    {
        /** @var string|null $value */
        $value = AttendanceSetting::where('key', $key)->value('value');

        return $value ?? (string) config("attendance.defaults.{$key}");
    }

    /** Present until the shift starts plus the grace period, late after that. */
    public function arrivalStatus(Carbon $at): string
    {
        $limit = $at->copy()->setTimeFromTimeString($this->getSetting('shift_start_time'))->addMinutes((int) $this->getSetting('grace_period_minutes'));

        // To the minute: 08:30:40 is still 08:30.
        return $at->copy()->startOfMinute()->lte($limit) ? Attendance::SESSION_PRESENT : Attendance::SESSION_LATE;
    }

    /** The afternoon counts when someone stays until the shift ends, less the grace period. */
    public function departureStatus(Carbon $at): string
    {
        $limit = $at->copy()->setTimeFromTimeString($this->getSetting('shift_end_time'))->subMinutes((int) $this->getSetting('grace_period_minutes'));

        return $at->gte($limit) ? Attendance::SESSION_PRESENT : Attendance::SESSION_ABSENT;
    }

    /**
     * Get attendance statistics for a specific date (Session Aware).
     *
     * @return array<string, int>
     */
    public function getDailyStats(Carbon $date): array
    {
        $presentAM = Attendance::whereDate('date', $date)
            ->where('morning_status', Attendance::SESSION_PRESENT)
            ->count();

        $presentPM = Attendance::whereDate('date', $date)
            ->where('afternoon_status', Attendance::SESSION_PRESENT)
            ->count();

        $totalEmployees = Employee::count();

        return [
            'morning_present' => $presentAM,
            'afternoon_present' => $presentPM,
            'capacity' => $totalEmployees,
        ];
    }

    /**
     * Employees who attended each of the last seven days, oldest first; late if they were
     * late in the morning.
     *
     * @return non-empty-list<array{day: string, date: string, onTime: int, late: int, total: int}>
     */
    public function lastSevenDays(): array
    {
        $from = Carbon::today()->subDays(6);
        $attended = [Attendance::SESSION_PRESENT, Attendance::SESSION_LATE];
        $rows = Attendance::whereDate('date', '>=', $from)
            ->where(fn ($query) => $query->whereIn('morning_status', $attended)->orWhereIn('afternoon_status', $attended))
            ->get(['date', 'morning_status'])
            ->groupBy(fn (Attendance $row): string => $row->date->toDateString());

        return array_map(function (int $offset) use ($from, $rows): array {
            $day = $from->copy()->addDays($offset);
            $records = $rows->get($day->toDateString(), collect());
            $late = $records->where('morning_status', Attendance::SESSION_LATE)->count();

            return [
                'day' => $day->format('D'),
                'date' => $day->format('M j'),
                'onTime' => $records->count() - $late,
                'late' => $late,
                'total' => $records->count(),
            ];
        }, range(0, 6));
    }

    /**
     * Mark or update attendance for a specific session.
     * Calculated credit: 1.0 for both present/late, 0.5 for one, 0 for none.
     */
    public function markSessionAttendance(int $employeeId, Carbon $date, string $morning, string $afternoon, ?string $note = null): Attendance
    {
        $attendance = Attendance::firstOrNew([
            'employee_id' => $employeeId,
            'date' => $date->toDateString(),
        ]);

        $attendance->morning_status = $morning;
        $attendance->afternoon_status = $afternoon;
        $attendance->note = $note;

        // Auto-set clock times if missing for today's date
        if ($date->isToday()) {
            if (in_array($morning, [Attendance::SESSION_PRESENT, Attendance::SESSION_LATE]) && ! $attendance->clock_in) {
                $attendance->clock_in = Carbon::now();
            }
            if (in_array($afternoon, [Attendance::SESSION_PRESENT]) && ! $attendance->clock_out) {
                $attendance->clock_out = Carbon::now();
            }
        }

        $attendance->total_credit = $attendance->calculateCredits();
        $attendance->save();

        return $attendance;
    }

    /**
     * Check an employee in at the actual time.
     */
    public function autoCheckIn(Employee $employee, ?Carbon $date = null): Attendance
    {
        $now = $date ?? Carbon::now();
        $attendance = Attendance::firstOrNew([
            'employee_id' => $employee->id,
            'date' => $now->toDateString(),
        ]);

        if ($attendance->exists && $attendance->clock_in) {
            return $attendance;
        }

        $attendance->clock_in = $now;

        $attendance->morning_status = $this->arrivalStatus($now);
        $attendance->afternoon_status = Attendance::SESSION_ABSENT;
        $attendance->total_credit = $attendance->calculateCredits();
        $attendance->save();

        return $attendance;
    }

    /**
     * Check an employee out at the actual time.
     */
    public function autoCheckOut(Attendance $attendance, ?Carbon $date = null): Attendance
    {
        $now = $date ?? Carbon::now();
        $attendance->clock_out = $now;

        $attendance->afternoon_status = $this->departureStatus($now);

        $attendance->total_credit = $attendance->calculateCredits();
        $attendance->save();

        return $attendance;
    }

    /**
     * A button on today's attendance sheet. The actual time decides the status; pressing the
     * button of an attended session again takes the mark back.
     */
    public function press(int $employeeId, string $session, string $action): Attendance
    {
        return DB::transaction(function () use ($employeeId, $session, $action) {
            $now = Carbon::now();
            /** @var Attendance|null $record */
            $record = Attendance::where('employee_id', $employeeId)->where('date', $now->toDateString())->lockForUpdate()->first();
            $status = $session === 'morning' ? $record?->morning_status : $record?->afternoon_status;
            $attended = in_array($status, [Attendance::SESSION_PRESENT, Attendance::SESSION_LATE], true);

            if ($action === 'leave') {
                return $this->toggleSessionStatus($employeeId, $now->toDateString(), $session, Attendance::SESSION_LEAVE);
            }
            if ($action === 'reset' || $attended) {
                return $this->toggleSessionStatus($employeeId, $now->toDateString(), $session, Attendance::SESSION_ABSENT);
            }
            if ($session === 'morning') {
                return $this->toggleSessionStatus($employeeId, $now->toDateString(), $session, $this->arrivalStatus($now));
            }

            // Leaving early does not count for the afternoon, but the time is kept.
            return $this->autoCheckOut($record ?? new Attendance([
                'employee_id' => $employeeId,
                'date' => $now->toDateString(),
                'morning_status' => Attendance::SESSION_ABSENT,
            ]), $now);
        });
    }

    /**
     * Specialized toggle for AJAX grid buttons.
     */
    public function toggleSessionStatus(int $employeeId, string $dateString, string $session, string $status): Attendance
    {
        $date = Carbon::parse($dateString);
        $attendance = Attendance::firstOrNew([
            'employee_id' => $employeeId,
            'date' => $date->toDateString(),
        ]);

        if ($session === 'morning') {
            $attendance->morning_status = $status;
            if (in_array($status, [Attendance::SESSION_PRESENT, Attendance::SESSION_LATE])) {
                // If it's today, we want the CURRENT time.
                // We overwrite if it's currently null or midnight (default from seeder).
                if ($date->isToday()) {
                    if (! $attendance->clock_in || $attendance->clock_in->format('H:i:s') === '00:00:00') {
                        $attendance->clock_in = Carbon::now();
                    }
                } else {
                    // Past/Future day: assign 8:00 AM as standard
                    $attendance->clock_in = (clone $date)->setTime(8, 0, 0);
                }
            } else {
                // Absent/Leave: clear the clock time
                $attendance->clock_in = null;
            }
        } else {
            $attendance->afternoon_status = $status;
            if ($status === Attendance::SESSION_PRESENT) {
                if ($date->isToday()) {
                    if (! $attendance->clock_out || $attendance->clock_out->format('H:i:s') === '00:00:00') {
                        $attendance->clock_out = Carbon::now();
                    }
                } else {
                    // Standard 5:30 PM for past entries
                    $attendance->clock_out = (clone $date)->setTime(17, 30, 0);
                }
            } else {
                $attendance->clock_out = null;
            }
        }

        $attendance->total_credit = $attendance->calculateCredits();
        $attendance->save();

        return $attendance;
    }

    /**
     * Build monthly summary data with credit-based accounting.
     *
     * @return array<string, mixed>
     */
    public function buildMonthlySummaryData(int $year, int $month, ?string $departmentFilter = null): array
    {
        $startOfMonth = Carbon::createFromDate($year, $month, 1)->startOfDay();
        $endOfMonth = (clone $startOfMonth)->endOfMonth();

        $attendancesQuery = Attendance::with('employee.department_rel')
            ->whereBetween('date', [
                $startOfMonth->toDateString(),
                $endOfMonth->toDateString(),
            ]);

        if ($departmentFilter) {
            $attendancesQuery->whereHas('employee', function ($q) use ($departmentFilter) {
                $q->whereHas('department_rel', function ($dq) use ($departmentFilter) {
                    $dq->where('name', $departmentFilter);
                });
            });
        }

        $attendances = $attendancesQuery->get();

        $employeesQuery = Employee::with(['department_rel', 'position_rel']);
        if ($departmentFilter) {
            $employeesQuery->whereHas('department_rel', function ($dq) use ($departmentFilter) {
                $dq->where('name', $departmentFilter);
            });
        }
        $allEmployees = $employeesQuery->get();

        $attendancesGrouped = $attendances->groupBy('employee_id');

        $perEmployee = $allEmployees->map(function (Employee $employee) use ($attendancesGrouped) {
            $rows = $attendancesGrouped->get($employee->id, collect());

            $totalCredits = $rows->sum('total_credit');
            $records = $rows->count();

            $monthlySalary = (float) ($employee->salary ?: 0);
            $dailyRate = $monthlySalary / 22;
            $payableAmount = $totalCredits * $dailyRate;

            return [
                'employee' => $employee,
                'total_credits' => $totalCredits,
                'records' => $records,
                'present_days' => $rows->where('morning_status', Attendance::SESSION_PRESENT)->count(),
                'late_days' => $rows->where('morning_status', Attendance::SESSION_LATE)->count(),
                'payable_amount' => $payableAmount,
            ];
        })
            ->sortBy(function ($row) {
                return [
                    $row['employee']->department,
                    $row['employee']->first_name,
                ];
            });

        return [
            'perEmployee' => $perEmployee,
            'totalEmployeesInScope' => $perEmployee->count(),
            'totalCreditsInScope' => $perEmployee->sum('total_credits'),
            'startOfMonth' => $startOfMonth,
            'endOfMonth' => $endOfMonth,
        ];
    }

    /**
     * Calculate weekly salary analysis.
     *
     * @return array<string, mixed>
     */
    public function calculateWeeklySalaryAnalysis(Employee $employee, Carbon $startDate): array
    {
        $endDate = (clone $startDate)->addDays(6);
        $attendances = Attendance::where('employee_id', $employee->id)
            ->whereBetween('date', [$startDate->toDateString(), $endDate->toDateString()])
            ->get();

        $totalCredits = $attendances->sum('total_credit');
        $baseSalary = (float) ($employee->salary ?: 0);
        $dailyRate = $baseSalary / 22;
        $payableAmount = $totalCredits * $dailyRate;

        return [
            'credits' => $totalCredits,
            'daily_rate' => $dailyRate,
            'payable_amount' => $payableAmount,
            'start_date' => $startDate,
            'end_date' => $endDate,
            'attendances' => $attendances,
        ];
    }
}
