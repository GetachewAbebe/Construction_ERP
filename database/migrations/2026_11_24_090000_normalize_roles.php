<?php

declare(strict_types=1);

use App\Models\User;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\PermissionRegistrar;

/**
 * One canonical set of roles (App\Enums\UserRole), used by Spatie as the single source of
 * truth for authorization.
 *
 * Older environments hold the same role under several names ("Financial Manager",
 * "FinancialManager", "Admin", "Administrator"). This merges every variant into the
 * canonical role, gives users whose only role was the free-text users.role column the
 * matching Spatie role, and rewrites users.role to the canonical value (it remains a
 * display copy only).
 */
return new class extends Migration
{
    /** Normalised (lower-case, no spaces) variant => canonical role name. */
    private const ALIASES = [
        'administrator' => 'Administrator',
        'admin' => 'Administrator',
        'superadmin' => 'Administrator',
        'financialmanager' => 'FinancialManager',
        'financemanager' => 'FinancialManager',
        'finance' => 'FinancialManager',
        'inventorymanager' => 'InventoryManager',
        'inventory' => 'InventoryManager',
        'storekeeper' => 'InventoryManager',
        'humanresourcemanager' => 'HumanResourceManager',
        'hrmanager' => 'HumanResourceManager',
        'hr' => 'HumanResourceManager',
        'humanresource' => 'HumanResourceManager',
        'humanresources' => 'HumanResourceManager',
    ];

    public function up(): void
    {
        $tables = config('permission.table_names');
        $modelKey = config('permission.column_names.model_morph_key', 'model_id');
        $userMorph = (new User)->getMorphClass();
        $now = now();

        DB::transaction(function () use ($tables, $modelKey, $userMorph, $now) {
            // 1. Canonical roles exist.
            $canonicalIds = [];
            foreach (array_unique(self::ALIASES) as $name) {
                $id = DB::table($tables['roles'])->where('name', $name)->where('guard_name', 'web')->value('id')
                    ?? DB::table($tables['roles'])->insertGetId(['name' => $name, 'guard_name' => 'web', 'created_at' => $now, 'updated_at' => $now]);
                $canonicalIds[$name] = (int) $id;
            }

            // 2. Merge each variant role into its canonical role.
            foreach (DB::table($tables['roles'])->get() as $role) {
                $canonical = self::ALIASES[$this->key($role->name)] ?? null;
                if ($canonical === null || (int) $role->id === $canonicalIds[$canonical]) {
                    continue;
                }
                $target = $canonicalIds[$canonical];

                foreach (DB::table($tables['model_has_roles'])->where('role_id', $role->id)->get() as $link) {
                    DB::table($tables['model_has_roles'])->insertOrIgnore([
                        'role_id' => $target, 'model_type' => $link->model_type, $modelKey => $link->{$modelKey},
                    ]);
                }
                foreach (DB::table($tables['role_has_permissions'])->where('role_id', $role->id)->get() as $perm) {
                    DB::table($tables['role_has_permissions'])->insertOrIgnore(['role_id' => $target, 'permission_id' => $perm->permission_id]);
                }
                DB::table($tables['model_has_roles'])->where('role_id', $role->id)->delete();
                DB::table($tables['role_has_permissions'])->where('role_id', $role->id)->delete();
                DB::table($tables['roles'])->where('id', $role->id)->delete();
            }

            // 3. users.role becomes the canonical value; users with only the column get the Spatie role.
            foreach (DB::table('users')->select('id', 'role')->get() as $user) {
                $canonical = self::ALIASES[$this->key((string) $user->role)] ?? null;
                if ($canonical === null) {
                    continue;
                }
                DB::table('users')->where('id', $user->id)->update(['role' => $canonical]);
                DB::table($tables['model_has_roles'])->insertOrIgnore([
                    'role_id' => $canonicalIds[$canonical], 'model_type' => $userMorph, $modelKey => $user->id,
                ]);
            }
        });

        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }

    public function down(): void
    {
        // Irreversible data normalisation: the merged variants carried no distinct meaning.
    }

    private function key(string $name): string
    {
        return strtolower((string) preg_replace('/[^a-z]/i', '', $name));
    }
};
