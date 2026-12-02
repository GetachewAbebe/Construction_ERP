<?php

declare(strict_types=1);

namespace App\Http\Controllers\Dashboards;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Department;
use App\Models\Employee;
use App\Models\EmployeeOnLeave;
use App\Models\Expense;
use App\Models\User;
use App\Services\Approvals\ApprovalQueue;
use App\Services\AttendanceService;
use App\Services\Dashboards\CompanyOverview;
use App\Services\Dashboards\FinanceOverview;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class AdminDashboardController extends Controller
{
    public function __invoke(Request $request, CompanyOverview $overview, FinanceOverview $finance, ApprovalQueue $queue, AttendanceService $attendance): Response
    {
        /** @var User $user */
        $user = $request->user();

        return Inertia::render('Dashboards/AdminDashboard', [
            'approvals' => $queue->for($user),
            'attention' => $overview->attention(),
            'money' => $overview->money(),
            'history' => $finance->history(),
            'cashMovements' => $overview->cashMovements(),
            'projects' => $overview->projects(),
            'people' => $this->people($attendance),
            'recentExpenses' => Expense::with('project:id,name')->latest('id')->take(6)->get()
                ->map(fn (Expense $expense): array => [
                    'id' => $expense->id,
                    'reference' => $expense->reference_no,
                    'description' => $expense->description ?: $expense->category,
                    'project' => $expense->project->name,
                    'amount' => (float) $expense->amount,
                    'status' => $expense->status,
                    'date' => $expense->expense_date->toDateString(),
                ]),
            'activity' => ActivityLog::with('user:id,first_name,middle_name,last_name')->latest('id')->take(8)->get()
                ->map(fn (ActivityLog $log): array => [
                    'id' => $log->id,
                    'user' => $log->user->name ?? 'System',
                    'action' => $log->action,
                    'subject' => Str::lower(Str::headline(class_basename((string) $log->model_type))).' #'.$log->model_id,
                    'at' => $log->created_at?->toIso8601String(),
                ]),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function people(AttendanceService $attendance): array
    {
        $today = now()->toDateString();
        $week = $attendance->lastSevenDays();
        $counts = $week[array_key_last($week)];

        return [
            'active' => Employee::where('status', 'Active')->count(),
            'onTime' => $counts['onTime'],
            'late' => $counts['late'],
            'onLeave' => EmployeeOnLeave::where('start_date', '<=', $today)->where('end_date', '>=', $today)->distinct()->count('employee_id'),
            'departments' => Department::has('employees')->withCount('employees')->orderByDesc('employees_count')->get()
                ->map(fn (Department $department): array => ['name' => $department->name, 'count' => $department->employees_count]),
        ];
    }
}
