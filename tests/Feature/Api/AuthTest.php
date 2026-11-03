<?php

declare(strict_types=1);

namespace Tests\Feature\Api;

use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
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
        \Illuminate\Support\Facades\Auth::forgetGuards();

        $revokedResponse = $this->withHeader('Authorization', 'Bearer '.$token)
            ->getJson('/api/me');

        $revokedResponse->assertStatus(401);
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
}
