<?php

declare(strict_types=1);

namespace Tests\Feature\Api;

use App\Models\Department;
use App\Models\Employee;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use DatabaseTransactions;

    public function test_user_can_login_via_api_and_receive_scoped_token(): void
    {
        $user = User::factory()->create([
            'email' => 'apitest@natanemengineering.com',
            'password' => Hash::make('Secret123!'),
            'role' => 'FinancialManager',
        ]);
        $user->assignRole('FinancialManager'); // abilities come from Spatie roles

        $response = $this->postJson('/api/login', [
            'email' => 'apitest@natanemengineering.com',
            'password' => 'Secret123!',
            'device_name' => 'MobileAppTest',
        ]);

        $response->assertStatus(200)
            ->assertJsonStructure([
                'token',
                'token_type',
                'abilities',
                'user' => ['id', 'email', 'role'],
            ]);

        $this->assertContains('finance:read', $response->json('abilities'));
        $this->assertContains('finance:write', $response->json('abilities'));

        $token = $response->json('token');

        // Test authenticated /api/me
        $meResponse = $this->withHeader('Authorization', 'Bearer '.$token)
            ->getJson('/api/me');

        $meResponse->assertStatus(200)
            ->assertJsonPath('user.email', 'apitest@natanemengineering.com');

        // Test logout revokes current device token
        $logoutResponse = $this->withHeader('Authorization', 'Bearer '.$token)
            ->postJson('/api/logout');

        $logoutResponse->assertStatus(200)
            ->assertJsonPath('message', 'Successfully logged out from this device.');

        // Verify token is revoked statelessly
        $this->flushSession();
        Auth::forgetGuards();

        $revokedResponse = $this->withHeader('Authorization', 'Bearer '.$token)
            ->getJson('/api/me');

        $revokedResponse->assertStatus(401);
    }

    public function test_me_returns_employee_department_and_position(): void
    {
        $user = User::factory()->create([
            'email' => 'staff@natanemengineering.com',
            'password' => Hash::make('Secret123!'),
            'role' => 'FinancialManager',
        ]);
        $user->assignRole('FinancialManager');
        $department = Department::create(['name' => 'Finance']);
        Employee::create([
            'user_id' => $user->id, 'first_name' => 'Sara', 'last_name' => 'Tadesse', 'email' => 'staff@natanemengineering.com',
            'hire_date' => now()->toDateString(), 'status' => 'Active', 'department_id' => $department->id,
        ]);

        $token = $this->postJson('/api/login', ['email' => 'staff@natanemengineering.com', 'password' => 'Secret123!', 'device_name' => 'Phone'])
            ->json('token');

        $this->withHeader('Authorization', 'Bearer '.$token)->getJson('/api/me')
            ->assertOk()
            ->assertJsonPath('user.employee.department', 'Finance')
            ->assertJsonPath('current_token.name', 'Phone');
    }

    public function test_api_login_rejects_invalid_credentials(): void
    {
        $response = $this->postJson('/api/login', [
            'email' => 'nonexistent@natanemengineering.com',
            'password' => 'wrongpass',
        ]);

        $response->assertStatus(401)
            ->assertJsonPath('message', 'Invalid corporate credentials.');
    }

    public function test_security_headers_are_present_in_responses(): void
    {
        $response = $this->get('/');

        $response->assertHeader('X-Frame-Options', 'SAMEORIGIN');
        $response->assertHeader('X-Content-Type-Options', 'nosniff');
        $response->assertHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    }

    public function test_health_endpoint_checks_database_and_sanctum_tokens_expire(): void
    {
        $this->getJson('/up')
            ->assertOk()
            ->assertJsonPath('status', 'up')
            ->assertJsonPath('database', 'ok');

        $this->assertIsInt(config('sanctum.expiration'));
        $this->assertGreaterThan(0, config('sanctum.expiration'));
    }
}
