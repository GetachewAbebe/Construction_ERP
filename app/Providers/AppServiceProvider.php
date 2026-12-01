<?php

declare(strict_types=1);

namespace App\Providers;

use App\Enums\UserRole;
use App\Events\ExpenseApproved;
use App\Events\ExpenseRejected;
use App\Listeners\SendExpenseApprovalNotification;
use App\Models\User;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Event;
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

        // Public QR checks: enough for scanning on site, too few to walk through document numbers.
        RateLimiter::for('verification', fn (Request $request) => Limit::perMinute(30)->by((string) $request->ip()));

        RateLimiter::for('system_global', function (Request $request) {
            return Limit::perMinute(100)->by($request->ip());
        });

        // Outside production, fail on N+1 queries, unknown attributes and silently dropped fields.
        Model::shouldBeStrict(! $this->app->isProduction());

        // Deliberately no Gate::before for administrators: it would also let them approve
        // their own requests. Each gate and policy names the roles it allows.
        Gate::define('manage-attendance', fn (User $user) => $user->hasAnyRole([
            UserRole::Administrator->value,
            UserRole::HumanResourceManager->value,
        ]));

        Gate::define('view-payroll', fn (User $user) => $user->hasAnyRole([
            UserRole::Administrator->value,
            UserRole::FinancialManager->value,
            UserRole::HumanResourceManager->value,
        ]));

        Event::listen(
            ExpenseApproved::class,
            SendExpenseApprovalNotification::class
        );

        Event::listen(
            ExpenseRejected::class,
            SendExpenseApprovalNotification::class
        );
    }
}
