<?php

declare(strict_types=1);

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;

class LoginController extends Controller
{
    public function login(LoginRequest $request): RedirectResponse
    {
        // Inactive accounts get the same answer as a wrong password, so nothing is revealed.
        $authenticated = Auth::attemptWhen(
            $request->credentials(),
            fn (User $user): bool => $user->isActive(),
            $request->boolean('remember'),
        );

        if (! $authenticated) {
            Log::warning('LOGIN_FAILED', ['email' => $request->credentials()['email'], 'ip' => $request->ip()]);

            return back()
                ->withErrors(['email' => 'The provided credentials do not match our records.'])
                ->onlyInput('email');
        }

        /** @var User $user */
        $user = Auth::user();
        if ($user->area() === null) {
            $this->endSession($request);
            abort(403, 'Your account has no role assigned. Please contact an administrator.');
        }

        $request->session()->regenerate();

        return redirect()->route($user->getDashboardRouteName());
    }

    public function logout(Request $request): RedirectResponse
    {
        $this->endSession($request);

        return redirect()->route('home');
    }

    private function endSession(Request $request): void
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();
    }
}
