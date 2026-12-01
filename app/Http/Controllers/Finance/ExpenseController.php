<?php

declare(strict_types=1);

namespace App\Http\Controllers\Finance;

use App\Enums\ExpenseStatus;
use App\Enums\ProjectStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Finance\PayExpenseRequest;
use App\Http\Requests\Finance\StoreExpenseRequest;
use App\Http\Requests\Finance\UpdateExpenseRequest;
use App\Models\Expense;
use App\Models\Project;
use App\Models\ProjectCostCode;
use App\Models\User;
use App\Services\CsvExport;
use App\Services\Finance\ExpenseService;
use App\Services\Ledger\Postings\ExpensePostings;
use App\Services\PrivateFiles;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ExpenseController extends Controller
{
    public function __construct(
        private readonly ExpensePostings $expensePostings,
        private readonly ExpenseService $expenses,
    ) {}

    /**
     * Display a listing of field expenditures.
     */
    public function index(Request $request): Response
    {
        $status = $request->input('status');
        $search = $request->input('q');
        $projectId = $request->input('project_id');

        $query = Expense::with('project')
            ->when($status, fn ($q) => $q->where('status', $status))
            ->when($projectId, fn ($q) => $q->where('project_id', $projectId))
            ->when($search, function ($q) use ($search) {
                $q->where(function ($sub) use ($search) {
                    $sub->where('category', 'ilike', "%{$search}%")
                        ->orWhere('description', 'ilike', "%{$search}%")
                        ->orWhere('reference_no', 'ilike', "%{$search}%")
                        ->orWhereHas('project', fn ($pq) => $pq->where('name', 'ilike', "%{$search}%"));
                });
            });

        $expenses = $query->latest('expense_date')->paginate(15)->withQueryString();

        // High-level KPI metrics
        $totalExpenses = (float) Expense::sum('amount');
        $approvedAmount = (float) Expense::where('status', 'approved')->sum('amount');
        $pendingAmount = (float) Expense::where('status', 'pending')->sum('amount');
        $pendingCount = Expense::where('status', 'pending')->count();
        $approvedCount = Expense::where('status', 'approved')->count();
        $rejectedCount = Expense::where('status', 'rejected')->count();
        $thisMonthAmount = (float) Expense::whereMonth('expense_date', now()->month)
            ->whereYear('expense_date', now()->year)
            ->where('status', 'approved')
            ->sum('amount');

        $stats = [
            'total_expenses' => $totalExpenses,
            'approved_amount' => $approvedAmount,
            'pending_amount' => $pendingAmount,
            'pending_count' => $pendingCount,
            'approved_count' => $approvedCount,
            'rejected_count' => $rejectedCount,
            'this_month_amount' => $thisMonthAmount,
        ];

        // Spending breakdown by Category for Donut chart
        $categoryBreakdown = Expense::query()
            ->select('category', DB::raw('SUM(amount) as total'))
            ->groupBy('category')
            ->orderByDesc('total')
            ->limit(6)
            ->toBase()
            ->get()
            ->map(fn ($row) => [
                'category' => $row->category ?: 'General Operational',
                'total' => (float) $row->total,
            ]);

        $projects = Project::select('id', 'name')->orderBy('name')->get();

        return Inertia::render('Finance/Expenses/Index', [
            'expenses' => $expenses,
            'stats' => $stats,
            'categoryBreakdown' => $categoryBreakdown,
            'projects' => $projects,
            'status' => $status ?? '',
            'projectId' => $projectId ?? '',
            'q' => $search ?? '',
        ]);
    }

    /**
     * Show the form for creating a new expenditure logic.
     */
    public function create(): Response
    {
        $projects = Project::whereIn('status', ProjectStatus::open())
            ->orderBy('name')
            ->get();

        $costCodes = ProjectCostCode::options();

        return Inertia::render('Finance/Expenses/Create', compact('projects', 'costCodes'));
    }

    /**
     * Store a newly created expenditure in storage.
     */
    public function store(StoreExpenseRequest $request): RedirectResponse
    {
        /** @var User $requester */
        $requester = Auth::user();
        $this->expenses->create($request->validated(), $requester, $request->file('attachment'));

        return redirect()->route('finance.expenses.index')
            ->with('success', 'Field transaction log verified and recorded successfully.');
    }

    /**
     * Display the expenditure voucher.
     */
    public function show(Expense $expense): Response
    {
        $expense->load(['project', 'user', 'approvedBy']);
        $owed = $expense->status === ExpenseStatus::Approved->value && $expense->payment_status === 'unpaid'
            ? $this->expensePostings->expenseAmountOwed($expense)
            : 0.0;

        return Inertia::render('Finance/Expenses/Show', [
            'expense' => $expense,
            'amountOwed' => $owed,
            'canPay' => $owed > 0 && Gate::allows('pay', $expense),
            'paidBy' => $expense->paid_by ? User::find($expense->paid_by)?->name : null,
        ]);
    }

    /**
     * Show the receipt attached to the voucher.
     */
    public function attachment(Expense $expense, PrivateFiles $files): StreamedResponse
    {
        $disk = $files->diskFor($expense->attachment_path);
        abort_if($disk === null, 404);

        return $disk->response((string) $expense->attachment_path);
    }

    /**
     * Pay out an approved expense voucher: clears the accrual and posts the cash/bank movement.
     */
    public function recordPayment(PayExpenseRequest $request, Expense $expense): RedirectResponse
    {
        $this->expenses->recordPayment($expense, $request->validated());

        return back()->with('success', "Expense voucher #{$expense->id} marked as paid.");
    }

    /**
     * Show the form for editing the specified expenditure asset.
     */
    public function edit(Expense $expense): RedirectResponse|Response
    {
        if ($expense->status !== ExpenseStatus::Pending->value) {
            return redirect()->route('finance.expenses.index')
                ->with('error', 'Processed or approved expenses cannot be edited.');
        }

        $projects = Project::whereIn('status', ProjectStatus::open())
            ->orderBy('name')
            ->get();

        $costCodes = ProjectCostCode::options();

        return Inertia::render('Finance/Expenses/Edit', compact('expense', 'projects', 'costCodes'));
    }

    /**
     * Update the specified expenditure asset in storage.
     */
    public function update(UpdateExpenseRequest $request, Expense $expense): RedirectResponse
    {
        $this->expenses->update($expense, $request->validated(), $request->file('attachment'));

        return redirect()->route('finance.expenses.index')
            ->with('success', 'Field expenditure parameters redefined successfully.');
    }

    /**
     * Remove the specified expenditure asset from database memory tracking.
     */
    public function destroy(Expense $expense): RedirectResponse
    {
        $this->expenses->delete($expense);

        return redirect()->route('finance.expenses.index')
            ->with('success', 'Transaction entry removed. Capital recovered to portfolio allocation ledger.');
    }

    /**
     * Stream out full expenditure transactions as a CSV report file.
     */
    public function exportCsv(Request $request): StreamedResponse
    {
        $query = Expense::with(['project', 'user'])
            ->when($request->filled('q'), function ($query) use ($request): void {
                $search = (string) $request->input('q');
                $query->where(function ($q) use ($search): void {
                    $q->where('category', 'ilike', "%{$search}%")
                        ->orWhere('description', 'ilike', "%{$search}%")
                        ->orWhere('reference_no', 'ilike', "%{$search}%");
                });
            })
            ->when($request->filled('project_id'), fn ($q) => $q->where('project_id', $request->input('project_id')))
            ->when($request->filled('status'), fn ($q) => $q->where('status', $request->input('status')))
            ->orderByDesc('expense_date');

        return CsvExport::download(
            'expenses_export_'.date('Y-m-d_His').'.csv',
            ['ID', 'Reference No', 'Project', 'Category', 'Amount (ETB)', 'Date', 'Status', 'Logged By', 'Receipt Attached', 'Description'],
            $query->lazy(200)->map(fn (Expense $expense): array => [
                $expense->id,
                $expense->reference_no ?? 'N/A',
                $expense->project->name,
                $expense->category,
                number_format((float) $expense->amount, 2, '.', ''),
                $expense->expense_date->format('Y-m-d'),
                strtoupper((string) $expense->status),
                $expense->user->name ?? 'N/A',
                $expense->attachment_path ? 'Yes' : 'No',
                $expense->description ?? '',
            ]),
        );
    }
}
