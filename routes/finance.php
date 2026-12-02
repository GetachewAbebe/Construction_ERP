<?php

declare(strict_types=1);

use App\Http\Controllers\Admin\ExpenseApprovalController;
use App\Http\Controllers\Dashboards\FinanceDashboardController;
use App\Http\Controllers\Finance\ClientPaymentCertificateController;
use App\Http\Controllers\Finance\ExpenseController;
use App\Http\Controllers\Finance\FixedAssetController;
use App\Http\Controllers\Finance\Ledger\FiscalPeriodController;
use App\Http\Controllers\Finance\Ledger\JournalEntryController;
use App\Http\Controllers\Finance\Ledger\LedgerAccountController;
use App\Http\Controllers\Finance\Ledger\LedgerReportController;
use App\Http\Controllers\Finance\ProjectController;
use App\Http\Controllers\Finance\ProjectCostControlController;
use App\Http\Controllers\Finance\ProjectMilestoneController;
use App\Http\Controllers\Finance\ReceivablesController;
use App\Http\Controllers\Finance\StatutoryRemittanceController;
use App\Http\Controllers\Finance\SubcontractorPaymentController;
use App\Http\Controllers\Finance\SupplierInvoiceController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\ProfileController;
use Illuminate\Support\Facades\Route;

/**
 * --------------------------------------------------------------------------
 * FINANCE AREA
 * Roles: "Administrator" OR "FinancialManager"
 * --------------------------------------------------------------------------
 */
Route::middleware([
    'auth',
    'role:Administrator,FinancialManager',
    'prevent-back-history',
])->group(function () {
    Route::get('/finance', FinanceDashboardController::class)->name('finance.dashboard');
    Route::redirect('/finance/dashboard', '/finance');

    // Finance Management
    Route::prefix('finance')->name('finance.')->group(function () {
        Route::get('/notifications', [NotificationController::class, 'index'])->name('notifications');

        // Professional Identity Management
        Route::get('/profile', [ProfileController::class, 'show'])->name('profile.show');
        Route::get('/profile/update', [ProfileController::class, 'edit'])->name('profile.edit');
        Route::put('/profile/update', [ProfileController::class, 'update'])->name('profile.update');

        // Projects & Expenses
        Route::get('/expenses/export', [ExpenseController::class, 'exportCsv'])->name('expenses.export');
        Route::resource('projects', ProjectController::class);

        // Project cost control: cost codes, budget baseline, change orders
        Route::prefix('projects/{project}/cost-control')->name('projects.cost-control.')->controller(ProjectCostControlController::class)->scopeBindings()->group(function () {
            Route::get('/', 'show')->name('show');
            Route::post('/cost-codes', 'storeCostCode')->name('cost-codes.store');
            Route::put('/cost-codes/{costCode}', 'updateCostCode')->name('cost-codes.update');
            Route::delete('/cost-codes/{costCode}', 'destroyCostCode')->name('cost-codes.destroy');
            Route::post('/lock-baseline', 'lockBaseline')->name('lock-baseline');
            Route::post('/change-orders', 'storeChangeOrder')->name('change-orders.store');
            Route::post('/change-orders/{changeOrder}/approve', 'approveChangeOrder')->name('change-orders.approve');
            Route::post('/change-orders/{changeOrder}/reject', 'rejectChangeOrder')->name('change-orders.reject');
        });

        // Project WBS & Milestones
        Route::post('/projects/{project}/milestones', [ProjectMilestoneController::class, 'store'])->name('projects.milestones.store');
        Route::put('/projects/{project}/milestones/{milestone}', [ProjectMilestoneController::class, 'update'])->name('projects.milestones.update')->scopeBindings();
        Route::patch('/projects/{project}/milestones/{milestone}/progress', [ProjectMilestoneController::class, 'updateProgress'])->name('projects.milestones.progress')->scopeBindings();
        Route::delete('/projects/{project}/milestones/{milestone}', [ProjectMilestoneController::class, 'destroy'])->name('projects.milestones.destroy')->scopeBindings();

        Route::resource('expenses', ExpenseController::class);
        Route::post('/expenses/{expense}/pay', [ExpenseController::class, 'recordPayment'])->name('expenses.pay');

        // Client Progress Billing (Client IPC & Retention)
        Route::resource('client-certificates', ClientPaymentCertificateController::class)->except(['edit', 'update', 'destroy']);
        Route::post('/client-certificates/{clientCertificate}/certify', [ClientPaymentCertificateController::class, 'certify'])
            ->name('client-certificates.certify');
        Route::post('/client-certificates/{clientCertificate}/payments', [ClientPaymentCertificateController::class, 'recordPayment'])
            ->name('client-certificates.payments.store');

        // Accounts Payable (supplier invoices, three-way match, payments)
        Route::prefix('payables')->name('payables.')->group(function () {
            Route::get('/', [SupplierInvoiceController::class, 'index'])->name('index');
            Route::get('/aging', [SupplierInvoiceController::class, 'aging'])->name('aging');
            Route::get('/create', [SupplierInvoiceController::class, 'create'])->name('create');
            Route::post('/', [SupplierInvoiceController::class, 'store'])->name('store');
            Route::get('/{invoice}', [SupplierInvoiceController::class, 'show'])->name('show');
            Route::post('/{invoice}/approve', [SupplierInvoiceController::class, 'approve'])->name('approve');
            Route::post('/{invoice}/reject', [SupplierInvoiceController::class, 'reject'])->name('reject');
            Route::post('/{invoice}/payments', [SupplierInvoiceController::class, 'storePayment'])->name('payments.store');
            Route::post('/{invoice}/credit-notes', [SupplierInvoiceController::class, 'storeCreditNote'])->name('credit-notes.store');
        });

        // Taxes & statutory remittances (VAT, WHT, PAYE, pension)
        Route::get('/tax', [StatutoryRemittanceController::class, 'index'])->name('tax.index');
        Route::post('/tax/remittances', [StatutoryRemittanceController::class, 'store'])->name('tax.remittances.store');

        // Fixed assets & depreciation
        Route::get('/assets', [FixedAssetController::class, 'index'])->name('assets.index');
        Route::get('/assets/create', [FixedAssetController::class, 'create'])->name('assets.create');
        Route::post('/assets', [FixedAssetController::class, 'store'])->name('assets.store');
        Route::post('/assets/depreciation', [FixedAssetController::class, 'depreciate'])->name('assets.depreciate');
        Route::get('/assets/{asset}', [FixedAssetController::class, 'show'])->name('assets.show');
        Route::post('/assets/{asset}/dispose', [FixedAssetController::class, 'dispose'])->name('assets.dispose');

        // Client receivables (aging, advances, retention) and subcontractor payments
        Route::get('/receivables', [ReceivablesController::class, 'index'])->name('receivables.index');
        Route::post('/receivables/advances', [ReceivablesController::class, 'storeAdvance'])->name('receivables.advances.store');
        Route::post('/receivables/retention-releases', [ReceivablesController::class, 'storeRetentionRelease'])->name('receivables.retention-releases.store');
        Route::post('/subcontractor-certificates/{certificate}/pay', [SubcontractorPaymentController::class, 'payCertificate'])->name('subcontractors.certificates.pay');
        Route::post('/subcontractors/{subcontractor}/retention-release', [SubcontractorPaymentController::class, 'releaseRetention'])->name('subcontractors.retention.release');

        // General Ledger
        Route::prefix('ledger')->name('ledger.')->group(function () {
            Route::get('/', fn () => redirect()->route('finance.ledger.trial-balance'))->name('index');
            Route::get('/trial-balance', [LedgerReportController::class, 'trialBalance'])->name('trial-balance');
            Route::get('/profit-loss', [LedgerReportController::class, 'profitAndLoss'])->name('profit-loss');
            Route::get('/balance-sheet', [LedgerReportController::class, 'balanceSheet'])->name('balance-sheet');

            Route::get('/accounts', [LedgerAccountController::class, 'index'])->name('accounts.index');
            Route::post('/accounts', [LedgerAccountController::class, 'store'])->name('accounts.store');
            Route::put('/accounts/{account}', [LedgerAccountController::class, 'update'])->name('accounts.update');

            Route::get('/journal', [JournalEntryController::class, 'index'])->name('journal.index');
            Route::get('/journal/create', [JournalEntryController::class, 'create'])->name('journal.create');
            Route::post('/journal', [JournalEntryController::class, 'store'])->name('journal.store');
            Route::post('/journal/{entry}/reverse', [JournalEntryController::class, 'reverse'])->name('journal.reverse');

            Route::get('/periods', [FiscalPeriodController::class, 'index'])->name('periods.index');
            Route::post('/periods/{period}/close', [FiscalPeriodController::class, 'close'])->name('periods.close');
            Route::post('/periods/{period}/reopen', [FiscalPeriodController::class, 'reopen'])->name('periods.reopen');
        });

        // Expense Approval Workflow
        Route::post('/expenses/{expense}/approve', [ExpenseApprovalController::class, 'approve'])
            ->name('expenses.approve');
        Route::post('/expenses/{expense}/reject', [ExpenseApprovalController::class, 'reject'])
            ->name('expenses.reject');
    });
});
