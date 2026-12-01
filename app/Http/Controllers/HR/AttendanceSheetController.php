<?php

declare(strict_types=1);

namespace App\Http\Controllers\HR;

use App\Http\Controllers\Controller;
use App\Http\Requests\HR\StoreDailySheetRequest;
use App\Http\Requests\HR\StoreWeeklySheetRequest;
use App\Http\Requests\HR\ToggleAttendanceSessionRequest;
use App\Models\Attendance;
use App\Models\Employee;
use App\Services\AttendanceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;

/** Daily and weekly sheets filled in by HR. */
class AttendanceSheetController extends Controller
{
    public function __construct(private readonly AttendanceService $attendance) {}

    /**
     * Display the daily batch attendance sheet for HR.
     */
    public function dailySheet(Request $request): InertiaResponse
    {
        $this->authorize('manage-attendance');

        $date = $request->filled('date') ? Carbon::parse($request->date) : Carbon::today();
        $employees = Employee::orderBy('first_name')->get();

        $attendances = Attendance::whereDate('date', $date)->get()->keyBy('employee_id');

        return Inertia::render('HR/Attendance/DailySheet', [
            'date' => $date->toDateString(),
            'employees' => $employees,
            'attendances' => $attendances,
            'isToday' => $date->isToday(),
        ]);
    }

    /**
     * Store bulk session-based attendance.
     */
    public function storeDailySheet(StoreDailySheetRequest $request): RedirectResponse
    {
        $date = Carbon::parse($request->date);

        DB::transaction(function () use ($request, $date) {
            foreach ($request->attendance as $employeeId => $data) {
                // Ignore if not present (both sessions absent)
                if ($data['morning'] === 'absent' && $data['afternoon'] === 'absent') {
                    continue;
                }

                $this->attendance->markSessionAttendance(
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

        return Inertia::render('HR/Attendance/WeeklySheet', [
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
    public function storeWeeklySheet(StoreWeeklySheetRequest $request): RedirectResponse
    {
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

                    $this->attendance->markSessionAttendance(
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
    public function toggleSession(ToggleAttendanceSessionRequest $request): JsonResponse
    {
        $employeeId = $request->employee_id;
        $date = Carbon::parse($request->date);

        // --- NEW: Strict Date Lock ---
        if (! $date->isToday()) {
            return response()->json([
                'success' => false,
                'message' => 'Attendance can only be managed for the current day ('.Carbon::today()->format('M d, Y').').',
            ], 422);
        }

        /** @var string $session */
        $session = $request->validated('session');
        $attendance = $this->attendance->press((int) $employeeId, $session, (string) $request->validated('action'));

        return response()->json([
            'success' => true,
            'status' => $session === 'morning' ? $attendance->morning_status : $attendance->afternoon_status,
            'time' => ($session === 'morning' ? ($attendance->clock_in ? $attendance->clock_in->format('H:i') : null) : ($attendance->clock_out ? $attendance->clock_out->format('H:i') : null)),
            'total_credit' => $attendance->total_credit,
            'note' => $session === 'afternoon' && $attendance->clock_out !== null && $attendance->afternoon_status === Attendance::SESSION_ABSENT
                ? 'Checked out before the shift ends, so the afternoon is not counted.'
                : null,
        ]);
    }
}
