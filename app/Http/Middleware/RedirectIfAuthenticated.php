<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RedirectIfAuthenticated
{
    public function handle(Request $request, Closure $next, string ...$guards): Response
    {
        if (auth()->check()) {
            $user = auth()->user();

            $target = route($user instanceof User ? $user->getDashboardRouteName() : 'home');

            return redirect()->intended($target);
        }

        return $next($request);
    }
}
