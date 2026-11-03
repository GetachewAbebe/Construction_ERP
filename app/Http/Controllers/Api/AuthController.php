<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    /**
     * Authenticate user via API with rate-limiting and role-scoped Sanctum tokens.
     */
    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
            'device_name' => ['nullable', 'string', 'max:255'],
        ]);

        $throttleKey = Str::transliterate(Str::lower($credentials['email']).'|'.$request->ip());

        // Max 5 login attempts per minute
        if (RateLimiter::tooManyAttempts($throttleKey, 5)) {
            $seconds = RateLimiter::availableIn($throttleKey);

            return response()->json([
                'message' => 'Too many login attempts. Please try again in '.$seconds.' seconds.',
                'retry_after' => $seconds,
            ], 429);
        }

        if (! Auth::attempt(['email' => $credentials['email'], 'password' => $credentials['password']])) {
            RateLimiter::hit($throttleKey, 60);

            return response()->json([
                'message' => 'Invalid corporate credentials.',
            ], 401);
        }

        RateLimiter::clear($throttleKey);

        /** @var User $user */
        $user = Auth::user();

        // Check if user account is soft-deleted or inactive
        if (method_exists($user, 'trashed') && $user->trashed()) {
            return response()->json([
                'message' => 'This account has been deactivated. Contact your administrator.',
            ], 403);
        }

        // Determine granular Sanctum token abilities based on role
        $abilities = $this->resolveTokenAbilities($user);
        $deviceName = $credentials['device_name'] ?? 'api-client-'.now()->format('Y-m-d');

        $token = $user->createToken($deviceName, $abilities)->plainTextToken;

        return response()->json([
            'token' => $token,
            'token_type' => 'Bearer',
            'abilities' => $abilities,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'first_name' => $user->first_name,
                'last_name' => $user->last_name,
                'email' => $user->email,
                'role' => $user->role,
                'roles' => $user->getRoleNames(),
                'permissions' => $user->getAllPermissions()->pluck('name'),
                'dashboardRoute' => $user->getDashboardRouteName(),
            ],
        ]);
    }

    /**
     * Return authenticated user profile and token information.
     */
    public function me(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        return response()->json([
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'first_name' => $user->first_name,
                'last_name' => $user->last_name,
                'email' => $user->email,
                'role' => $user->role,
                'roles' => $user->getRoleNames(),
                'permissions' => $user->getAllPermissions()->pluck('name'),
                'employee' => $user->employee ? [
                    'id' => $user->employee->id,
                    'department' => $user->employee->department?->name,
                    'position' => $user->employee->position?->title,
                    'phone' => $user->employee->phone,
                    'status' => $user->employee->status,
                ] : null,
            ],
            'current_token' => [
                'name' => $user->currentAccessToken()?->name,
                'abilities' => $user->currentAccessToken()?->abilities ?? [],
                'last_used_at' => $user->currentAccessToken()?->last_used_at,
            ],
        ]);
    }

    /**
     * Revoke access token (single device by default, or all devices if requested).
     */
    public function logout(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if ($request->boolean('all_devices')) {
            $user->tokens()->delete();

            return response()->json([
                'message' => 'Successfully logged out from all devices.',
            ]);
        }

        // Revoke only the current device's token
        $user->currentAccessToken()?->delete();

        return response()->json([
            'message' => 'Successfully logged out from this device.',
        ]);
    }

    /**
     * Assign scoped Sanctum abilities based on user authorization level.
     *
     * @return array<string>
     */
    private function resolveTokenAbilities(User $user): array
    {
        $role = strtolower((string) ($user->role ?? ''));

        if (str_contains($role, 'admin')) {
            return ['*'];
        }

        $abilities = ['profile:read'];

        if (str_contains($role, 'financ')) {
            $abilities = array_merge($abilities, [
                'finance:read',
                'finance:write',
                'expenses:read',
                'expenses:write',
                'projects:read',
                'reports:read',
            ]);
        }

        if (str_contains($role, 'hr') || str_contains($role, 'human')) {
            $abilities = array_merge($abilities, [
                'hr:read',
                'hr:write',
                'employees:read',
                'attendance:read',
                'attendance:write',
                'leaves:read',
                'labor:read',
            ]);
        }

        if (str_contains($role, 'inventory')) {
            $abilities = array_merge($abilities, [
                'inventory:read',
                'inventory:write',
                'items:read',
                'items:write',
                'loans:read',
                'loans:write',
                'equipment:read',
                'procurement:read',
            ]);
        }

        return array_values(array_unique($abilities));
    }
}

