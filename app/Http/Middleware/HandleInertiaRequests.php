<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Services\Approvals\ApprovalQueue;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    public function __construct(private readonly ApprovalQueue $queue) {}

    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();

        return [
            ...parent::share($request),
            'auth' => [
                'user' => $user ? [
                    'id' => $user->id,
                    'name' => $user->name,
                    'first_name' => $user->first_name,
                    'last_name' => $user->last_name,
                    'email' => $user->email,
                    'role' => $user->role,
                    'roles' => $user->getRoleNames(),
                    'dashboardRoute' => $user->getDashboardRouteName(),
                    // admin | hr | inventory | finance, from Spatie roles (drives the menus)
                    'area' => $user->area(),
                    'roleLabel' => $user->primaryRole()?->label(),
                ] : null,
            ],
            'counts' => fn () => $user ? [
                'approvals' => Cache::remember("approvals.{$user->id}", 30, fn (): int => array_sum(array_column($this->queue->for($user), 'count'))),
                'unreadNotifications' => $user->unreadNotifications()->count(),
            ] : null,
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
                'status' => fn () => $request->session()->get('status'),
                'message' => fn () => $request->session()->get('message'),
            ],
        ];
    }
}
