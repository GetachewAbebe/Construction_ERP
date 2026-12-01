<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * The activity log used to record every changed field, including password hashes and
 * login tokens. Remove them; which other fields changed, by whom and when is kept.
 */
return new class extends Migration
{
    private const SECRETS = ['password', 'remember_token'];

    public function up(): void
    {
        DB::table('activity_logs')
            ->where(function ($query): void {
                foreach (self::SECRETS as $field) {
                    $query->orWhereRaw('changes::text LIKE ?', ["%\"{$field}\"%"]);
                }
            })
            ->orderBy('id')
            ->each(function (object $log): void {
                $changes = json_decode((string) $log->changes, true);
                if (! is_array($changes)) {
                    return;
                }

                foreach (['before', 'after'] as $side) {
                    foreach (self::SECRETS as $field) {
                        if (is_array($changes[$side] ?? null) && array_key_exists($field, $changes[$side])) {
                            $changes[$side][$field] = '[hidden]';
                        }
                    }
                }

                DB::table('activity_logs')->where('id', $log->id)->update(['changes' => json_encode($changes)]);
            });
    }

    public function down(): void
    {
        // Removed credentials cannot and must not be restored.
    }
};
