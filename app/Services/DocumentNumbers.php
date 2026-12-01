<?php

declare(strict_types=1);

namespace App\Services;

use Illuminate\Support\Facades\DB;

/**
 * Issues document numbers from a per-series counter that is incremented atomically
 * in the database, so concurrent users can never receive the same number.
 *
 * A series is identified by the table and prefix (e.g. purchase_orders + "PO-2026-").
 * The first time a series is used, it continues from the highest number already
 * present in that table, so existing numbering is preserved.
 *
 * Call inside the transaction that inserts the document: if it rolls back, the
 * counter increment rolls back too.
 */
class DocumentNumbers
{
    public static function next(string $table, string $column, string $prefix, int $pad = 4): string
    {
        $series = "{$table}:{$prefix}";
        $now = now();

        $value = DB::table('document_sequences')
            ->where('series', $series)
            ->lockForUpdate()
            ->value('last_value');

        if ($value !== null) {
            $value = (int) $value + 1;
            DB::table('document_sequences')->where('series', $series)->update(['last_value' => $value, 'updated_at' => $now]);
        } else {
            $seed = self::highestExisting($table, $column, $prefix) + 1;
            // Two first-time callers may race here; ON CONFLICT makes the loser take the next value.
            $value = (int) DB::selectOne(
                'INSERT INTO document_sequences (series, last_value, created_at, updated_at) VALUES (?, ?, ?, ?)
                 ON CONFLICT (series) DO UPDATE SET last_value = document_sequences.last_value + 1, updated_at = EXCLUDED.updated_at
                 RETURNING last_value',
                [$series, $seed, $now, $now]
            )->last_value;
        }

        return $prefix.str_pad((string) $value, $pad, '0', STR_PAD_LEFT);
    }

    /**
     * The number the next document will probably get (for display on create forms only).
     */
    public static function peek(string $table, string $column, string $prefix, int $pad = 4): string
    {
        $current = DB::table('document_sequences')->where('series', "{$table}:{$prefix}")->value('last_value');
        $next = $current !== null ? (int) $current + 1 : self::highestExisting($table, $column, $prefix) + 1;

        return $prefix.str_pad((string) $next, $pad, '0', STR_PAD_LEFT);
    }

    private static function highestExisting(string $table, string $column, string $prefix): int
    {
        $max = 0;
        // Includes soft-deleted rows: their numbers must not be re-issued.
        $values = DB::table($table)->where($column, 'like', str_replace(['%', '_'], ['\%', '\_'], $prefix).'%')->pluck($column);
        foreach ($values as $existing) {
            $suffix = substr((string) $existing, strlen($prefix));
            if ($suffix !== '' && ctype_digit($suffix)) {
                $max = max($max, (int) $suffix);
            }
        }

        return $max;
    }
}
