<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

/** Sends a user to the version of a page that belongs to their role's area. */
class UserAreaController extends Controller
{
    public function dashboard(Request $request): RedirectResponse
    {
        return redirect()->route($this->user($request)->getDashboardRouteName());
    }

    public function profile(Request $request): RedirectResponse
    {
        return redirect()->route($this->user($request)->getProfileRouteName('show'));
    }

    public function notifications(Request $request): RedirectResponse
    {
        $area = $this->user($request)->area();

        return redirect()->route($area !== null ? "{$area}.notifications" : 'home');
    }

    private function user(Request $request): User
    {
        /** @var User */
        return $request->user();
    }
}
