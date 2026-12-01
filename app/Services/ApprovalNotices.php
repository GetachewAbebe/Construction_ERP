<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Notifications\DatabaseNotification;
use Illuminate\Support\Facades\Auth;

/**
 * "A request is waiting for you" notifications: once the request is decided, they are
 * marked as read for everyone who received them.
 */
class ApprovalNotices
{
    public const EXPENSE = ['expense_request', 'expense_id'];

    public const LOAN = ['inventory_request', 'loan_id'];

    public const LEAVE = ['leave_request', 'leave_id'];

    /**
     * @param  array{string, string}  $kind
     */
    public function markDecided(array $kind, Model $request): void
    {
        $this->unread($kind)
            ->whereRaw('data::jsonb ->> ? = ?', [$kind[1], (string) $request->getKey()])
            ->update(['read_at' => now()]);

        $this->forgetLoaded();
    }

    /**
     * @param  array{string, string}  $kind
     * @param  Builder<covariant Model>  $decided
     */
    public function markAllDecided(array $kind, Builder $decided): void
    {
        $this->unread($kind)
            ->whereRaw('data::jsonb ->> ? IN ('.$decided->selectRaw('id::text')->toSql().')', [$kind[1], ...$decided->getBindings()])
            ->update(['read_at' => now()]);

        $this->forgetLoaded();
    }

    /**
     * @param  array{string, string}  $kind
     * @return Builder<DatabaseNotification>
     */
    private function unread(array $kind): Builder
    {
        return DatabaseNotification::query()->whereNull('read_at')->whereRaw('data::jsonb ->> ? = ?', ['type', $kind[0]]);
    }

    private function forgetLoaded(): void
    {
        $user = Auth::user();
        if ($user instanceof User) {
            $user->unsetRelation('unreadNotifications');
        }
    }
}
