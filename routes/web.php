<?php

declare(strict_types=1);

use App\Http\Controllers\ApprovalController;
use App\Http\Controllers\Auth\LoginController;
use App\Http\Controllers\Auth\NewPasswordController;
use App\Http\Controllers\Auth\PasswordResetLinkController;
use App\Http\Controllers\Contracts\SubcontractorController;
use App\Http\Controllers\Finance\ClientPaymentCertificateController;
use App\Http\Controllers\Finance\ExpenseController;
use App\Http\Controllers\HomeController;
use App\Http\Controllers\Inventory\GoodsReceivingNoteController;
use App\Http\Controllers\Inventory\PurchaseOrderController;
use App\Http\Controllers\Labor\MusterRollController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\Operations\DailyReportController;
use App\Http\Controllers\Operations\EquipmentController;
use App\Http\Controllers\Operations\MaintenanceWorkOrderController;
use App\Http\Controllers\Operations\ProjectDocumentController;
use App\Http\Controllers\PrintController;
use App\Http\Controllers\ProfilePictureController;
use App\Http\Controllers\UserAreaController;
use App\Http\Controllers\VerificationController;
use Illuminate\Support\Facades\Route;

/**
 * --------------------------------------------------------------------------
 * HOME = LOGIN PAGE (with redirect if already authenticated)
 * --------------------------------------------------------------------------
 * GET  /  -> if guest  -> show login page (home.blade.php)
 *          if authed -> redirect to dashboard based on role
 * POST /  -> perform login and redirect based on role
 */
Route::get('/', HomeController::class)->middleware('throttle:system_global')->name('home');
Route::get('/login', HomeController::class)->middleware('throttle:system_global');

// Login submit
Route::post('/', [LoginController::class, 'login'])->middleware('throttle:auth')->name('login');
Route::post('/login', [LoginController::class, 'login'])->middleware('throttle:auth');

// Centralized Role-Based Dashboard Route
Route::get('/dashboard', [UserAreaController::class, 'dashboard'])->middleware(['auth', 'prevent-back-history'])->name('dashboard');

/**
 * --------------------------------------------------------------------------
 * PASSWORD RESET
 * --------------------------------------------------------------------------
 * GET  /forgot-password → show forgot password form
 * POST /forgot-password → send password reset link
 * GET  /reset-password/{token} → show reset password form
 * POST /reset-password → update password
 */
Route::get('/forgot-password', [PasswordResetLinkController::class, 'create'])
    ->middleware('guest')
    ->name('password.request');

Route::post('/forgot-password', [PasswordResetLinkController::class, 'store'])
    ->middleware(['guest', 'throttle:auth'])
    ->name('password.email');

Route::get('/reset-password/{token}', [NewPasswordController::class, 'create'])
    ->middleware('guest')
    ->name('password.reset');

Route::post('/reset-password', [NewPasswordController::class, 'store'])
    ->middleware(['guest', 'throttle:auth'])
    ->name('password.update');

// Public document checks, reached by scanning the QR code on a printed document.
Route::middleware(['signed:relative', 'throttle:verification'])->group(function () {
    Route::get('/verify/gate-pass/{loan}', [VerificationController::class, 'verifyGatePass'])->name('verify.gate-pass');
    Route::post('/verify/gate-pass/{loan}/confirm', [VerificationController::class, 'confirmGatePassReceipt'])->name('verify.gate-pass.confirm');
    Route::get('/verify/expense-voucher/{expense}', [VerificationController::class, 'verifyExpenseVoucher'])->name('verify.expense-voucher');
    Route::get('/verify/purchase-order/{order}', [VerificationController::class, 'verifyPurchaseOrder'])->name('verify.purchase-order');
    Route::get('/verify/goods-receiving/{note}', [VerificationController::class, 'verifyGoodsReceivingNote'])->name('verify.goods-receiving');
    Route::get('/verify/client-ipc/{certificate}', [VerificationController::class, 'verifyClientIpc'])->name('verify.client-ipc');
    Route::get('/verify/muster-roll/{musterRollNo}', [VerificationController::class, 'verifyMusterRoll'])->name('verify.muster-roll');
    Route::get('/verify/maintenance-order/{workOrderNo}', [VerificationController::class, 'verifyMaintenanceOrder'])->name('verify.maintenance-order');
});

/**
 * --------------------------------------------------------------------------
 * LOGOUT
 * --------------------------------------------------------------------------
 * POST /logout → logs out and redirects to "/"
 */
Route::post('/logout', [LoginController::class, 'logout'])
    ->middleware('auth')
    ->name('logout');

/**
 * --------------------------------------------------------------------------
 * PROFILE PICTURE SERVING (Clean Path Standard)
 * --------------------------------------------------------------------------
 */
Route::get('/profile-picture/{filename}', [ProfilePictureController::class, 'show'])
    ->where('filename', '.*')
    ->middleware('auth')
    ->name('employee.profile-picture');

// Notifications & Profile
Route::middleware('auth')->group(function () {
    Route::get('/profile', [UserAreaController::class, 'profile'])->name('profile');

    Route::get('/notifications', [UserAreaController::class, 'notifications'])->name('notifications.index');
    Route::get('/notifications/{id}/open', [NotificationController::class, 'open'])->name('notifications.open');
    Route::post('/notifications/{id}/mark-as-read', [NotificationController::class, 'markAsRead'])->name('notifications.mark-as-read');
    Route::post('/notifications/mark-all-as-read', [NotificationController::class, 'markAllAsRead'])->name('notifications.mark-all-as-read');

    // Role sets (App\Enums\UserRole values) used below.
    $admin = 'Administrator';
    $finance = 'FinancialManager';
    $inventory = 'InventoryManager';
    $hr = 'HumanResourceManager';
    $anyRole = "role:{$admin},{$finance},{$inventory},{$hr}";

    // Fleet register & maintenance: Inventory runs it; Finance can view (equipment costs).
    Route::middleware("role:{$admin},{$inventory},{$finance}")->group(function () {
        Route::get('/equipment', [EquipmentController::class, 'index'])->name('equipment.index');
        Route::get('/equipment/export', [EquipmentController::class, 'exportCsv'])->name('equipment.export');
        Route::get('/equipment/maintenance', [MaintenanceWorkOrderController::class, 'index'])->name('operations.maintenance.index');
        Route::get('/equipment/maintenance/{workOrder}', [MaintenanceWorkOrderController::class, 'show'])->whereNumber('workOrder')->name('operations.maintenance.show');
        Route::get('/equipment/maintenance/{workOrder}/print', [MaintenanceWorkOrderController::class, 'print'])->name('operations.maintenance.print');
        Route::get('/prints/maintenance-work-order/{workOrder}', [MaintenanceWorkOrderController::class, 'print'])->name('prints.maintenance-work-order');
    });
    Route::middleware("role:{$admin},{$inventory}")->group(function () {
        Route::post('/equipment', [EquipmentController::class, 'store'])->name('equipment.store');
        Route::put('/equipment/{equipment}', [EquipmentController::class, 'update'])->name('equipment.update');
        Route::delete('/equipment/{equipment}', [EquipmentController::class, 'destroy'])->name('equipment.destroy');
        Route::post('/equipment/{equipment}/logs', [EquipmentController::class, 'storeLog'])->name('equipment.logs.store');
        Route::get('/equipment/maintenance/create', [MaintenanceWorkOrderController::class, 'create'])->name('operations.maintenance.create');
        Route::post('/equipment/maintenance', [MaintenanceWorkOrderController::class, 'store'])->name('operations.maintenance.store');
        Route::post('/equipment/maintenance/{workOrder}/complete', [MaintenanceWorkOrderController::class, 'complete'])->name('operations.maintenance.complete');
        Route::delete('/equipment/maintenance/{workOrder}', [MaintenanceWorkOrderController::class, 'destroy'])->name('operations.maintenance.destroy');
    });

    // Site records: every staff role can read and add; only administrators change document status or delete.
    Route::middleware($anyRole)->group(function () {
        Route::get('/approvals', [ApprovalController::class, 'index'])->name('approvals.index');
        Route::get('/projects/daily-reports', [DailyReportController::class, 'index'])->name('projects.daily-reports.index');
        Route::post('/projects/daily-reports', [DailyReportController::class, 'store'])->name('projects.daily-reports.store');
        Route::get('/projects/daily-reports/{report}', [DailyReportController::class, 'show'])->name('projects.daily-reports.show');
        Route::get('/projects/daily-reports/{report}/photos/{index}', [DailyReportController::class, 'photo'])->whereNumber('index')->name('projects.daily-reports.photo');
        Route::get('/projects/daily-reports/{report}/print', [DailyReportController::class, 'print'])->name('projects.daily-reports.print');

        Route::get('/operations/documents', [ProjectDocumentController::class, 'index'])->name('operations.documents.index');
        Route::post('/projects/{project}/documents', [ProjectDocumentController::class, 'store'])->name('projects.documents.store');
        Route::get('/documents/{document}/download', [ProjectDocumentController::class, 'download'])->name('documents.download');
    });
    Route::middleware("role:{$admin}")->group(function () {
        Route::patch('/documents/{document}/status', [ProjectDocumentController::class, 'updateStatus'])->name('documents.status');
        Route::delete('/documents/{document}', [ProjectDocumentController::class, 'destroy'])->name('documents.destroy');
    });

    // Subcontract administration is a finance function (approval rules are enforced in the service).
    Route::middleware("role:{$admin},{$finance}")->group(function () {
        Route::get('/contracts/subcontractors', [SubcontractorController::class, 'index'])->name('contracts.subcontractors.index');
        Route::post('/contracts/subcontractors', [SubcontractorController::class, 'store'])->name('contracts.subcontractors.store');
        Route::post('/contracts/subcontractors/{subcontractor}/certificates', [SubcontractorController::class, 'storeCertificate'])->name('contracts.subcontractors.certificates.store');
        Route::post('/contracts/certificates/{certificate}/approve', [SubcontractorController::class, 'approveCertificate'])->name('contracts.certificates.approve');
        Route::post('/contracts/certificates/{certificate}/reject', [SubcontractorController::class, 'rejectCertificate'])->name('contracts.certificates.reject');

        // Finance documents
        Route::get('/finance/expenses/{expense}/attachment', [ExpenseController::class, 'attachment'])->name('finance.expenses.attachment');
        Route::get('/finance/expenses/{expense}/print', [PrintController::class, 'expenseVoucher'])->name('finance.expenses.print');
        Route::get('/prints/expenses/{expense}', [PrintController::class, 'expenseVoucher'])->name('prints.expense-voucher');
        Route::get('/prints/expense-voucher/{expense}', [PrintController::class, 'expenseVoucher']);
        Route::get('/finance/client-certificates/{clientCertificate}/print', [ClientPaymentCertificateController::class, 'print'])->name('finance.client-certificates.print');
        Route::get('/prints/client-ipc/{clientCertificate}', [ClientPaymentCertificateController::class, 'print'])->name('prints.client-ipc');
    });

    // Procurement documents: Inventory issues them, Finance needs them for payables.
    Route::middleware("role:{$admin},{$inventory},{$finance}")->group(function () {
        Route::get('/inventory/purchase-orders/{purchaseOrder}/print', [PurchaseOrderController::class, 'print'])->name('inventory.purchase-orders.print');
        Route::get('/inventory/goods-receiving/{goodsReceiving}/print', [GoodsReceivingNoteController::class, 'print'])->name('inventory.goods-receiving.print');
        Route::get('/prints/purchase-orders/{purchaseOrder}', [PurchaseOrderController::class, 'print'])->name('prints.purchase-order');
        Route::get('/prints/goods-receiving/{goodsReceiving}', [GoodsReceivingNoteController::class, 'print'])->name('prints.goods-receiving');
    });
    Route::middleware("role:{$admin},{$inventory}")->group(function () {
        Route::get('/inventory/loans/{loan}/print', [PrintController::class, 'loanGatePass'])->name('inventory.loans.print');
        Route::get('/prints/loans/{loan}', [PrintController::class, 'loanGatePass'])->name('prints.loan-gate-pass');
        Route::get('/prints/loan-gate-pass/{loan}', [PrintController::class, 'loanGatePass']);
    });
    Route::middleware("role:{$admin},{$finance},{$hr}")->group(function () {
        Route::get('/prints/muster-roll/{musterRoll}', [MusterRollController::class, 'print'])->name('prints.muster-roll');
    });
});

require __DIR__.'/admin.php';
require __DIR__.'/hr.php';
require __DIR__.'/inventory.php';
require __DIR__.'/finance.php';
require __DIR__.'/labor.php';
require __DIR__.'/payroll.php';
