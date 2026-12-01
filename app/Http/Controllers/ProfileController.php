<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Requests\ProfileUpdateRequest;
use App\Models\Employee;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    /**
     * Show the authenticated user's profile overview.
     */
    public function show(): Response
    {
        $user = Auth::user();
        if (! $user instanceof User) {
            abort(401);
        }
        $user->loadMissing(['employee', 'roles']);

        $userData = [
            'id' => $user->id,
            'name' => $user->name,
            'first_name' => $user->first_name,
            'middle_name' => $user->middle_name,
            'last_name' => $user->last_name,
            'email' => $user->email,
            'phone_number' => $user->phone_number,
            'role' => $user->role ?? ($user->getRoleNames()->first() ?? 'Administrator'),
            'roles' => $user->getRoleNames(),
            'position' => $user->position ?? ($user->employee->position ?? 'Authorized Personnel'),
            'department' => $user->department ?? ($user->employee->department ?? 'Operations'),
            'status' => $user->status ?? 'Active',
            'created_at' => $user->created_at ? $user->created_at->format('M d, Y') : null,
            'responsibilities' => $user->primaryRole()?->responsibilities() ?? [],
            'employee' => $user->employee ? [
                'id' => $user->employee->id,
                'first_name' => $user->employee->first_name,
                'last_name' => $user->employee->last_name,
                'department' => $user->employee->department,
                'position' => $user->employee->position,
                'hire_date' => $user->employee->hire_date ? Carbon::parse($user->employee->hire_date)->format('M d, Y') : null,
                'profile_picture' => $user->employee->profile_picture,
                'profile_picture_url' => $user->employee->profile_picture_url,
            ] : null,
            'profile_picture_url' => $user->employee?->profile_picture_url,
        ];

        return Inertia::render('Profile/Show', [
            'user' => $userData,
            'status' => session('status'),
        ]);
    }

    /**
     * Show the profile edit form.
     */
    public function edit(): Response
    {
        $user = Auth::user();
        if (! $user instanceof User) {
            abort(401);
        }
        $user->loadMissing(['employee', 'roles']);

        $userData = [
            'id' => $user->id,
            'name' => $user->name,
            'first_name' => $user->first_name,
            'middle_name' => $user->middle_name,
            'last_name' => $user->last_name,
            'email' => $user->email,
            'phone_number' => $user->phone_number,
            'role' => $user->role ?? ($user->getRoleNames()->first() ?? 'Administrator'),
            'roles' => $user->getRoleNames(),
            'position' => $user->position,
            'department' => $user->department,
            'status' => $user->status ?? 'Active',
            'employee' => $user->employee ? [
                'id' => $user->employee->id,
                'profile_picture_url' => $user->employee->profile_picture_url,
            ] : null,
            'profile_picture_url' => $user->employee?->profile_picture_url,
        ];

        return Inertia::render('Profile/Edit', [
            'user' => $userData,
            'status' => session('status'),
        ]);
    }

    /**
     * Update the authenticated user's profile.
     */
    public function update(ProfileUpdateRequest $request): RedirectResponse
    {
        $user = Auth::user();
        if (! $user instanceof User) {
            abort(401);
        }

        // Handle Name Parts
        $parts = explode(' ', trim((string) $request->name));
        $user->first_name = (string) array_shift($parts);
        $user->last_name = array_pop($parts) ?: '';
        $user->middle_name = implode(' ', $parts);

        $user->email = (string) $request->email;
        $user->phone_number = $request->phone_number ? (string) $request->phone_number : null;

        if ($request->filled('password')) {
            $user->password = Hash::make((string) $request->password);
        }

        $user->save();

        // Unified Identity Synchronization (Ensure link exists)
        $employee = $user->employee;

        // Auto-repair link if it's missing (e.g. from legacy import or case mismatch)
        if (! $employee) {
            $employee = Employee::where('email', $user->email)->first();
            if ($employee) {
                $employee->update(['user_id' => $user->id]);
            }
        }

        // Handle Profile Picture
        if ($request->hasFile('profile_picture')) {
            if ($employee) {
                // Delete old picture if it exists
                if ($employee->profile_picture && Storage::disk('public')->exists($employee->profile_picture)) {
                    Storage::disk('public')->delete($employee->profile_picture);
                }

                $uploaded = $request->file('profile_picture');
                if ($uploaded) {
                    $path = $uploaded->store('employees', 'public');
                    if ($path !== false) {
                        // Ensure forward slashes for cross-platform compatibility
                        $standardPath = str_replace('\\', '/', $path);
                        $employee->update(['profile_picture' => $standardPath]);
                    }
                }
            }
        }

        $targetRoute = $user->getProfileRouteName('show');
        if (! Route::has($targetRoute)) {
            $targetRoute = 'admin.profile.show';
        }

        return redirect()->route($targetRoute)->with('success', 'Profile updated successfully.');
    }
}
