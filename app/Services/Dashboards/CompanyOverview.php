<?php

declare(strict_types=1);

namespace App\Services\Dashboards;

use App\Enums\ClientCertificateStatus;
use App\Enums\ExpenseStatus;
use App\Enums\ProjectStatus;
use App\Enums\SupplierInvoiceStatus;
use App\Models\ClientPaymentCertificate;
use App\Models\Equipment;
use App\Models\Expense;
use App\Models\InventoryItem;
use App\Models\Project;
use App\Models\ProjectMilestone;
use App\Models\SupplierInvoice;
use App\Services\Ledger\Ledger;
use App\Services\Ledger\LedgerReports;
use App\Services\MonthlyTotals;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/** Company-wide figures for the administrator: every one read from the books or the documents. */
class CompanyOverview
{
    public function __construct(
        private readonly Ledger $ledger,
        private readonly LedgerReports $reports,
    ) {}

    /**
     * @return array<string, float>
     */
    public function money(): array
    {
        return [
            'cash' => $this->reports->accountBalance('cash') + $this->reports->accountBalance('bank'),
            'owedByClients' => $this->reports->accountBalance('accounts_receivable'),
            'retentionHeld' => $this->reports->accountBalance('retention_receivable'),
            'owedToSuppliers' => $this->reports->accountBalance('accounts_payable') + $this->reports->accountBalance('subcontractor_payable'),
            'accrued' => $this->reports->accountBalance('accrued_expenses'),
            'spentThisMonth' => $this->spent(now()),
            'spentLastMonth' => $this->spent(now()->startOfMonth()->subMonth()),
        ];
    }

    /**
     * Cash and bank movements per month, from the ledger.
     *
     * @return list<array{month: string, received: float, paid: float}>
     */
    public function cashMovements(): array
    {
        $months = MonthlyTotals::months();
        $accounts = [$this->ledger->account('cash')->id, $this->ledger->account('bank')->id];
        $rows = DB::table('journal_lines as l')
            ->join('journal_entries as e', 'e.id', '=', 'l.journal_entry_id')
            ->whereIn('l.ledger_account_id', $accounts)
            ->whereDate('e.entry_date', '>=', $months[0])
            ->groupByRaw("to_char(e.entry_date, 'YYYY-MM')")
            ->selectRaw("to_char(e.entry_date, 'YYYY-MM') AS month, SUM(l.debit) AS received, SUM(l.credit) AS paid")
            ->get()
            ->keyBy('month');

        return array_map(fn (Carbon $month): array => [
            'month' => $month->format('M Y'),
            'received' => (float) ($rows[$month->format('Y-m')]->received ?? 0),
            'paid' => (float) ($rows[$month->format('Y-m')]->paid ?? 0),
        ], $months);
    }

    /**
     * Running projects: money spent against budget, beside physical progress.
     *
     * @return list<array<string, mixed>>
     */
    public function projects(): array
    {
        return array_values(Project::with('milestones')
            ->whereIn('status', ProjectStatus::open())
            ->withSum(['expenses as spent' => fn ($query) => $query->where('status', ExpenseStatus::Approved->value)], 'amount')
            ->orderByDesc('budget')
            ->take(8)
            ->get()
            ->map(fn (Project $project): array => [
                'id' => $project->id,
                'name' => $project->name,
                'location' => $project->location,
                'status' => $project->status->label(),
                'budget' => (float) $project->budget,
                'spent' => (float) $project->getAttribute('spent'),
                'progress' => $project->milestones->isEmpty() ? null : $project->physical_progress_percentage,
                'overdueMilestones' => $project->milestones->where('is_overdue', true)->count(),
            ])
            ->all());
    }

    /**
     * Things that are late or broken. Empty when all is well.
     *
     * @return list<array{label: string, count: int, amount: float|null, href: string, severity: string}>
     */
    public function attention(): array
    {
        $today = now()->toDateString();
        $invoices = SupplierInvoice::whereIn('status', SupplierInvoiceStatus::open())->whereDate('due_date', '<', $today)
            ->toBase()->selectRaw('count(*) AS count, COALESCE(SUM(balance_due), 0) AS amount')->first();
        $claims = ClientPaymentCertificate::whereIn('status', ClientCertificateStatus::payable())->where('balance_due', '>', 0)->whereDate('payment_due_date', '<', $today)
            ->toBase()->selectRaw('count(*) AS count, COALESCE(SUM(balance_due), 0) AS amount')->first();

        $items = [
            ['label' => 'Client payments overdue', 'count' => (int) ($claims->count ?? 0), 'amount' => (float) ($claims->amount ?? 0), 'href' => '/finance/receivables', 'severity' => 'critical'],
            ['label' => 'Supplier invoices overdue', 'count' => (int) ($invoices->count ?? 0), 'amount' => (float) ($invoices->amount ?? 0), 'href' => '/finance/payables/aging', 'severity' => 'critical'],
            ['label' => 'Milestones overdue', 'count' => ProjectMilestone::where('status', '!=', 'completed')->where('progress', '<', 100)->whereDate('due_date', '<', $today)->count(), 'amount' => null, 'href' => '/finance/projects', 'severity' => 'warning'],
            ['label' => 'Machines out of service', 'count' => Equipment::where('status', 'breakdown')->count(), 'amount' => null, 'href' => '/inventory/equipment', 'severity' => 'critical'],
            ['label' => 'Machines due for service', 'count' => Equipment::whereNotNull('next_service_hours')->whereRaw('operating_hours >= (next_service_hours - 25)')->count(), 'amount' => null, 'href' => '/inventory/equipment?status=service_due', 'severity' => 'warning'],
            ['label' => 'Stock items run out', 'count' => InventoryItem::where('quantity', '<=', 0)->count(), 'amount' => null, 'href' => '/inventory/items', 'severity' => 'warning'],
        ];

        return array_values(array_filter($items, fn (array $item): bool => $item['count'] > 0));
    }

    private function spent(Carbon $month): float
    {
        return (float) Expense::where('status', ExpenseStatus::Approved->value)
            ->whereBetween('expense_date', [$month->copy()->startOfMonth()->toDateString(), $month->copy()->endOfMonth()->toDateString()])
            ->sum('amount');
    }
}
