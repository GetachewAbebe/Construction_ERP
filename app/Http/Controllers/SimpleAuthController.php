<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class SimpleAuthController extends Controller
{
    /**
     * Handle login POST (from "/").
     */
    public function login(Request $request): RedirectResponse
    {
        // Change this to 'username' if you log in with username
        $credentials = $request->validate([
            'email' => ['required', 'string'],
            'password' => ['required', 'string'],
        ]);

        $credentials['email'] = strtolower(trim((string) $credentials['email']));

        if (! Auth::attempt($credentials, $request->boolean('remember'))) {
            \Illuminate\Support\Facades\Log::warning('LOGIN_FAILED', ['email' => $credentials['email']]);

            return back()
                ->withErrors(['email' => 'The provided credentials do not match our records.'])
                ->onlyInput('email');
        }

        $request->session()->regenerate();

        $user = Auth::user();
        if (! $user instanceof User) {
            abort(401);
        }

        // Centralized redirection logic from User model
        $routeName = $user->getDashboardRouteName();

        if ($routeName === 'home') {
            Auth::logout();
            abort(403, "Unknown or unmapped role '{$user->role}'. Please check the user's role in the database.");
        }

        return redirect()->route($routeName);
    }

    /**
     * Handle logout POST.
     */
    public function logout(Request $request): RedirectResponse
    {
        Auth::logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        // Back to "/" (your login page)
        return redirect()->route('home');
    }
}
