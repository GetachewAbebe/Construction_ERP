<?php

declare(strict_types=1);

use App\Http\Middleware\Authenticate;
use App\Http\Middleware\EnsureAccountIsActive;
use App\Http\Middleware\HandleInertiaRequests;
use App\Http\Middleware\PreventBackHistory;
use App\Http\Middleware\RedirectIfAuthenticated;
use App\Http\Middleware\RoleMiddleware;
use App\Http\Middleware\SecurityHeaders;
use App\Services\Approvals\ApprovalException;
use App\Services\Approvals\ApprovalRules;
use App\Services\Ledger\LedgerException;
use App\Services\StockException;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        then: function (): void {
            Route::middleware('throttle:60,1')->group(__DIR__.'/../routes/health.php');
        },
    )
    ->withMiddleware(function (Middleware $middleware) {
        $middleware->web(append: [
            EnsureAccountIsActive::class,
            SecurityHeaders::class,
            HandleInertiaRequests::class,
        ]);

        $middleware->api(append: [
            SecurityHeaders::class,
        ]);
        /**
         * Global middleware (runs on every request)
         *
         * If you have any global middleware, you can register them like:
         *
         * $middleware->use([
         *     // \App\Http\Middleware\SomeGlobalMiddleware::class,
         * ]);
         */

        /**
         * Route middleware aliases
         *
         * These names are used in your routes:
         *   ->middleware('auth')
         *   ->middleware('guest')
         *   ->middleware('role:Administrator')
         */
        $middleware->alias([
            'auth' => Authenticate::class,
            'guest' => RedirectIfAuthenticated::class,
            'role' => RoleMiddleware::class,
            'prevent-back-history' => PreventBackHistory::class,

            // You can add more aliases here later if needed, e.g.:
            // 'throttle' => \Illuminate\Routing\Middleware\ThrottleRequests::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions) {
        // A policy refused an approval: handle it like any other refused business action.
        $exceptions->map(fn (AuthorizationException $e) => $e->response()?->code() === ApprovalRules::REFUSED
            ? new ApprovalException($e->getMessage(), previous: $e)
            : $e);

        // Policy refusals (approval rules, closed period, unbalanced posting, ...) roll
        // back the business action; show the reason instead of a 500 page.
        $exceptions->render(function (ApprovalException $e, Request $request) {
            if ($request->expectsJson()) {
                return response()->json(['message' => $e->getMessage()], 403);
            }

            return back()->with('error', $e->getMessage());
        });

        $exceptions->render(function (StockException $e, Request $request) {
            if ($request->expectsJson()) {
                return response()->json(['message' => $e->getMessage()], 422);
            }

            return back()->withInput()->with('error', $e->getMessage());
        });

        $exceptions->render(function (LedgerException $e, Request $request) {
            if ($request->expectsJson()) {
                return response()->json(['message' => $e->getMessage()], 422);
            }

            return back()->withInput()->with('error', $e->getMessage());
        });
    })
    // 🔥 THIS IS THE IMPORTANT PART: without this, you return ApplicationBuilder
    ->create();
