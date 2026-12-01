<?php

declare(strict_types=1);

namespace Tests\Feature\Auth;

use App\Models\ActivityLog;
use App\Models\Employee;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AccountStatusTest extends TestCase
{
    use RefreshDatabase;

    private function user(string $role = 'FinancialManager', string $status = 'Active'): User
    {
        $user = User::factory()->create(['status' => $status]);
        $user->assignRole($role);

        return $user;
    }

    /**
     * @return array<string, string|null>
     */
    private function form(User $user, string $role, ?string $status = 'Active'): array
    {
        return ['name' => "{$user->first_name} {$user->last_name}", 'email' => $user->email, 'role' => $role, 'status' => $status];
    }

    public function test_inactive_and_suspended_users_cannot_sign_in(): void
    {
        foreach (['Inactive', 'Suspended'] as $status) {
            $user = $this->user(status: $status);

            $this->post('/', ['email' => $user->email, 'password' => 'password'])->assertSessionHasErrors('email');
            $this->assertGuest();
            $this->postJson('/api/login', ['email' => $user->email, 'password' => 'password'])->assertForbidden();
            $this->assertSame(0, $user->tokens()->count());
        }
    }

    public function test_deactivating_a_user_ends_their_session_and_tokens(): void
    {
        $user = $this->user();
        $this->actingAs($user)->get('/finance')->assertOk();
        $token = $user->createToken('phone')->plainTextToken;

        $user->update(['status' => 'Suspended']);

        $this->get('/finance')->assertRedirect(route('home'));
        $this->assertGuest('web');
        $this->app['auth']->forgetGuards();
        $this->withToken($token)->getJson('/api/me')->assertForbidden();
    }

    public function test_a_user_without_a_role_cannot_sign_in(): void
    {
        $user = User::factory()->create();

        $this->post('/', ['email' => $user->email, 'password' => 'password'])->assertForbidden();
        $this->assertGuest();
    }

    public function test_the_last_active_administrator_cannot_be_removed(): void
    {
        $admin = $this->user('Administrator');
        $this->user('Administrator', 'Inactive');
        $this->actingAs($admin);

        $this->put(route('admin.users.update', $admin), $this->form($admin, 'FinancialManager'))->assertSessionHas('error');
        $this->put(route('admin.users.update', $admin), $this->form($admin, 'Administrator', 'Suspended'))->assertSessionHas('error');
        $this->delete(route('admin.users.destroy', $admin))->assertSessionHas('error');
        $this->assertTrue($admin->refresh()->isActive());
        $this->assertTrue($admin->hasRole('Administrator'));

        $second = $this->user('Administrator');
        $this->put(route('admin.users.update', $second), $this->form($second, 'FinancialManager'))->assertSessionHasNoErrors();
        $this->assertTrue($second->refresh()->hasRole('FinancialManager'));
    }

    public function test_editing_a_user_without_a_status_keeps_the_current_one(): void
    {
        $user = $this->user(status: 'Suspended');

        $this->actingAs($this->user('Administrator'))->put(route('admin.users.update', $user), $this->form($user, 'FinancialManager', null))->assertSessionHasNoErrors();

        $this->assertSame('Suspended', $user->refresh()->status);
    }

    public function test_creating_a_login_for_an_employee_keeps_their_salary_and_hire_date(): void
    {
        $employee = Employee::create(['first_name' => 'Abebe', 'last_name' => 'Kebede', 'email' => 'Abebe@Example.com', 'hire_date' => '2020-05-01', 'status' => 'Active', 'salary' => 18_000, 'phone' => '0911']);

        $this->actingAs($this->user('Administrator'))->post(route('admin.users.store'), [
            'name' => 'Abebe Kebede', 'email' => 'abebe@example.com', 'password' => 'Str0ng-pass', 'role' => 'FinancialManager',
        ])->assertSessionHasNoErrors();

        $employee->refresh();
        $this->assertSame(1, Employee::count());
        $this->assertNotNull($employee->user_id);
        $this->assertEquals(18_000, (float) $employee->salary);
        $this->assertSame('2020-05-01', substr((string) $employee->getRawOriginal('hire_date'), 0, 10));
        $this->assertSame('0911', $employee->phone);
    }

    public function test_passwords_never_reach_the_activity_log(): void
    {
        $user = $this->user();
        $user->update(['password' => Hash::make('New-password-1'), 'position' => 'Cashier']);

        $log = ActivityLog::where('model_type', User::class)->where('action', 'updated')->latest('id')->firstOrFail();
        /** @var array{before: array<string, mixed>, after: array<string, mixed>} $changes */
        $changes = $log->changes;
        $this->assertSame('[hidden]', $changes['after']['password']);
        $this->assertSame('[hidden]', $changes['before']['password']);
        $this->assertSame('Cashier', $changes['after']['position']);
    }

    public function test_the_migration_removes_credentials_already_logged(): void
    {
        $id = DB::table('activity_logs')->insertGetId(['action' => 'updated', 'model_type' => User::class, 'model_id' => 1, 'changes' => json_encode(['before' => ['password' => 'old-hash', 'phone' => '1'], 'after' => ['password' => 'new-hash', 'remember_token' => 'tok', 'phone' => '2']]), 'created_at' => now(), 'updated_at' => now()]);

        (require database_path('migrations/2026_11_24_110000_remove_credentials_from_activity_logs.php'))->up();

        $stored = (string) DB::table('activity_logs')->where('id', $id)->value('changes');
        foreach (['old-hash', 'new-hash', 'tok"'] as $secret) {
            $this->assertStringNotContainsString($secret, $stored);
        }
        $this->assertSame('2', json_decode($stored, true)['after']['phone']);
    }

    public function test_profile_pictures_need_a_login(): void
    {
        Storage::fake('local');
        Storage::fake('public');

        $this->get('/profile-picture/employees/a.jpg')->assertRedirect();
        $this->actingAs($this->user())->get('/profile-picture/../../.env')->assertNotFound();

        $admin = $this->user('Administrator');
        $pngBytes = (string) base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', true);
        $this->actingAs($admin)->post(route('hr.employees.store'), [
            'first_name' => 'Test',
            'last_name' => 'Photo',
            'email' => 'photo@example.com',
            'hire_date' => now()->toDateString(),
            'status' => 'Active',
            'profile_picture' => UploadedFile::fake()->createWithContent('avatar.png', $pngBytes),
        ])->assertSessionHasNoErrors();

        $employee = Employee::where('email', 'photo@example.com')->firstOrFail();
        $this->assertNotNull($employee->profile_picture);
        Storage::disk('local')->assertExists($employee->profile_picture);
        Storage::disk('public')->assertMissing($employee->profile_picture);
        $this->assertStringContainsString('/profile-picture/', (string) $employee->profile_picture_url);
    }
}
