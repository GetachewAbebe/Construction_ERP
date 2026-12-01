<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class RoleLookupTest extends TestCase
{
    use RefreshDatabase;

    public function test_canonical_roles_exist_and_drive_the_user_area(): void
    {
        foreach (UserRole::values() as $role) {
            $this->assertNotNull(Role::where('name', $role)->first(), "Role {$role} is created by migration.");
        }

        $user = User::factory()->create();
        $user->assignRole(UserRole::FinancialManager->value);

        $this->assertSame(UserRole::FinancialManager, $user->primaryRole());
        $this->assertSame('finance', $user->area());
        $this->assertSame('finance.dashboard', $user->getDashboardRouteName());
        $this->assertSame([$user->id], User::withAnyRole([UserRole::FinancialManager->value])->pluck('id')->all());
        $this->assertCount(0, User::withAnyRole(['NoSuchRole']), 'Unknown role names return nobody instead of throwing.');
    }

    public function test_user_without_a_known_role_has_no_area(): void
    {
        $user = User::factory()->create(['role' => 'FinancialManager']); // column alone grants nothing

        $this->assertNull($user->area());
        $this->assertSame('home', $user->getDashboardRouteName());
    }

    public function test_normalisation_migration_merges_role_variants(): void
    {
        // Simulate an older environment: spaced role names and column-only users.
        $spaced = Role::create(['name' => 'Financial Manager', 'guard_name' => 'web']);
        $legacyRoleUser = User::factory()->create(['role' => 'Financial Manager']);
        $legacyRoleUser->assignRole($spaced);
        $columnOnlyUser = User::factory()->create(['role' => 'Admin']);

        $migration = require database_path('migrations/2026_11_24_090000_normalize_roles.php');
        $migration->up();

        $this->assertNull(Role::where('name', 'Financial Manager')->first(), 'Variant role is merged away.');
        $this->assertTrue($legacyRoleUser->fresh()?->hasRole('FinancialManager'));
        $this->assertSame('FinancialManager', DB::table('users')->where('id', $legacyRoleUser->id)->value('role'));
        $this->assertTrue($columnOnlyUser->fresh()?->hasRole('Administrator'), 'Users with only the column get the Spatie role.');
    }
}
