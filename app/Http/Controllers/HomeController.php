<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class HomeController extends Controller
{
    /**
     * Handle the incoming request.
     */
    public function __invoke(Request $request): Response|RedirectResponse
    {
        /** @var User|null $user */
        $user = Auth::user();

        // If user is already logged in, send them straight to their dashboard
        if ($user && $user->area() !== null) {
            return redirect()->route($user->getDashboardRouteName());
        }

        // Guest: show the React Inertia login form
        return Inertia::render('Auth/Login', [
            'status' => session('status'),
        ]);
    }
}
