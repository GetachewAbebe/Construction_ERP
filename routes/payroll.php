<?php

declare(strict_types=1);

use App\Http\Controllers\Payroll\PayrollController;
use Illuminate\Support\Facades\Route;

/**
 * --------------------------------------------------------------------------
 * PAYROLL
 * Prepared by HR / Finance, approved by an Administrator (never the preparer).
 * --------------------------------------------------------------------------
 */
Route::middleware([
    'auth',
    'role:Administrator,HumanResourceManager,FinancialManager',
    'prevent-back-history',
])->prefix('payroll')->name('payroll.')->controller(PayrollController::class)->scopeBindings()->group(function () {
    Route::get('/', 'index')->name('index');
    Route::post('/', 'store')->name('store');
    Route::get('/{run}', 'show')->name('show');
    Route::delete('/{run}', 'destroy')->name('destroy');
    Route::put('/{run}/lines/{line}', 'updateLine')->name('lines.update');
    Route::delete('/{run}/lines/{line}', 'destroyLine')->name('lines.destroy');
    Route::get('/{run}/lines/{line}/payslip', 'payslip')->name('payslip');
    Route::post('/{run}/approve', 'approve')->name('approve');
    Route::post('/{run}/pay', 'pay')->name('pay');
});
