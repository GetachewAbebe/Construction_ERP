<?php

declare(strict_types=1);

namespace App\Http\Controllers\Dashboards;

use App\Enums\ExpenseStatus;
use App\Enums\MusterRollStatus;
use App\Http\Controllers\Controller;
use App\Models\ClientPaymentCertificate;
use App\Models\ClientPaymentReceipt;
use App\Models\Employee;
use App\Models\Expense;
use App\Models\MusterRoll;
use App\Models\Project;
use App\Models\SubcontractorCertificate;
use App\Services\MonthlyTotals;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Inertia\Response;

class FinanceDashboardController extends Controller
{
    private const CERTIFIED = ['certified', 'partially_paid', 'paid'];

    private const OUTSTANDING = ['submitted', 'certified', 'partially_paid'];

    public function __construct(private readonly MonthlyTotals $monthly) {}

    public function __invoke(): Response
    {
        $budget = (float) Project::sum('budget');
        $expenses = (float) Expense::where('status', ExpenseStatus::Approved->value)->sum('amount');
        $collected = (float) ClientPaymentCertificate::sum('amount_paid');
        // Paid wages are already in expenses: each payout books one.
        $outflows = $expenses + (float) SubcontractorCertificate::where('status', 'paid')->sum('net_payable');

        return Inertia::render('Dashboards/FinanceDashboard', [
            'totalProjects' => Project::count(),
            'totalBudget' => $budget,
            'totalExpenses' => $expenses,
            'usagePercentage' => $this->percent($expenses, $budget),
            'totalClientCollected' => $collected,
            'totalCashInflows' => $collected,
            'totalCashOutflows' => $outflows,
            'netCashPosition' => $collected - $outflows,
            ...$this->expenses(),
            ...$this->clientBilling(),
            ...$this->subcontractors(),
            ...$this->workforce(),
            'expenseCategories' => $this->expenseCategories(),
            'monthlyCashFlow' => $this->cashFlow(),
            'projectBreakdown' => $this->projects(),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function expenses(): array
    {
        $recent = fn (ExpenseStatus $status, string $order): Collection => Expense::with(['project', 'user'])
            ->where('status', $status->value)
            ->latest($order)
            ->take(6)
            ->get();

        return [
            'pendingExpenseCount' => Expense::where('status', ExpenseStatus::Pending->value)->count(),
            'pendingExpenses' => $recent(ExpenseStatus::Pending, 'id'),
            'recentTransactions' => $recent(ExpenseStatus::Approved, 'expense_date'),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function clientBilling(): array
    {
        return [
            'totalCertifiedRevenue' => (float) ClientPaymentCertificate::whereIn('status', self::CERTIFIED)->sum('total_certified_amount'),
            'outstandingReceivables' => (float) ClientPaymentCertificate::whereIn('status', self::OUTSTANDING)->sum('balance_due'),
            'totalRetentionHeld' => (float) ClientPaymentCertificate::sum('retention_deduction'),
            'pendingIpcCount' => ClientPaymentCertificate::whereIn('status', self::OUTSTANDING)->count(),
            'recentCertificates' => ClientPaymentCertificate::with('project')->latest('id')->take(5)->get(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function subcontractors(): array
    {
        $pending = ['pending', 'approved'];

        return [
            'totalSubcontractorGross' => (float) SubcontractorCertificate::sum('gross_amount'),
            'totalSubcontractorRetention' => (float) SubcontractorCertificate::sum('retention_amount'),
            'pendingSubcontractorCount' => SubcontractorCertificate::whereIn('status', $pending)->count(),
            'pendingSubcontractorAmount' => (float) SubcontractorCertificate::whereIn('status', $pending)->sum('net_payable'),
            'recentSubcontractorCertificates' => SubcontractorCertificate::with(['subcontractor', 'project'])->latest('id')->take(5)->get(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function workforce(): array
    {
        $payroll = (float) Employee::where('status', 'Active')->sum('salary');
        $casual = (float) MusterRoll::whereIn('status', [MusterRollStatus::Approved, MusterRollStatus::Paid])->sum('total_net_amount');

        return [
            'activeEmployeesCount' => Employee::where('status', 'Active')->count(),
            'permanentStaffMonthlyPayroll' => $payroll,
            'totalCasualLaborPaid' => $casual,
            'pendingMusterRollPayout' => (float) MusterRoll::where('status', MusterRollStatus::Approved)->sum('total_net_amount'),
            'totalWorkforceBurn' => $payroll + $casual,
            'recentMusterRolls' => MusterRoll::with('project')->latest('date')->take(5)->get(),
        ];
    }

    /**
     * @return Collection<int, array{category: string, total: float, total_formatted: string}>
     */
    private function expenseCategories(): Collection
    {
        return Expense::where('status', ExpenseStatus::Approved->value)
            ->selectRaw('category, SUM(amount) AS total')
            ->groupBy('category')
            ->orderByDesc('total')
            ->toBase()
            ->get()
            ->map(fn (object $row): array => [
                'category' => ucfirst((string) ($row->category ?: 'General')),
                'total' => (float) $row->total,
                'total_formatted' => number_format((float) $row->total, 2),
            ]);
    }

    /**
     * @return list<array{month: string, received: float, paid: float}>
     */
    private function cashFlow(): array
    {
        $spent = $this->monthly->of(Expense::where('status', ExpenseStatus::Approved->value), 'expense_date');
        $received = $this->monthly->of(ClientPaymentReceipt::query(), 'payment_date');

        return array_map(fn (Carbon $month): array => [
            'month' => $month->format('M Y'),
            'received' => round($received[$month->format('Y-m')] ?? 0.0, 2),
            'paid' => round($spent[$month->format('Y-m')] ?? 0.0, 2),
        ], MonthlyTotals::months());
    }

    /**
     * The ten largest projects: cost committed against budget and certified revenue.
     *
     * @return Collection<int, array<string, mixed>>
     */
    private function projects(): Collection
    {
        $projects = Project::with([
            'expenses' => fn ($query) => $query->where('status', ExpenseStatus::Approved->value),
            'clientCertificates',
            'musterRolls' => fn ($query) => $query->whereIn('status', [MusterRollStatus::Approved, MusterRollStatus::Paid]),
        ])->orderByDesc('budget')->take(10)->get();

        $subcontracts = SubcontractorCertificate::whereIn('project_id', $projects->modelKeys())
            ->whereIn('status', ['approved', 'paid'])
            ->groupBy('project_id')
            ->selectRaw('project_id, SUM(net_payable) AS total')
            ->pluck('total', 'project_id');

        return $projects->toBase()->map(fn (Project $project): array => $this->projectRow($project, (float) ($subcontracts[$project->id] ?? 0)));
    }

    /**
     * @return array<string, mixed>
     */
    private function projectRow(Project $project, float $subcontracts): array
    {
        $budget = (float) $project->budget;
        $spent = (float) $project->expenses->sum('amount');
        $usage = $this->percent($spent, $budget);
        $certificates = $project->clientCertificates;
        $certified = (float) $certificates->whereIn('status', self::CERTIFIED)->sum('total_certified_amount');
        // Paid muster rolls are already in the expenses; only approved, unpaid ones come on top.
        $unpaidLabor = (float) $project->musterRolls->whereNull('expense_id')->sum('total_net_amount');
        $committed = $spent + $unpaidLabor + $subcontracts;
        $revenue = $certified > 0 ? $certified : $budget;

        return [
            'id' => $project->id,
            'name' => $project->name,
            'location' => $project->location ?: 'Site Operations',
            'status' => $project->status->label(),
            'budget' => $budget,
            'spent' => $spent,
            'casual_labor' => (float) $project->musterRolls->sum('total_net_amount'),
            'subcontractor_cost' => $subcontracts,
            'total_committed_cost' => $committed,
            'remaining' => max(0, $budget - $committed),
            'usage_pct' => $usage,
            'certified_revenue' => $certified,
            'collected_revenue' => (float) $certificates->sum('amount_paid'),
            'receivables' => (float) $certificates->whereIn('status', self::OUTSTANDING)->sum('balance_due'),
            'gross_profit' => $revenue - $committed,
            'margin_pct' => $revenue > 0 ? round(($revenue - $committed) / $revenue * 100, 1) : 0,
            'status_label' => $usage > 90 ? 'Critical' : ($usage > 75 ? 'Caution' : 'On Track'),
        ];
    }

    private function percent(float $part, float $whole): float
    {
        return $whole > 0 ? min(100.0, round($part / $whole * 100, 1)) : 0.0;
    }
}
