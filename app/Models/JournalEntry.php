<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\Relations\MorphTo;
use Illuminate\Support\Carbon;
use LogicException;

/**
 * Posted journal entry. Immutable: corrections are made with a reversing entry.
 *
 * @property int $id
 * @property string $entry_no
 * @property Carbon $entry_date
 * @property int $fiscal_period_id
 * @property string $description
 * @property string|null $source_type
 * @property int|null $source_id
 * @property string|null $event
 * @property int|null $project_id
 * @property int|null $reversal_of_id
 * @property string $total_amount
 * @property int|null $posted_by
 * @property-read Collection<int, JournalLine> $lines
 * @property-read JournalEntry|null $reversedBy
 */
class JournalEntry extends Model
{
    public const EVENT_MANUAL = 'manual';

    public const EVENT_REVERSAL = 'reversal';

    protected $fillable = [
        'entry_no', 'entry_date', 'fiscal_period_id', 'description', 'source_type', 'source_id',
        'event', 'project_id', 'reversal_of_id', 'total_amount', 'posted_by',
    ];

    protected $casts = [
        'entry_date' => 'date',
        'total_amount' => 'decimal:2',
    ];

    protected static function booted(): void
    {
        static::updating(function (): void {
            throw new LogicException('Posted journal entries are immutable. Post a reversing entry instead.');
        });
        static::deleting(function (): void {
            throw new LogicException('Posted journal entries cannot be deleted. Post a reversing entry instead.');
        });
    }

    /**
     * @return HasMany<JournalLine, $this>
     */
    public function lines(): HasMany
    {
        return $this->hasMany(JournalLine::class);
    }

    /**
     * @return MorphTo<Model, $this>
     */
    public function source(): MorphTo
    {
        return $this->morphTo();
    }

    /**
     * @return BelongsTo<FiscalPeriod, $this>
     */
    public function period(): BelongsTo
    {
        return $this->belongsTo(FiscalPeriod::class, 'fiscal_period_id');
    }

    /**
     * @return BelongsTo<Project, $this>
     */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function poster(): BelongsTo
    {
        return $this->belongsTo(User::class, 'posted_by');
    }

    /**
     * @return BelongsTo<JournalEntry, $this>
     */
    public function reversalOf(): BelongsTo
    {
        return $this->belongsTo(JournalEntry::class, 'reversal_of_id');
    }

    /**
     * @return HasOne<JournalEntry, $this>
     */
    public function reversedBy(): HasOne
    {
        return $this->hasOne(JournalEntry::class, 'reversal_of_id');
    }
}
