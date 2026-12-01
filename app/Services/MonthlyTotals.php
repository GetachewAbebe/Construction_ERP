<?php

declare(strict_types=1);

namespace App\Services;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/** Amounts per month over the last six months, for dashboard charts. */
class MonthlyTotals
{
    private const MONTHS = 6;

    /**
     * Totals keyed by "YYYY-MM". Months without a record are missing.
     *
     * @param  Builder<covariant Model>  $query
     * @return array<string, float>
     */
    public function of(Builder $query, string $dateColumn): array
    {
        return $query->where($dateColumn, '>=', self::months()[0])
            ->selectRaw("to_char({$dateColumn}, 'YYYY-MM') AS month, SUM(amount) AS total")
            ->groupBy('month')
            ->pluck('total', 'month')
            ->map(fn (mixed $total): float => (float) $total)
            ->all();
    }

    /**
     * First day of each month, oldest first.
     *
     * @return non-empty-list<Carbon>
     */
    public static function months(): array
    {
        return array_map(fn (int $back): Carbon => now()->startOfMonth()->subMonths($back), range(self::MONTHS - 1, 0));
    }
}
