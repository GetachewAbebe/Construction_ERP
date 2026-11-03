<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

class RolePermissionController extends Controller
{
    public function index(): InertiaResponse
    {
        $roles = Role::with('permissions')->get();
        $permissions = Permission::all()->groupBy(function ($permission) {
            // Group permissions by module (e.g., 'user.create' -> 'user')
            $parts = explode('.', (string) $permission->name);

            return $parts[0] !== '' ? $parts[0] : 'general';
        });

        return Inertia::render('Admin/Roles/Index', compact('roles', 'permissions'));
    }

    public function create(): InertiaResponse
    {
        $permissions = Permission::all()->groupBy(function ($permission) {
            $parts = explode('.', (string) $permission->name);

            return $parts[0] !== '' ? $parts[0] : 'general';
        });

        return Inertia::render('Admin/Roles/Create', compact('permissions'));
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255|unique:roles,name',
            'display_name' => 'nullable|string|max:255',
            'description' => 'nullable|string|max:500',
            'permissions' => 'nullable|array',
            'permissions.*' => 'exists:permissions,id',
        ]);

        $role = Role::create([
            'name' => $validated['name'],
            'guard_name' => 'web',
        ]);

        if (! empty($validated['permissions'])) {
            $role->syncPermissions($validated['permissions']);
        }

        return redirect()->route('admin.roles.index')
            ->with('success', "Authorization tier '{$validated['name']}' successfully provisioned with designated access privileges.");
    }

    public function edit(Role $role): InertiaResponse
    {
        $permissions = Permission::all()->groupBy(function ($permission) {
            $parts = explode('.', (string) $permission->name);

            return $parts[0] !== '' ? $parts[0] : 'general';
        });

        $rolePermissions = $role->permissions()->pluck('id')->toArray();

        return Inertia::render('Admin/Roles/Edit', compact('role', 'permissions', 'rolePermissions'));
    }

    public function update(Request $request, Role $role): RedirectResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255|unique:roles,name,'.$role->id,
            'display_name' => 'nullable|string|max:255',
            'description' => 'nullable|string|max:500',
            'permissions' => 'nullable|array',
            'permissions.*' => 'exists:permissions,id',
        ]);

        $role->update([
            'name' => $validated['name'],
        ]);

        $role->syncPermissions($validated['permissions'] ?? []);

        return redirect()->route('admin.roles.index')
            ->with('success', "Authorization tier '{$validated['name']}' successfully reconfigured with updated access matrix.");
    }

    public function destroy(Role $role): RedirectResponse
    {
        // Prevent deletion of core system roles
        $protectedRoles = ['Administrator', 'HumanResourceManager', 'InventoryManager', 'FinancialManager'];

        if (in_array($role->name, $protectedRoles)) {
            return back()->with('error', 'Critical Error: Core system roles are protected and cannot be expunged from the authorization matrix.');
        }

        $roleName = $role->name;
        $role->delete();

        return redirect()->route('admin.roles.index')
            ->with('success', "Authorization tier '{$roleName}' has been successfully removed from the access control system.");
    }

    public function permissions(): InertiaResponse
    {
        $permissions = Permission::all()->groupBy(function ($permission) {
            $parts = explode('.', (string) $permission->name);

            return $parts[0] !== '' ? $parts[0] : 'general';
        });

        return Inertia::render('Admin/Roles/Permissions', compact('permissions'));
    }

    public function storePermission(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255|unique:permissions,name',
            'display_name' => 'nullable|string|max:255',
            'description' => 'nullable|string|max:500',
        ]);

        Permission::create([
            'name' => $validated['name'],
            'guard_name' => 'web',
        ]);

        return redirect()->route('admin.roles.permissions')
            ->with('success', "Access privilege '{$validated['name']}' successfully registered in the permission registry.");
    }

    public function destroyPermission(Permission $permission): RedirectResponse
    {
        $permissionName = $permission->name;
        $permission->delete();

        return redirect()->route('admin.roles.permissions')
            ->with('success', "Access privilege '{$permissionName}' has been expunged from the permission registry.");
    }
}
