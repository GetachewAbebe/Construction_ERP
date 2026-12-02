<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\FiscalPeriodStatus;
use DateTimeInterface;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $name
 * @property Carbon $start_date
 * @property Carbon $end_date
 * @property FiscalPeriodStatus $status
 * @property int|null $closed_by
 * @property Carbon|null $closed_at
 */
class FiscalPeriod extends Model
{
    protected $fillable = ['name', 'start_date', 'end_date', 'status', 'closed_by', 'closed_at'];

    protected $casts = [
        'status' => FiscalPeriodStatus::class,
        'start_date' => 'date',
        'end_date' => 'date',
        'closed_at' => 'datetime',
    ];

    public function isClosed(): bool
    {
        return $this->status === FiscalPeriodStatus::Closed;
    }

    /**
     * First day of the financial year containing $date (config ledger.fiscal_year_start, MM-DD).
     */
    public static function yearStart(DateTimeInterface|string|null $date = null): Carbon
    {
        $day = Carbon::parse($date ?? now())->startOfDay();
        [$month, $dayOfMonth] = array_map('intval', explode('-', (string) config('ledger.fiscal_year_start', '07-08')));
        $start = $day->copy()->setDate($day->year, $month, $dayOfMonth);

        return $start->gt($day) ? $start->subYearNoOverflow() : $start;
    }

    /**
     * The period covering $date, created as an open calendar month if none exists yet.
     */
    public static function forDate(DateTimeInterface|string $date): self
    {
        $day = Carbon::parse($date)->startOfDay();

        $existing = self::whereDate('start_date', '<=', $day)->whereDate('end_date', '>=', $day)->first();
        if ($existing) {
            return $existing;
        }

        return self::firstOrCreate(
            ['name' => $day->format('Y-m')],
            [
                'start_date' => $day->copy()->startOfMonth()->toDateString(),
                'end_date' => $day->copy()->endOfMonth()->toDateString(),
                'status' => FiscalPeriodStatus::Open,
            ]
        );
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function closer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'closed_by');
    }

    /**
     * @return HasMany<JournalEntry, $this>
     */
    public function entries(): HasMany
    {
        return $this->hasMany(JournalEntry::class);
    }
}
