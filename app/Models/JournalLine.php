<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use LogicException;

/**
 * @property int $id
 * @property int $journal_entry_id
 * @property int $ledger_account_id
 * @property int|null $project_id
 * @property string $debit
 * @property string $credit
 * @property string|null $memo
 * @property-read LedgerAccount $account
 * @property int|null $project_cost_code_id
 */
class JournalLine extends Model
{
    protected $fillable = ['journal_entry_id', 'ledger_account_id', 'project_id', 'debit', 'credit', 'memo', 'project_cost_code_id'];

    protected $casts = [
        'debit' => 'decimal:2',
        'credit' => 'decimal:2',
    ];

    protected static function booted(): void
    {
        static::updating(function (): void {
            throw new LogicException('Journal lines are immutable.');
        });
        static::deleting(function (): void {
            throw new LogicException('Journal lines cannot be deleted.');
        });
    }

    /**
     * @return BelongsTo<JournalEntry, $this>
     */
    public function entry(): BelongsTo
    {
        return $this->belongsTo(JournalEntry::class, 'journal_entry_id');
    }

    /**
     * @return BelongsTo<LedgerAccount, $this>
     */
    public function account(): BelongsTo
    {
        return $this->belongsTo(LedgerAccount::class, 'ledger_account_id');
    }

    /**
     * @return BelongsTo<Project, $this>
     */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }
}
