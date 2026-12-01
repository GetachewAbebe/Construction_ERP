<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\Approvals\ApprovalRules;
use Inertia\Inertia;
use Inertia\Response;

/**
 * What each role can do. Read-only: access is decided by routes, policies and
 * config/approvals.php, so there is nothing to switch on or off here.
 */
class RoleController extends Controller
{
    public function index(ApprovalRules $rules): Response
    {
        return Inertia::render('Admin/Roles/Index', [
            'roles' => array_map(fn (UserRole $role): array => [
                'name' => $role->value,
                'label' => $role->label(),
                'responsibilities' => $role->responsibilities(),
                'approvals' => $rules->authorityOf($role),
                'users' => User::role($role->value)->orderBy('first_name')->get(['id', 'first_name', 'middle_name', 'last_name', 'status'])
                    ->map(fn (User $user): array => ['id' => $user->id, 'name' => $user->name, 'active' => $user->isActive()]),
            ], UserRole::cases()),
            'segregationOfDuties' => (bool) config('approvals.segregation_of_duties', true),
        ]);
    }
}
