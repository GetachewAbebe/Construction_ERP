<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RoleMiddleware
{
    /**
     * Usage in routes:
     *  ->middleware('role:Administrator')
     *  ->middleware('role:Administrator,HumanResourceManager')
     */
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        /** @var \App\Models\User|null $user */
        $user = $request->user();

        if (! $user) {
            abort(403, 'Unauthorized.');
        }

        // 1. Spatie Roles are the primary source of truth
        foreach ($roles as $role) {
            $normalizedUserRole = str_replace(' ', '', strtolower((string) $user->role));
            $normalizedRequiredRole = str_replace(' ', '', strtolower($role));

            // Check Spatie hasRole()
            if ($user->hasRole($role)) {
                return $next($request);
            }

            // Check normalized database column
            if ($normalizedUserRole === $normalizedRequiredRole) {
                return $next($request);
            }

            // Special Case: Admin <-> Administrator mapping
            if (($normalizedRequiredRole === 'administrator' && $normalizedUserRole === 'admin') ||
                ($normalizedRequiredRole === 'admin' && $normalizedUserRole === 'administrator')) {
                return $next($request);
            }
        }

        // 2. Logic to keep the 'role' column in sync with Spatie roles if missing
        if (empty($user->role) && $user->roles->count() > 0) {
            $firstRole = $user->roles->first();
            if ($firstRole && isset($firstRole->name)) {
                $user->role = (string) $firstRole->name;
                $user->save();
            }

            // Re-check after sync
            foreach ($roles as $role) {
                if ($user->role !== null && strtolower((string) $user->role) === str_replace(' ', '', strtolower($role))) {
                    return $next($request);
                }
            }
        }

        // 3. Fallback for Administrator-only routes
        if (count($roles) === 1 && strtolower($roles[0]) === 'administrator') {
            abort(403, 'Only Administrators can access this page.');
        }

        abort(403, 'Access denied. Required roles: '.implode(', ', $roles));
    }
}
