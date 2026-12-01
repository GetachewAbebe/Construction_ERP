<?php

declare(strict_types=1);

use App\Http\Controllers\Dashboards\HrDashboardController;
use App\Http\Controllers\HR\ApprovedLeavesController;
use App\Http\Controllers\HR\AttendanceController;
use App\Http\Controllers\HR\AttendancePayController;
use App\Http\Controllers\HR\AttendanceSheetController;
use App\Http\Controllers\HR\EmployeeController;
use App\Http\Controllers\HR\LeaveRequestController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\ProfileController;
use Illuminate\Support\Facades\Route;

/**
 * --------------------------------------------------------------------------
 * HUMAN RESOURCE AREA
 * Roles: "Administrator" OR "HumanResourceManager"
 * --------------------------------------------------------------------------
 */
Route::middleware([
    'auth',
    'role:Administrator,HumanResourceManager,FinancialManager',
    'prevent-back-history',
])->group(function () {
    Route::get('/hr', HrDashboardController::class)->middleware('role:Administrator,HumanResourceManager')->name('hr.dashboard');
    Route::redirect('/hr/dashboard', '/hr');
    Route::get('/hr/notifications', [NotificationController::class, 'index'])->name('hr.notifications');

    // Professional Identity Management
    Route::get('/hr/profile', [ProfileController::class, 'show'])->name('hr.profile.show');
    Route::get('/hr/profile/update', [ProfileController::class, 'edit'])->name('hr.profile.edit');
    Route::put('/hr/profile/update', [ProfileController::class, 'update'])->name('hr.profile.update');

    Route::prefix('hr')->name('hr.')->group(function () {
        // Employees CRUD
        Route::get('/employees', [EmployeeController::class, 'index'])->name('employees.index');
        Route::get('/employees/create', [EmployeeController::class, 'create'])->name('employees.create');
        Route::post('/employees', [EmployeeController::class, 'store'])->name('employees.store');
        Route::get('/employees/{employee}', [EmployeeController::class, 'show'])->name('employees.show');
        Route::get('/employees/{employee}/edit', [EmployeeController::class, 'edit'])->name('employees.edit');
        Route::put('/employees/{employee}', [EmployeeController::class, 'update'])->name('employees.update');
        Route::delete('/employees/{employee}', [EmployeeController::class, 'destroy'])->name('employees.destroy');

        // Leave Requests
        Route::get('/leaves', [LeaveRequestController::class, 'index'])->name('leaves.index');
        Route::get('/leaves/create', [LeaveRequestController::class, 'create'])->name('leaves.create');
        Route::post('/leaves', [LeaveRequestController::class, 'store'])->name('leaves.store');
        // Approved leaves view
        Route::get('/leaves/approved', ApprovedLeavesController::class)->name('leaves.approved');

        Route::get('/leaves/{leave}', [LeaveRequestController::class, 'show'])->name('leaves.show');

        // Attendance
        Route::get('/attendance', [AttendanceController::class, 'index'])
            ->name('attendance.index');
        Route::get('/attendance/export', [AttendanceController::class, 'exportCsv'])
            ->name('attendance.export');

        // --- NEW: Session Based Attendance ---
        Route::get('/attendance/daily-sheet', [AttendanceSheetController::class, 'dailySheet'])
            ->name('attendance.daily-sheet');
        Route::post('/attendance/daily-sheet', [AttendanceSheetController::class, 'storeDailySheet'])
            ->name('attendance.daily-sheet.store');

        Route::get('/attendance/weekly-sheet', [AttendanceSheetController::class, 'weeklySheet'])
            ->name('attendance.weekly-sheet');
        Route::post('/attendance/weekly-sheet', [AttendanceSheetController::class, 'storeWeeklySheet'])
            ->name('attendance.weekly-sheet.store');

        Route::post('/attendance/toggle', [AttendanceSheetController::class, 'toggleSession'])
            ->name('attendance.toggle');

        Route::post('/attendance/check-in', [AttendanceController::class, 'checkIn'])
            ->name('attendance.check-in');

        Route::post('/attendance/check-out/{id}', [AttendanceController::class, 'checkOut'])
            ->name('attendance.check-out');

        // ✅ Payroll calculation & export (Finance + HR via view-payroll gate)
        Route::get('/attendance/monthly-summary', [AttendancePayController::class, 'monthlySummary'])
            ->middleware('can:view-payroll')
            ->name('attendance.monthly-summary');

        Route::get('/attendance/monthly-summary/export', [AttendancePayController::class, 'exportMonthlySummaryCsv'])
            ->middleware('can:view-payroll')
            ->name('attendance.monthly-summary.export');

        // ✅ Weekly Salary Analysis
        Route::get('/attendance/weekly-salary', [AttendancePayController::class, 'weeklySalary'])
            ->middleware('can:view-payroll')
            ->name('attendance.weekly-salary');

        // Fetch employee leave dates for UI validation
        Route::get('/employees/{employee}/leave-dates', [LeaveRequestController::class, 'getLeaveDates'])
            ->name('employees.leave-dates');
    });
});
