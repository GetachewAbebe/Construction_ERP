<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Enums\UserRole;
use App\Http\Requests\Admin\StoreUserRequest;
use App\Http\Requests\Admin\UpdateUserRequest;
use App\Models\Employee;
use App\Models\User;
use App\Services\Users\UserAccountService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class AdminUserController extends Controller
{
    public function __construct(private readonly UserAccountService $accounts) {}

    /**
     * List users with optional search + pagination.
     */
    public function index(Request $request): Response
    {
        $q = trim((string) $request->input('q', ''));

        $users = User::with(['employee', 'roles'])
            ->when($q !== '', function ($query) use ($q) {
                $query->where(function ($sub) use ($q) {
                    $lowerQ = mb_strtolower($q);
                    $sub->where(DB::raw('LOWER(first_name)'), 'like', "%{$lowerQ}%")
                        ->orWhere(DB::raw('LOWER(middle_name)'), 'like', "%{$lowerQ}%")
                        ->orWhere(DB::raw('LOWER(last_name)'), 'like', "%{$lowerQ}%")
                        ->orWhere(DB::raw('LOWER(email)'), 'like', "%{$lowerQ}%");
                });
            })
            ->orderBy('first_name')
            ->orderBy('last_name')
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Admin/Users/Index', compact('users', 'q'));
    }

    /**
     * Show create form.
     */
    public function create(Request $request): Response
    {
        $roles = UserRole::options();
        $employee = null;
        if ($request->filled('employee_id')) {
            $employee = Employee::find($request->employee_id);
        }

        return Inertia::render('Admin/Users/Create', compact('roles', 'employee'));
    }

    /**
     * Store new user.
     */
    public function store(StoreUserRequest $request): RedirectResponse
    {
        $user = $this->accounts->create($request->payload(), $request->file('profile_picture'));

        return redirect()
            ->route('admin.users.index')
            ->with('success', "User identity for {$user->name} has been successfully established.");
    }

    /**
     * Show a specific user's profile overview (View First).
     */
    public function show(User $user): Response
    {
        $user->load('roles');

        return Inertia::render('Admin/Users/Show', compact('user'));
    }

    /**
     * Show edit form.
     */
    public function edit(User $user): Response
    {
        $roles = UserRole::options();
        $user->load('roles');

        return Inertia::render('Admin/Users/Edit', compact('user', 'roles'));
    }

    /**
     * Update user.
     */
    public function update(UpdateUserRequest $request, User $user): RedirectResponse
    {
        $this->accounts->update($user, $request->payload(), $request->file('profile_picture'));

        return redirect()
            ->route('admin.users.index')
            ->with('success', "Operational credentials for {$user->name} have been updated.");
    }

    /**
     * Delete user safely.
     */
    public function destroy(User $user): RedirectResponse
    {
        /** @var User $actor */
        $actor = Auth::user();
        $name = $user->name;
        $this->accounts->delete($user, $actor);

        return redirect()
            ->route('admin.users.index')
            ->with('success', "Account identity for {$name} has been expunged from active records.");
    }
}
