<?php

declare(strict_types=1);

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void {}

    public function boot(): void
    {

        RateLimiter::for('api', function (Request $request) {
            return Limit::perMinute(60)->by($request->user()?->id ?: $request->ip());
        });

        RateLimiter::for('auth', function (Request $request) {
            return Limit::perMinute(5)->by($request->ip());
        });

        RateLimiter::for('system_global', function (Request $request) {
            return Limit::perMinute(100)->by($request->ip());
        });

        Gate::before(function ($user, $ability) {
            return ($user->hasRole('Administrator') || $user->hasRole('Admin')) ? true : null;
        });

        Gate::define('manage-attendance', function ($user) {
            $columnRole = strtolower(trim((string) ($user->role ?? '')));
            return $user->hasRole('HumanResourceManager') ||
                   $user->hasRole('Human Resource Manager') ||
                   str_contains($columnRole, 'hr') ||
                   str_contains($columnRole, 'human');
        });

        Gate::define('view-payroll', function ($user) {
            $columnRole = strtolower(trim((string) ($user->role ?? '')));
            return $user->hasRole('FinancialManager') ||
                   $user->hasRole('Financial Manager') ||
                   $user->hasRole('HumanResourceManager') ||
                   $user->hasRole('Human Resource Manager') ||
                   str_contains($columnRole, 'finance') ||
                   str_contains($columnRole, 'financial') ||
                   str_contains($columnRole, 'hr') ||
                   str_contains($columnRole, 'human');
        });

        \Illuminate\Support\Facades\Event::listen(
            \App\Events\ExpenseApproved::class,
            \App\Listeners\SendExpenseApprovalNotification::class
        );

        \Illuminate\Support\Facades\Event::listen(
            \App\Events\ExpenseRejected::class,
            \App\Listeners\SendExpenseApprovalNotification::class
        );

        \Illuminate\Support\Facades\Event::listen(
            \App\Events\InventoryLoanApproved::class,
            \App\Listeners\ProcessInventoryLoanStockAdjustment::class
        );
    }
}
