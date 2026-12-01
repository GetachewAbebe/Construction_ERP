<?php

declare(strict_types=1);

namespace App\Services\Ledger;

use App\Models\FiscalPeriod;
use App\Models\JournalEntry;
use App\Models\JournalLine;
use App\Models\LedgerAccount;
use DateTimeInterface;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

/**
 * The only writer of journal entries. Enforces double-entry invariants:
 * balanced lines, one-sided positive amounts, active accounts, open period,
 * and at most one entry per (source document, event).
 */
class Ledger
{
    /** @var array<string, LedgerAccount> */
    private array $accountsByCode = [];

    /**
     * Resolve an account by posting role (config/ledger.php) or by literal code.
     */
    public function account(string $roleOrCode): LedgerAccount
    {
        $code = (string) (config("ledger.accounts.{$roleOrCode}") ?? $roleOrCode);

        if (! isset($this->accountsByCode[$code])) {
            $account = LedgerAccount::where('code', $code)->first();
            if (! $account) {
                throw new LedgerException("Ledger account {$code} ({$roleOrCode}) does not exist.");
            }
            $this->accountsByCode[$code] = $account;
        }

        return $this->accountsByCode[$code];
    }

    /**
     * Post a balanced journal entry.
     *
     * Each line: ['account' => role|code|LedgerAccount, 'debit' => float, 'credit' => float,
     *             'project_id' => ?int, 'cost_code_id' => ?int, 'memo' => ?string]. Zero lines are dropped.
     *
     * If $source and $event are given and an entry already exists for them, that entry is
     * returned unchanged (idempotent).
     *
     * @param  list<array{account: string|LedgerAccount, debit?: float|int|string, credit?: float|int|string, project_id?: int|null, cost_code_id?: int|null, memo?: string|null}>  $lines
     */
    public function post(
        DateTimeInterface|string $date,
        string $description,
        array $lines,
        ?Model $source = null,
        ?string $event = null,
        ?int $projectId = null,
        ?int $postedBy = null,
        ?JournalEntry $reversalOf = null,
    ): JournalEntry {
        $entryDate = Carbon::parse($date)->startOfDay();
        $normalized = $this->normalizeLines($lines, $projectId);

        return DB::transaction(function () use ($entryDate, $description, $normalized, $source, $event, $projectId, $postedBy, $reversalOf) {
            if ($source !== null && $event !== null) {
                $existing = JournalEntry::where('source_type', $source::class)
                    ->where('source_id', $source->getKey())
                    ->where('event', $event)
                    ->first();
                if ($existing) {
                    return $existing;
                }
            }

            $period = FiscalPeriod::forDate($entryDate);
            // Serialises postings within a period and blocks a concurrent close.
            /** @var FiscalPeriod $period */
            $period = FiscalPeriod::whereKey($period->id)->lockForUpdate()->firstOrFail();
            if ($period->isClosed()) {
                throw new LedgerException("Fiscal period {$period->name} is closed. Reopen it or post with a date in an open period.");
            }

            $sequence = JournalEntry::where('fiscal_period_id', $period->id)->count() + 1;
            $total = array_sum(array_map(fn (array $l) => $l['debit_cents'], $normalized));

            $entry = JournalEntry::create([
                'entry_no' => sprintf('JE-%s-%05d', $period->name, $sequence),
                'entry_date' => $entryDate->toDateString(),
                'fiscal_period_id' => $period->id,
                'description' => mb_substr($description, 0, 500),
                'source_type' => $source ? $source::class : null,
                'source_id' => $source?->getKey(),
                'event' => $event,
                'project_id' => $projectId,
                'reversal_of_id' => $reversalOf?->id,
                'total_amount' => $total / 100.0,
                'posted_by' => $postedBy ?? Auth::id(),
            ]);

            foreach ($normalized as $line) {
                JournalLine::create([
                    'journal_entry_id' => $entry->id,
                    'ledger_account_id' => $line['account_id'],
                    'project_id' => $line['project_id'],
                    'project_cost_code_id' => $line['cost_code_id'],
                    'debit' => $line['debit_cents'] / 100.0,
                    'credit' => $line['credit_cents'] / 100.0,
                    'memo' => $line['memo'],
                ]);
            }

            return $entry->load('lines');
        });
    }

    /**
     * Post a mirror-image entry cancelling $entry. Each entry can be reversed once.
     */
    public function reverse(JournalEntry $entry, DateTimeInterface|string $date, string $reason, ?int $postedBy = null): JournalEntry
    {
        if ($entry->reversal_of_id !== null) {
            throw new LedgerException("{$entry->entry_no} is itself a reversal and cannot be reversed.");
        }
        if (JournalEntry::where('reversal_of_id', $entry->id)->exists()) {
            throw new LedgerException("{$entry->entry_no} has already been reversed.");
        }

        $lines = $entry->lines()->with('account')->get()->map(fn (JournalLine $l) => [
            'account' => $l->account,
            'debit' => $l->credit,
            'credit' => $l->debit,
            'project_id' => $l->project_id,
            'cost_code_id' => $l->project_cost_code_id,
            'memo' => $l->memo,
        ])->all();

        return $this->post(
            $date,
            "Reversal of {$entry->entry_no}: {$reason}",
            array_values($lines),
            $entry,
            JournalEntry::EVENT_REVERSAL,
            $entry->project_id,
            $postedBy,
            $entry,
        );
    }

    /**
     * @param  list<array{account: string|LedgerAccount, debit?: float|int|string, credit?: float|int|string, project_id?: int|null, cost_code_id?: int|null, memo?: string|null}>  $lines
     * @return list<array{account_id: int, debit_cents: int, credit_cents: int, project_id: int|null, cost_code_id: int|null, memo: string|null}>
     */
    private function normalizeLines(array $lines, ?int $defaultProjectId): array
    {
        $out = [];
        $debits = 0;
        $credits = 0;

        foreach ($lines as $i => $line) {
            $debit = self::toCents($line['debit'] ?? 0);
            $credit = self::toCents($line['credit'] ?? 0);

            if ($debit < 0 || $credit < 0) {
                throw new LedgerException('Journal line '.($i + 1).' has a negative amount.');
            }
            if ($debit > 0 && $credit > 0) {
                throw new LedgerException('Journal line '.($i + 1).' has both a debit and a credit.');
            }
            if ($debit === 0 && $credit === 0) {
                continue;
            }

            $account = $line['account'] instanceof LedgerAccount ? $line['account'] : $this->account($line['account']);
            if (! $account->is_active) {
                throw new LedgerException("Ledger account {$account->code} {$account->name} is inactive.");
            }

            $debits += $debit;
            $credits += $credit;
            $out[] = [
                'account_id' => $account->id,
                'debit_cents' => $debit,
                'credit_cents' => $credit,
                'project_id' => $line['project_id'] ?? $defaultProjectId,
                'cost_code_id' => $line['cost_code_id'] ?? null,
                'memo' => isset($line['memo']) ? mb_substr((string) $line['memo'], 0, 500) : null,
            ];
        }

        if (count($out) < 2) {
            throw new LedgerException('A journal entry needs at least one debit and one credit line.');
        }
        if ($debits !== $credits) {
            throw new LedgerException(sprintf(
                'Journal entry is not balanced: debits %s, credits %s.',
                number_format($debits / 100, 2),
                number_format($credits / 100, 2)
            ));
        }

        return $out;
    }

    public static function toCents(float|int|string|null $amount): int
    {
        return (int) round(((float) $amount) * 100);
    }
}
