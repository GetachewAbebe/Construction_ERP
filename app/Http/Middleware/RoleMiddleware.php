<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RoleMiddleware
{
    /**
     * Allow the request when the user holds any of the given Spatie roles.
     *
     * Usage: ->middleware('role:Administrator,FinancialManager')
     * Role names are the values of App\Enums\UserRole.
     */
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        /** @var User|null $user */
        $user = $request->user();

        if ($user === null || ! $user->hasAnyRole($roles)) {
            abort(403, 'You do not have access to this page.');
        }

        return $next($request);
    }
}
