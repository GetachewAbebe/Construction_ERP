<?php

declare(strict_types=1);

use App\Http\Controllers\Admin\ActivityLogController;
use App\Http\Controllers\Admin\AttendanceSettingsController;
use App\Http\Controllers\Admin\ExpenseApprovalController;
use App\Http\Controllers\Admin\InventoryLoanApprovalController;
use App\Http\Controllers\Admin\LeaveApprovalController;
use App\Http\Controllers\Admin\MaintenanceController;
use App\Http\Controllers\Admin\NotificationTemplateController;
use App\Http\Controllers\Admin\RoleController;
use App\Http\Controllers\Admin\SystemSettingsController;
use App\Http\Controllers\Admin\TrashController;
use App\Http\Controllers\AdminUserController;
use App\Http\Controllers\Dashboards\AdminDashboardController;
use App\Http\Controllers\Dashboards\FinanceDashboardController;
use App\Http\Controllers\Dashboards\HrDashboardController;
use App\Http\Controllers\Dashboards\InventoryDashboardController;
use App\Http\Controllers\Finance\ExpenseController;
use App\Http\Controllers\Finance\ProjectController;
use App\Http\Controllers\Finance\ProjectMilestoneController;
use App\Http\Controllers\HR\ApprovedLeavesController;
use App\Http\Controllers\HR\AttendanceController;
use App\Http\Controllers\HR\EmployeeController;
use App\Http\Controllers\HR\LeaveRequestController;
use App\Http\Controllers\Inventory\InventoryItemController;
use App\Http\Controllers\Inventory\InventoryLoanController;
use App\Http\Controllers\Inventory\InventoryLogController;
use App\Http\Controllers\Inventory\PurchaseRequisitionController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\ProfileController;
use Illuminate\Support\Facades\Route;

/**
 * --------------------------------------------------------------------------
 * ADMINISTRATOR AREA
 * Roles: Administrator, HumanResourceManager, InventoryManager, FinancialManager
 * --------------------------------------------------------------------------
 */
Route::middleware([
    'auth',
    // Every role reaches its approval queue and profile here; the rest is restricted below.
    'role:Administrator,HumanResourceManager,InventoryManager,FinancialManager',
    'prevent-back-history',
])->group(function () {

    Route::get('/admin/notifications', [NotificationController::class, 'index'])->name('admin.notifications');

    // Company-wide dashboards; other roles have their own (/hr, /inventory, /finance).
    Route::middleware('role:Administrator')->group(function () {
        Route::get('/admin', AdminDashboardController::class)->name('admin.dashboard');
        Route::redirect('/admin/home', '/admin')->name('admin.home');
        Route::get('/admin/hr', HrDashboardController::class)->name('admin.hr');
        Route::get('/admin/inventory', InventoryDashboardController::class)->name('admin.inventory');
        Route::get('/admin/finance', FinanceDashboardController::class)->name('admin.finance');
    });

    /**
     * Admin: requests / approvals (leave, purchases, items, finance)
     */
    Route::prefix('admin/requests')->name('admin.requests.')->group(function () {
        Route::redirect('/leave', '/admin/requests/leave-approvals')->name('leave');
        Route::redirect('/purchases', '/admin/requests/finance')->name('purchases');
        Route::get('/requisitions', [PurchaseRequisitionController::class, 'index'])->middleware('can:approveAny,App\Models\PurchaseRequisition')->name('requisitions');
        Route::get('/finance', [ExpenseApprovalController::class, 'index'])->name('finance');
        Route::post('/finance/{expense}/approve', [ExpenseApprovalController::class, 'approve'])->name('finance.approve');
        Route::post('/finance/{expense}/reject', [ExpenseApprovalController::class, 'reject'])->name('finance.reject');

        Route::get('/items', [InventoryLoanApprovalController::class, 'index'])->name('items');

        // Approve / Reject inventory loans
        Route::post('/items/{loan}/approve', [InventoryLoanApprovalController::class, 'approve'])
            ->name('items.approve');

        Route::post('/items/{loan}/reject', [InventoryLoanApprovalController::class, 'reject'])
            ->name('items.reject');

        // === Leave approvals (already existing) ===
        Route::get('/leave-approvals', [LeaveApprovalController::class, 'index'])
            ->name('leave-approvals.index');

        Route::post('/leave/{leave}/approve', [LeaveApprovalController::class, 'approve'])
            ->name('leave.approve');

        Route::post('/leave/{leave}/reject', [LeaveApprovalController::class, 'reject'])
            ->name('leave.reject');
    });

    /**
     * Strict Administrator-Only Operations (Users, Roles, System Settings, Maintenance, Trash)
     */
    Route::prefix('admin')->name('admin.')->middleware('role:Administrator')->group(function () {
        // Users CRUD
        Route::get('/users', [AdminUserController::class, 'index'])->name('users.index');
        Route::get('/users/create', [AdminUserController::class, 'create'])->name('users.create');
        Route::post('/users', [AdminUserController::class, 'store'])->name('users.store');
        Route::get('/users/{user}', [AdminUserController::class, 'show'])->name('users.show');
        Route::get('/users/{user}/edit', [AdminUserController::class, 'edit'])->name('users.edit');
        Route::put('/users/{user}', [AdminUserController::class, 'update'])->name('users.update');
        Route::delete('/users/{user}', [AdminUserController::class, 'destroy'])->name('users.destroy');

        // Attendance Settings
        Route::get('/attendance-settings', [AttendanceSettingsController::class, 'index'])
            ->name('attendance-settings.index');
        Route::post('/attendance-settings', [AttendanceSettingsController::class, 'update'])
            ->name('attendance-settings.update');

        // System Settings
        Route::get('/system-settings', [SystemSettingsController::class, 'index'])
            ->name('system-settings.index');
        Route::post('/system-settings', [SystemSettingsController::class, 'update'])
            ->name('system-settings.update');

        Route::get('/roles', [RoleController::class, 'index'])->name('roles.index');

        // Notification Templates
        Route::resource('notification-templates', NotificationTemplateController::class)->except(['show']);
        Route::get('/notification-templates/{notificationTemplate}/preview', [NotificationTemplateController::class, 'preview'])
            ->name('notification-templates.preview');

        // System Maintenance & Backup
        Route::get('/maintenance', [MaintenanceController::class, 'index'])
            ->name('maintenance.index');
        Route::post('/maintenance/clear-cache', [MaintenanceController::class, 'clearCache'])
            ->name('maintenance.clear-cache');
        Route::post('/maintenance/migrate', [MaintenanceController::class, 'runMigrations'])
            ->name('maintenance.migrate');
        Route::post('/maintenance/optimize', [MaintenanceController::class, 'optimizeSystem'])
            ->name('maintenance.optimize');
        Route::post('/maintenance/clear-logs', [MaintenanceController::class, 'clearLogs'])
            ->name('maintenance.clear-logs');
        Route::post('/maintenance/create-backup', [MaintenanceController::class, 'createBackup'])
            ->name('maintenance.create-backup');
        Route::get('/maintenance/list-backups', [MaintenanceController::class, 'listBackups'])
            ->name('maintenance.list-backups');
        Route::get('/maintenance/backup/download/{filename}', [MaintenanceController::class, 'downloadBackup'])
            ->name('maintenance.download-backup');

        // Activity Logs
        Route::get('/activity-logs', [ActivityLogController::class, 'index'])
            ->name('activity-logs');

        // Trash Recovery
        Route::get('/trash', [TrashController::class, 'index'])->name('trash.index');
        Route::post('/trash/restore', [TrashController::class, 'restore'])->name('trash.restore');
    });

    // Professional Identity Management (for any manager accessing /admin)
    Route::prefix('admin')->name('admin.')->group(function () {
        Route::get('/profile', [ProfileController::class, 'show'])->name('profile.show');
        Route::get('/profile/update', [ProfileController::class, 'edit'])->name('profile.edit');
        Route::match(['PUT', 'POST'], '/profile/update', [ProfileController::class, 'update'])->name('profile.update');
    });

    // The other areas' pages under /admin, for administrators only.
    Route::prefix('admin')->name('admin.')->middleware('role:Administrator')->group(function () {
        // HR Shadow
        Route::prefix('hr')->name('hr.')->group(function () {
            Route::get('/employees', [EmployeeController::class, 'index'])->name('employees.index');
            Route::get('/employees/{employee}', [EmployeeController::class, 'show'])->name('employees.show');
            Route::get('/employees/{employee}/edit', [EmployeeController::class, 'edit'])->name('employees.edit');
            Route::get('/leaves', [LeaveRequestController::class, 'index'])->name('leaves.index');
            Route::get('/attendance', [AttendanceController::class, 'index'])->name('attendance.index');
            Route::get('/leaves/approved', ApprovedLeavesController::class)->name('leaves.approved');
        });

        // Inventory Shadow
        Route::prefix('inventory')->name('inventory.')->group(function () {
            Route::get('/items', [InventoryItemController::class, 'index'])->name('items.index');
            Route::get('/loans', [InventoryLoanController::class, 'index'])->name('loans.index');
            Route::get('/logs', [InventoryLogController::class, 'index'])->name('logs.index');
        });

        // Finance Shadow
        Route::prefix('finance')->name('finance.')->group(function () {
            // Projects
            Route::resource('projects', ProjectController::class);
            Route::post('/projects/{project}/milestones', [ProjectMilestoneController::class, 'store'])->name('projects.milestones.store');
            Route::put('/projects/{project}/milestones/{milestone}', [ProjectMilestoneController::class, 'update'])->name('projects.milestones.update')->scopeBindings();
            Route::patch('/projects/{project}/milestones/{milestone}/progress', [ProjectMilestoneController::class, 'updateProgress'])->name('projects.milestones.progress')->scopeBindings();
            Route::delete('/projects/{project}/milestones/{milestone}', [ProjectMilestoneController::class, 'destroy'])->name('projects.milestones.destroy')->scopeBindings();

            // Expenses
            Route::resource('expenses', ExpenseController::class);
        });
    });
});
