<?php

declare(strict_types=1);

namespace App\Services\Ledger;

use App\Models\LedgerAccount;
use DateTimeInterface;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Read-side financial statements computed directly from journal lines.
 */
class LedgerReports
{
    /**
     * Debit/credit totals per account up to and including $asOf.
     *
     * @return array{rows: list<array{id: int, code: string, name: string, type: string, debit: float, credit: float, balance: float}>, total_debit: float, total_credit: float, balanced: bool}
     */
    public function trialBalance(DateTimeInterface|string|null $asOf = null, ?int $projectId = null): array
    {
        $asOfDate = Carbon::parse($asOf ?? now())->toDateString();

        $sums = DB::table('journal_lines as l')
            ->join('journal_entries as e', 'e.id', '=', 'l.journal_entry_id')
            ->whereDate('e.entry_date', '<=', $asOfDate)
            ->when($projectId, fn ($q) => $q->where('l.project_id', $projectId))
            ->groupBy('l.ledger_account_id')
            ->select('l.ledger_account_id', DB::raw('SUM(l.debit) as debit'), DB::raw('SUM(l.credit) as credit'))
            ->get()
            ->keyBy('ledger_account_id');

        $rows = [];
        $totalDebit = 0;
        $totalCredit = 0;

        foreach (LedgerAccount::orderBy('code')->get() as $account) {
            $sum = $sums->get($account->id);
            $debit = Ledger::toCents($sum->debit ?? 0);
            $credit = Ledger::toCents($sum->credit ?? 0);
            if ($debit === 0 && $credit === 0) {
                continue;
            }

            // Show the net balance on the account's normal side.
            $net = $debit - $credit;
            $totalDebit += max($net, 0);
            $totalCredit += max(-$net, 0);

            $rows[] = [
                'id' => $account->id,
                'code' => $account->code,
                'name' => $account->name,
                'type' => $account->type,
                'debit' => max($net, 0) / 100.0,
                'credit' => max(-$net, 0) / 100.0,
                'balance' => ($account->isDebitNormal() ? $net : -$net) / 100.0,
            ];
        }

        return [
            'rows' => $rows,
            'total_debit' => $totalDebit / 100.0,
            'total_credit' => $totalCredit / 100.0,
            'balanced' => $totalDebit === $totalCredit,
        ];
    }

    /**
     * Revenue less expenses for the period.
     *
     * @return array{revenue: list<array{code: string, name: string, amount: float}>, expenses: list<array{code: string, name: string, amount: float}>, total_revenue: float, total_expenses: float, net_profit: float}
     */
    public function profitAndLoss(DateTimeInterface|string $from, DateTimeInterface|string $to, ?int $projectId = null): array
    {
        $rows = DB::table('journal_lines as l')
            ->join('journal_entries as e', 'e.id', '=', 'l.journal_entry_id')
            ->join('ledger_accounts as a', 'a.id', '=', 'l.ledger_account_id')
            ->whereIn('a.type', ['revenue', 'expense'])
            ->whereDate('e.entry_date', '>=', Carbon::parse($from)->toDateString())
            ->whereDate('e.entry_date', '<=', Carbon::parse($to)->toDateString())
            ->when($projectId, fn ($q) => $q->where('l.project_id', $projectId))
            ->groupBy('a.id', 'a.code', 'a.name', 'a.type')
            ->orderBy('a.code')
            ->select('a.code', 'a.name', 'a.type', DB::raw('SUM(l.debit) as debit'), DB::raw('SUM(l.credit) as credit'))
            ->get();

        $revenue = [];
        $expenses = [];
        $totalRevenue = 0;
        $totalExpenses = 0;

        foreach ($rows as $row) {
            $net = Ledger::toCents($row->credit) - Ledger::toCents($row->debit);
            if ($row->type === 'revenue') {
                $totalRevenue += $net;
                $revenue[] = ['code' => $row->code, 'name' => $row->name, 'amount' => $net / 100.0];
            } else {
                $totalExpenses -= $net;
                $expenses[] = ['code' => $row->code, 'name' => $row->name, 'amount' => -$net / 100.0];
            }
        }

        return [
            'revenue' => $revenue,
            'expenses' => $expenses,
            'total_revenue' => $totalRevenue / 100.0,
            'total_expenses' => $totalExpenses / 100.0,
            'net_profit' => ($totalRevenue - $totalExpenses) / 100.0,
        ];
    }

    /**
     * Statement of financial position at $asOf. Revenue and expense accounts are never closed
     * into equity by a journal, so their cumulative net is shown as retained earnings.
     *
     * @return array{assets: list<array{code: string, name: string, amount: float}>, liabilities: list<array{code: string, name: string, amount: float}>, equity: list<array{code: string, name: string, amount: float}>, retained_earnings: float, total_assets: float, total_liabilities: float, total_equity: float, balanced: bool}
     */
    public function balanceSheet(DateTimeInterface|string|null $asOf = null): array
    {
        $sections = ['asset' => [], 'liability' => [], 'equity' => []];
        $totals = ['asset' => 0, 'liability' => 0, 'equity' => 0];
        $earnings = 0;

        foreach ($this->trialBalance($asOf)['rows'] as $row) {
            $cents = Ledger::toCents($row['balance']);
            if (isset($sections[$row['type']])) {
                $sections[$row['type']][] = ['code' => $row['code'], 'name' => $row['name'], 'amount' => $row['balance']];
                $totals[$row['type']] += $cents;
            } else {
                $earnings += $row['type'] === 'revenue' ? $cents : -$cents;
            }
        }

        $equity = $totals['equity'] + $earnings;

        return [
            'assets' => $sections['asset'],
            'liabilities' => $sections['liability'],
            'equity' => $sections['equity'],
            'retained_earnings' => $earnings / 100.0,
            'total_assets' => $totals['asset'] / 100.0,
            'total_liabilities' => $totals['liability'] / 100.0,
            'total_equity' => $equity / 100.0,
            'balanced' => $totals['asset'] === $totals['liability'] + $equity,
        ];
    }

    /**
     * Revenue and expenses posted per month, from the first day of $from to today.
     *
     * @return array<string, array{revenue: float, cost: float}> keyed by "YYYY-MM"
     */
    public function monthlyRevenueAndCost(DateTimeInterface|string $from): array
    {
        return DB::table('journal_lines as l')
            ->join('journal_entries as e', 'e.id', '=', 'l.journal_entry_id')
            ->join('ledger_accounts as a', 'a.id', '=', 'l.ledger_account_id')
            ->whereIn('a.type', ['revenue', 'expense'])
            ->whereDate('e.entry_date', '>=', Carbon::parse($from)->toDateString())
            ->groupByRaw("to_char(e.entry_date, 'YYYY-MM')")
            ->selectRaw("to_char(e.entry_date, 'YYYY-MM') AS month")
            ->selectRaw("SUM(CASE WHEN a.type = 'revenue' THEN l.credit - l.debit ELSE 0 END) AS revenue")
            ->selectRaw("SUM(CASE WHEN a.type = 'expense' THEN l.debit - l.credit ELSE 0 END) AS cost")
            ->get()
            ->mapWithKeys(fn (object $row): array => [(string) $row->month => ['revenue' => (float) $row->revenue, 'cost' => (float) $row->cost]])
            ->all();
    }

    /**
     * Revenue earned and cost incurred to date per project, from the ledger.
     *
     * @param  list<int>  $projectIds
     * @return array<int, array{revenue: float, cost: float}>
     */
    public function projectRevenueAndCost(array $projectIds): array
    {
        return DB::table('journal_lines as l')
            ->join('ledger_accounts as a', 'a.id', '=', 'l.ledger_account_id')
            ->whereIn('l.project_id', $projectIds)
            ->whereIn('a.type', ['revenue', 'expense'])
            ->groupBy('l.project_id')
            ->select('l.project_id')
            ->selectRaw("SUM(CASE WHEN a.type = 'revenue' THEN l.credit - l.debit ELSE 0 END) AS revenue")
            ->selectRaw("SUM(CASE WHEN a.type = 'expense' THEN l.debit - l.credit ELSE 0 END) AS cost")
            ->get()
            ->mapWithKeys(fn (object $row): array => [(int) $row->project_id => ['revenue' => (float) $row->revenue, 'cost' => (float) $row->cost]])
            ->all();
    }

    /**
     * Balances of several accounts on their normal sides, up to $asOf, in one query.
     *
     * @param  list<string>  $rolesOrCodes
     * @return array<string, float> keyed by the role or code asked for
     */
    public function balances(array $rolesOrCodes, DateTimeInterface|string|null $asOf = null): array
    {
        $ledger = app(Ledger::class);
        $accounts = array_combine($rolesOrCodes, array_map(fn (string $key): LedgerAccount => $ledger->account($key), $rolesOrCodes));
        $sums = DB::table('journal_lines as l')
            ->join('journal_entries as e', 'e.id', '=', 'l.journal_entry_id')
            ->whereIn('l.ledger_account_id', array_map(fn (LedgerAccount $account): int => $account->id, $accounts))
            ->whereDate('e.entry_date', '<=', Carbon::parse($asOf ?? now())->toDateString())
            ->groupBy('l.ledger_account_id')
            ->select('l.ledger_account_id', DB::raw('SUM(l.debit) AS debit'), DB::raw('SUM(l.credit) AS credit'))
            ->get()
            ->keyBy('ledger_account_id');

        return array_map(function (LedgerAccount $account) use ($sums): float {
            $sum = $sums->get($account->id);
            $net = Ledger::toCents($sum->debit ?? 0) - Ledger::toCents($sum->credit ?? 0);

            return ($account->isDebitNormal() ? $net : -$net) / 100.0;
        }, $accounts);
    }

    /**
     * Balances at each of the last $months month-ends (the current month: today), oldest first,
     * from one query of monthly movements accumulated in order.
     *
     * @param  list<string>  $rolesOrCodes
     * @return array<string, list<float>> keyed by the role or code asked for
     */
    public function balanceHistory(array $rolesOrCodes, int $months = 6): array
    {
        $ledger = app(Ledger::class);
        $accounts = array_combine($rolesOrCodes, array_map(fn (string $key): LedgerAccount => $ledger->account($key), $rolesOrCodes));
        $keys = array_map(fn (int $back): string => now()->startOfMonth()->subMonthsNoOverflow($back)->format('Y-m'), range($months - 1, 0));

        $rows = DB::table('journal_lines as l')
            ->join('journal_entries as e', 'e.id', '=', 'l.journal_entry_id')
            ->whereIn('l.ledger_account_id', array_map(fn (LedgerAccount $account): int => $account->id, $accounts))
            ->whereDate('e.entry_date', '<=', now()->toDateString())
            ->groupBy('l.ledger_account_id')
            ->groupByRaw("to_char(e.entry_date, 'YYYY-MM')")
            ->selectRaw("l.ledger_account_id AS account, to_char(e.entry_date, 'YYYY-MM') AS month, SUM(l.debit) AS debit, SUM(l.credit) AS credit")
            ->get();

        $history = [];
        foreach ($accounts as $key => $account) {
            $mine = $rows->where('account', $account->id);
            $history[$key] = array_map(function (string $month) use ($mine, $account): float {
                $net = 0;
                foreach ($mine as $row) {
                    if ($row->month <= $month) {
                        $net += Ledger::toCents($row->debit) - Ledger::toCents($row->credit);
                    }
                }

                return ($account->isDebitNormal() ? $net : -$net) / 100.0;
            }, $keys);
        }

        return $history;
    }

    /**
     * Balance of one account on its normal side, up to $asOf.
     */
    public function accountBalance(string $roleOrCode, DateTimeInterface|string|null $asOf = null): float
    {
        $account = app(Ledger::class)->account($roleOrCode);
        $sum = DB::table('journal_lines as l')
            ->join('journal_entries as e', 'e.id', '=', 'l.journal_entry_id')
            ->where('l.ledger_account_id', $account->id)
            ->whereDate('e.entry_date', '<=', Carbon::parse($asOf ?? now())->toDateString())
            ->selectRaw('COALESCE(SUM(l.debit),0) as debit, COALESCE(SUM(l.credit),0) as credit')
            ->first();

        $net = Ledger::toCents($sum->debit ?? 0) - Ledger::toCents($sum->credit ?? 0);

        return ($account->isDebitNormal() ? $net : -$net) / 100.0;
    }
}
