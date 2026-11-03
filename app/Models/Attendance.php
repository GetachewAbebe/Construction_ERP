<?php

declare(strict_types=1);

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $employee_id
 * @property \Illuminate\Support\Carbon $date
 * @property string|null $morning_status
 * @property string|null $afternoon_status
 * @property float|null $total_credit
 * @property \Illuminate\Support\Carbon|null $clock_in
 * @property \Illuminate\Support\Carbon|null $clock_out
 * @property string|null $status
 * @property string|null $note
 * @property string|null $ip_address
 * @property string|null $location_name
 * @property \Illuminate\Support\Carbon|null $created_at
 * @property \Illuminate\Support\Carbon|null $updated_at
 * @property-read Employee|null $employee
 *
 * @method static Builder<static> forDate(mixed $date)
 * @method static Builder<static> forEmployee(int $employeeId)
 * @method static Builder<static> open()
 * @method static Builder<static> closed()
 * @method static Builder<static> withStatus(string $status)
 * @method static Builder<static> today()
 * @method static Builder<static> sessionStatus(string $session, string $status)
 */
class Attendance extends Model
{
    /** @use HasFactory<\Database\Factories\AttendanceFactory> */
    use HasFactory;

    // ---- SESSION STATUS CONSTANTS ----
    public const SESSION_PRESENT = 'present';

    public const SESSION_ABSENT = 'absent';

    public const SESSION_LEAVE = 'leave';

    public const SESSION_LATE = 'late';

    // ---- LEGACY STATUS CONSTANTS (aliases for backward compatibility) ----
    public const STATUS_PRESENT = self::SESSION_PRESENT;

    public const STATUS_ABSENT = self::SESSION_ABSENT;

    public const STATUS_LATE = self::SESSION_LATE;

    protected $fillable = [
        'employee_id',
        'date',
        'morning_status',
        'afternoon_status',
        'total_credit',
        'clock_in',
        'clock_out',
        'status', // Legacy fallback
        'note',
        'ip_address',
        'location_name',
    ];

    protected $casts = [
        'date' => 'date',
        'clock_in' => 'datetime',
        'clock_out' => 'datetime',
    ];

    /*
    |--------------------------------------------------------------------------
    | RELATIONSHIPS
    |--------------------------------------------------------------------------
    */

    /**
     * @return BelongsTo<Employee, $this>
     */
    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }

    /*
    |--------------------------------------------------------------------------
    | SCOPES
    |--------------------------------------------------------------------------
    */

    /**
     * @param  Builder<static>  $query
     * @param  mixed  $date
     * @return Builder<static>
     */
    public function scopeForDate(Builder $query, mixed $date): Builder
    {
        return $query->whereDate('date', $date);
    }

    /**
     * @param  Builder<static>  $query
     * @param  int  $employeeId
     * @return Builder<static>
     */
    public function scopeForEmployee(Builder $query, int $employeeId): Builder
    {
        return $query->where('employee_id', $employeeId);
    }

    /**
     * @param  Builder<static>  $query
     * @return Builder<static>
     */
    public function scopeOpen(Builder $query): Builder
    {
        return $query->whereNull('clock_out');
    }

    /**
     * @param  Builder<static>  $query
     * @return Builder<static>
     */
    public function scopeClosed(Builder $query): Builder
    {
        return $query->whereNotNull('clock_out');
    }

    /**
     * @param  Builder<static>  $query
     * @return Builder<static>
     */
    public function scopeWithStatus(Builder $query, string $status): Builder
    {
        return $query->where('status', $status);
    }

    /**
     * @param  Builder<static>  $query
     * @return Builder<static>
     */
    public function scopeToday(Builder $query): Builder
    {
        return $query->whereDate('date', Carbon::today());
    }

    /**
     * @param  Builder<static>  $query
     * @return Builder<static>
     */
    public function scopeSessionStatus(Builder $query, string $session, string $status): Builder
    {
        $column = $session === 'morning' ? 'morning_status' : 'afternoon_status';

        return $query->where($column, $status);
    }

    /*
    |--------------------------------------------------------------------------
    | HELPERS
    |--------------------------------------------------------------------------
    */

    public function isOpen(): bool
    {
        return is_null($this->clock_out);
    }

    public function isClosed(): bool
    {
        return ! is_null($this->clock_out);
    }

    public function isPresent(): bool
    {
        return $this->status === self::STATUS_PRESENT;
    }

    public function isLate(): bool
    {
        return $this->status === self::STATUS_LATE;
    }

    public function isAbsent(): bool
    {
        return $this->status === self::STATUS_ABSENT;
    }

    /*
    |--------------------------------------------------------------------------
    | ACCESSORS (Computed fields)
    |--------------------------------------------------------------------------
    */

    /**
     * Worked minutes between clock_in and clock_out.
     */
    public function getWorkedMinutesAttribute(): ?int
    {
        if (! $this->clock_in || ! $this->clock_out) {
            return null;
        }

        return (int) $this->clock_in->diffInMinutes($this->clock_out);
    }

    /**
     * Worked hours (float), e.g. 7.5
     */
    public function getWorkedHoursAttribute(): ?float
    {
        if ($this->worked_minutes === null) {
            return null;
        }

        return round($this->worked_minutes / 60, 2);
    }

    /**
     * Calculate session-based "Payable Weight"
     * e.g. AM Present + PM Absent = 0.5 Credits
     */
    public function calculateCredits(): float
    {
        $credit = 0.0;
        if (in_array($this->morning_status, [self::SESSION_PRESENT, self::SESSION_LATE])) {
            $credit += 0.5;
        }
        if ($this->afternoon_status === self::SESSION_PRESENT) {
            $credit += 0.5;
        }

        return $credit;
    }
}
