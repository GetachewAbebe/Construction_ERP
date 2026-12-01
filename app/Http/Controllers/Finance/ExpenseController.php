<?php

declare(strict_types=1);

namespace App\Http\Controllers\Finance;

use App\Enums\ExpenseStatus;
use App\Enums\ProjectStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Finance\PayExpenseRequest;
use App\Http\Requests\Finance\StoreExpenseRequest;
use App\Http\Requests\Finance\UpdateExpenseRequest;
use App\Mail\NewExpenseRequestMail;
use App\Models\Expense;
use App\Models\Project;
use App\Models\ProjectCostCode;
use App\Models\User;
use App\Notifications\ExpenseStatusNotification;
use App\Services\Approvals\ApprovalException;
use App\Services\Ledger\Postings\ExpensePostings;
use App\Services\PrivateFiles;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ExpenseController extends Controller
{
    public function __construct(private readonly ExpensePostings $expensePostings) {}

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
                    $sub->where('category', 'like', "%{$search}%")
                        ->orWhere('description', 'like', "%{$search}%")
                        ->orWhere('reference_no', 'like', "%{$search}%")
                        ->orWhereHas('project', fn ($pq) => $pq->where('name', 'like', "%{$search}%"));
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
    public function store(StoreExpenseRequest $request, PrivateFiles $files): RedirectResponse
    {
        $validated = $request->validated();

        /** @var Project $project */
        $project = Project::findOrFail($validated['project_id']);

        // Remaining budget = total budget minus active and approved expenses (excluding rejected).
        $alreadySpent = (float) $project->expenses()
            ->whereIn('status', [ExpenseStatus::Pending->value, ExpenseStatus::Approved->value])
            ->sum('amount');
        $remaining = (float) $project->budget - $alreadySpent;

        if ((float) $validated['amount'] > $remaining) {
            return back()->withInput()->withErrors([
                'amount' => 'Amount exceeds the remaining budget for this project (ETB '.number_format($remaining, 2).' left).',
            ]);
        }

        if ($request->hasFile('attachment')) {
            $validated['attachment_path'] = $files->store($request->file('attachment'), 'expenses');
        }
        unset($validated['attachment']);

        $validated['user_id'] = auth()->id();
        $validated['status'] = ExpenseStatus::Pending->value;
        $expense = $project->expenses()->create($validated);

        // Notify Financial Managers
        /** @var User $requester */
        $requester = Auth::user();
        rescue(function () use ($expense, $requester): void {
            $managers = User::withAnyRole(['FinancialManager']);
            if ($managers->isEmpty()) {
                $managers = User::withAnyRole(['Administrator']);
            }
            if ($managers->isEmpty()) {
                $managers = User::where('id', 1)->get();
            }

            if ($managers->isNotEmpty()) {
                Notification::send($managers, new ExpenseStatusNotification($expense, 'request'));
                foreach ($managers as $manager) {
                    Mail::to($manager->email)->send(new NewExpenseRequestMail($expense, $requester));
                }
            }
        });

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
        $validated = $request->validated();

        DB::transaction(function () use ($expense, $validated) {
            /** @var Expense $locked */
            $locked = Expense::whereKey($expense->id)->lockForUpdate()->firstOrFail();
            if ($locked->status !== ExpenseStatus::Approved->value || $locked->payment_status !== 'unpaid') {
                throw new ApprovalException('Only approved, unpaid expense vouchers can be paid.');
            }

            Gate::authorize('pay', $locked);

            $locked->forceFill($validated + [
                'payment_status' => 'paid',
                'paid_by' => Auth::id(),
            ])->save();

            $this->expensePostings->expensePaid($locked);
        });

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
    public function update(UpdateExpenseRequest $request, Expense $expense, PrivateFiles $files): RedirectResponse
    {
        if ($expense->status !== ExpenseStatus::Pending->value) {
            return redirect()->route('finance.expenses.index')
                ->with('error', 'Processed or approved expenses cannot be edited.');
        }

        $validated = $request->validated();

        /** @var Project $project */
        $project = Project::findOrFail($validated['project_id']);

        // Remaining budget excludes the expense being edited and excludes rejected expenses.
        $alreadySpent = (float) $project->expenses()
            ->where('id', '!=', $expense->id)
            ->whereIn('status', [ExpenseStatus::Pending->value, ExpenseStatus::Approved->value])
            ->sum('amount');
        $remaining = (float) $project->budget - $alreadySpent;

        if ((float) $validated['amount'] > $remaining) {
            return back()->withInput()->withErrors([
                'amount' => 'Amount exceeds the remaining budget for this project (ETB '.number_format($remaining, 2).' left).',
            ]);
        }

        if ($request->hasFile('attachment')) {
            $files->delete($expense->attachment_path);
            $validated['attachment_path'] = $files->store($request->file('attachment'), 'expenses');
        }
        unset($validated['attachment']);

        $expense->update($validated);

        return redirect()->route('finance.expenses.index')
            ->with('success', 'Field expenditure parameters redefined successfully.');
    }

    /**
     * Remove the specified expenditure asset from database memory tracking.
     */
    public function destroy(Expense $expense): RedirectResponse
    {
        if ($expense->status !== ExpenseStatus::Pending->value) {
            return redirect()->route('finance.expenses.index')
                ->with('error', 'Processed or approved expenses cannot be deleted.');
        }

        $expense->delete();

        return redirect()->route('finance.expenses.index')
            ->with('success', 'Transaction entry removed. Capital recovered to portfolio allocation ledger.');
    }

    /**
     * Stream out full expenditure transactions as a CSV report file.
     */
    public function exportCsv(Request $request): StreamedResponse
    {
        $query = Expense::with(['project', 'user']);

        if ($request->filled('q')) {
            $search = $request->input('q');
            $query->where(function ($q) use ($search) {
                $q->where('category', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%");
            });
        }

        if ($request->filled('project_id')) {
            $query->where('project_id', $request->input('project_id'));
        }

        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }

        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="expenses_export_'.date('Y-m-d_His').'.csv"',
            'Pragma' => 'no-cache',
            'Cache-Control' => 'must-revalidate, post-check=0, pre-check=0',
            'Expires' => '0',
        ];

        $callback = function () use ($query) {
            $file = fopen('php://output', 'w');
            if ($file === false) {
                return;
            }
            // Write UTF-8 BOM for Microsoft Excel compatibility
            fwrite($file, "\xEF\xBB\xBF");

            fputcsv($file, ['ID', 'Reference No', 'Project', 'Category', 'Amount (ETB)', 'Date', 'Status', 'Logged By', 'Receipt Attached', 'Description']);

            $query->orderByDesc('expense_date')->chunk(200, function ($expenses) use ($file) {
                foreach ($expenses as $expense) {
                    fputcsv($file, [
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
                    ]);
                }
            });

            fclose($file);
        };

        return response()->stream($callback, 200, $headers);
    }
}
