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
