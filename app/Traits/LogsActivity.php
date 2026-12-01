<?php

declare(strict_types=1);

namespace App\Traits;

use App\Models\ActivityLog;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\Auth;

trait LogsActivity
{
    protected static function bootLogsActivity(): void
    {
        static::created(function ($model): void {
            $model->logActivity('created');
        });

        static::updated(function ($model): void {
            $after = $model->getDirty();
            $before = array_intersect_key($model->getOriginal(), $after);
            $model->logActivity('updated', [
                'before' => $model->withoutSecrets($before),
                'after' => $model->withoutSecrets($after),
            ]);
        });

        static::deleted(function ($model): void {
            $model->logActivity('deleted');
        });

        if (in_array(SoftDeletes::class, class_uses_recursive(static::class), true)) {
            static::restored(function ($model): void {
                $model->logActivity('restored');
            });
        }
    }

    /**
     * @param  array<string, mixed>|null  $changes
     */
    protected function logActivity(string $action, ?array $changes = null): void
    {
        ActivityLog::create([
            'user_id' => Auth::id(),
            'action' => $action,
            'model_type' => static::class,
            'model_id' => $this->getKey(),
            'changes' => $changes,
            'ip_address' => request()->ip(),
            'user_agent' => request()->userAgent(),
        ]);
    }

    /**
     * Hidden attributes (passwords, tokens) are logged as changed, never with their value.
     *
     * @param  array<string, mixed>  $values
     * @return array<string, mixed>
     */
    protected function withoutSecrets(array $values): array
    {
        foreach (array_intersect(array_keys($values), $this->getHidden()) as $field) {
            $values[$field] = '[hidden]';
        }

        return $values;
    }
}
