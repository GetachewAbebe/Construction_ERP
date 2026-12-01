<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Models\Expense;
use App\Services\Ledger\LedgerException;
use App\Services\Ledger\Postings\ExpensePostings;
use Illuminate\Console\Command;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * One-off cleanup when payment tracking is introduced: vouchers approved before the
 * cut-off were in practice already paid, so mark them paid on their voucher date and
 * clear Accrued Expenses Payable. Safe to re-run; already-paid vouchers are skipped.
 */
class SettleHistoricalExpenses extends Command
{
    protected $signature = 'expenses:settle-historical
        {--before= : Cut-off date (YYYY-MM-DD); approved vouchers dated before it are settled}
        {--method=Cash : How they were paid: Cash, Bank Transfer, CPO, Cheque or telebirr}
        {--dry-run : Show what would be settled without writing anything}';

    protected $description = 'Mark approved, unpaid expense vouchers dated before a cut-off as paid and post the payments';

    public function handle(ExpensePostings $postings): int
    {
        $before = $this->option('before');
        if (! is_string($before) || ! preg_match('/^\d{4}-\d{2}-\d{2}$/', $before)) {
            $this->error('Pass the cut-off date, e.g. --before=2026-11-01');

            return self::INVALID;
        }

        $method = (string) $this->option('method');
        $methods = ['Cash', 'Bank Transfer', 'CPO', 'Cheque', 'telebirr'];
        if (! in_array($method, $methods, true)) {
            $this->error('--method must be one of: '.implode(', ', $methods));

            return self::INVALID;
        }

        $cutoff = Carbon::parse($before)->toDateString();
        $query = Expense::where('status', 'approved')
            ->where('payment_status', 'unpaid')
            ->whereDate('expense_date', '<', $cutoff);

        $count = (clone $query)->count();
        $total = 0.0;
        $settled = 0;
        $skipped = [];

        foreach ($query->lazyById(200) as $expense) {
            $owed = $postings->expenseAmountOwed($expense);

            if ($this->option('dry-run')) {
                $total += $owed;
                $settled++;

                continue;
            }

            try {
                DB::transaction(function () use ($expense, $method, $postings) {
                    $expense->forceFill([
                        'payment_status' => 'paid',
                        'paid_at' => $expense->expense_date,
                        'payment_method' => $method,
                        'payment_reference' => 'Historical settlement',
                        'paid_by' => null,
                    ])->save();

                    $postings->expensePaid($expense);
                });
                $total += $owed;
                $settled++;
            } catch (LedgerException $e) {
                $skipped[] = "#{$expense->id} ({$expense->expense_date->toDateString()}): {$e->getMessage()}";
            }
        }

        $verb = $this->option('dry-run') ? 'Would settle' : 'Settled';
        $this->info(sprintf('%s %d of %d vouchers dated before %s, paid by %s, total %s ETB.', $verb, $settled, $count, $cutoff, $method, number_format($total, 2)));

        foreach ($skipped as $line) {
            $this->warn("Skipped {$line}");
        }

        return $skipped === [] ? self::SUCCESS : self::FAILURE;
    }
}
