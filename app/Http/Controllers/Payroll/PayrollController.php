<?php

declare(strict_types=1);

namespace App\Http\Controllers\Payroll;

use App\Enums\PayrollRunStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Payroll\PayPayrollRequest;
use App\Http\Requests\Payroll\StorePayrollRunRequest;
use App\Http\Requests\Payroll\UpdatePayslipRequest;
use App\Models\PayrollLine;
use App\Models\PayrollRun;
use App\Models\User;
use App\Services\Payroll\PayrollService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class PayrollController extends Controller
{
    public function __construct(private readonly PayrollService $payroll) {}

    public function index(): Response
    {
        return Inertia::render('Payroll/Index', [
            'runs' => PayrollRun::withCount('lines')
                ->with(['preparer:id,first_name,last_name', 'approver:id,first_name,last_name'])
                ->orderByDesc('period_year')->orderByDesc('period_month')
                ->get(),
            'nextPeriod' => now()->format('Y-m'),
        ]);
    }

    public function store(StorePayrollRunRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        [$year, $month] = array_map('intval', explode('-', $validated['period']));

        /** @var User $user */
        $user = Auth::user();
        $run = $this->payroll->createRun($year, $month, $user);

        return redirect()->route('payroll.show', $run)->with('success', "Draft payroll {$run->run_no} created. Review absences, allowances and deductions, then send it for approval.");
    }

    public function show(PayrollRun $run): Response
    {
        $run->load(['lines', 'preparer:id,first_name,last_name', 'approver:id,first_name,last_name']);

        return Inertia::render('Payroll/Show', [
            'run' => $run,
            'canApprove' => $run->status === PayrollRunStatus::Draft
                && Gate::allows('approve', $run),
            'rates' => [
                'employee_pension' => (float) config('payroll.employee_pension_rate'),
                'employer_pension' => (float) config('payroll.employer_pension_rate'),
                'days_per_month' => (int) config('payroll.days_per_month'),
            ],
        ]);
    }

    public function updateLine(UpdatePayslipRequest $request, PayrollRun $run, PayrollLine $line): RedirectResponse
    {
        $validated = $request->validated();
        $this->payroll->updateLine($line, $validated);

        return back()->with('success', "Payslip for {$line->employee_name} updated.");
    }

    public function destroyLine(PayrollRun $run, PayrollLine $line): RedirectResponse
    {
        $this->payroll->removeLine($line);

        return back()->with('success', "{$line->employee_name} removed from {$run->run_no}.");
    }

    public function destroy(PayrollRun $run): RedirectResponse
    {
        $this->payroll->deleteDraft($run);

        return redirect()->route('payroll.index')->with('success', "Draft payroll {$run->run_no} deleted.");
    }

    public function approve(PayrollRun $run): RedirectResponse
    {
        /** @var User $user */
        $user = Auth::user();
        $this->payroll->approve($run, $user);

        return back()->with('success', "Payroll {$run->run_no} approved and posted to the ledger.");
    }

    public function pay(PayPayrollRequest $request, PayrollRun $run): RedirectResponse
    {
        $validated = $request->payload();
        /** @var User $user */
        $user = Auth::user();
        $this->payroll->markPaid($run, $validated, $user);

        return back()->with('success', "Salary payment for {$run->run_no} recorded.");
    }

    public function payslip(PayrollRun $run, PayrollLine $line): Response
    {
        return Inertia::render('Payroll/Payslip', ['run' => $run->only(['id', 'run_no', 'period_year', 'period_month', 'status', 'paid_at']), 'line' => $line]);
    }
}
