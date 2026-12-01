<?php

declare(strict_types=1);

namespace App\Services\Payroll;

use App\Enums\PayrollRunStatus;
use App\Models\Employee;
use App\Models\PayrollLine;
use App\Models\PayrollRun;
use App\Models\User;
use App\Services\Approvals\ApprovalException;
use App\Services\Ledger\Ledger;
use App\Services\Ledger\Postings\PayrollPostings;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

/**
 * Monthly payroll: draft -> approved (posts payroll to the ledger) -> paid (posts cash out).
 *
 * @phpstan-type SalaryPaymentData array{paid_at: string, payment_method: string, payment_reference?: string|null}
 */
class PayrollService
{
    public function __construct(
        private readonly PayrollCalculator $calculator,
        private readonly PayrollPostings $payrollPostings,
    ) {}

    /**
     * Start a draft run for a month with every active, salaried employee.
     */
    public function createRun(int $year, int $month, User $preparer): PayrollRun
    {
        Gate::forUser($preparer)->authorize('create', PayrollRun::class);

        if (PayrollRun::where('period_year', $year)->where('period_month', $month)->exists()) {
            throw ValidationException::withMessages(['period' => sprintf('A payroll run for %04d-%02d already exists.', $year, $month)]);
        }

        $start = Carbon::parse(sprintf('%04d-%02d-01', $year, $month))->startOfDay();

        return DB::transaction(function () use ($year, $month, $start, $preparer) {
            $run = PayrollRun::create([
                'run_no' => sprintf('PAY-%04d-%02d', $year, $month),
                'period_year' => $year,
                'period_month' => $month,
                'period_start' => $start->toDateString(),
                'period_end' => $start->copy()->endOfMonth()->toDateString(),
                'status' => PayrollRunStatus::Draft,
                'prepared_by' => $preparer->id,
            ]);

            $employees = Employee::with(['department_rel', 'position_rel'])->whereIn('status', ['Active', 'On Leave'])
                ->where('salary', '>', 0)
                ->whereDate('hire_date', '<=', $start->copy()->endOfMonth())
                ->orderBy('first_name')
                ->get();

            foreach ($employees as $employee) {
                $values = $this->calculator->payslip(['basic_salary' => (float) $employee->salary]);
                PayrollLine::create($values + [
                    'payroll_run_id' => $run->id,
                    'employee_id' => $employee->id,
                    'employee_name' => $employee->name,
                    'position' => $employee->position,
                    'department' => $employee->department,
                    'tin_number' => $employee->tin_number,
                    'pension_number' => $employee->pension_number,
                    'bank_name' => $employee->bank_name,
                    'bank_account' => $employee->bank_account,
                ]);
            }

            $this->refreshTotals($run);

            return $run;
        });
    }

    /**
     * @param  array{absent_days?: float|int|string|null, taxable_allowances?: float|int|string|null, non_taxable_allowances?: float|int|string|null, overtime?: float|int|string|null, other_deductions?: float|int|string|null, other_deductions_note?: string|null}  $data
     */
    public function updateLine(PayrollLine $line, array $data): PayrollLine
    {
        return DB::transaction(function () use ($line, $data) {
            /** @var PayrollRun $run */
            $run = PayrollRun::whereKey($line->payroll_run_id)->lockForUpdate()->firstOrFail();
            if ($run->status !== PayrollRunStatus::Draft) {
                throw new ApprovalException("Payroll {$run->run_no} is {$run->status->label()}; payslips can only be changed while it is a draft.");
            }

            $values = $this->calculator->payslip([
                'basic_salary' => (float) $line->basic_salary,
                'absent_days' => (float) ($data['absent_days'] ?? $line->absent_days),
                'taxable_allowances' => (float) ($data['taxable_allowances'] ?? $line->taxable_allowances),
                'non_taxable_allowances' => (float) ($data['non_taxable_allowances'] ?? $line->non_taxable_allowances),
                'overtime' => (float) ($data['overtime'] ?? $line->overtime),
                'other_deductions' => (float) ($data['other_deductions'] ?? $line->other_deductions),
            ]);
            if ($values['net_pay'] < 0) {
                throw ValidationException::withMessages(['other_deductions' => "Deductions exceed {$line->employee_name}'s pay; net pay cannot be negative."]);
            }

            $line->update($values + ['other_deductions_note' => $data['other_deductions_note'] ?? $line->other_deductions_note]);
            $this->refreshTotals($run);

            return $line;
        });
    }

    public function removeLine(PayrollLine $line): void
    {
        DB::transaction(function () use ($line) {
            /** @var PayrollRun $run */
            $run = PayrollRun::whereKey($line->payroll_run_id)->lockForUpdate()->firstOrFail();
            if ($run->status !== PayrollRunStatus::Draft) {
                throw new ApprovalException('Employees can only be removed from a draft payroll.');
            }
            $line->delete();
            $this->refreshTotals($run);
        });
    }

    public function deleteDraft(PayrollRun $run): void
    {
        if ($run->status !== PayrollRunStatus::Draft) {
            throw new ApprovalException("Payroll {$run->run_no} is {$run->status->label()} and cannot be deleted.");
        }
        $run->delete();
    }

    public function approve(PayrollRun $run, User $approver): void
    {
        DB::transaction(function () use ($run, $approver) {
            /** @var PayrollRun $locked */
            $locked = PayrollRun::whereKey($run->id)->lockForUpdate()->firstOrFail();
            if ($locked->status !== PayrollRunStatus::Draft) {
                throw new ApprovalException("Payroll {$locked->run_no} is {$locked->status->label()} and is not awaiting approval.");
            }
            if (! $locked->lines()->exists()) {
                throw new ApprovalException('The payroll has no employees.');
            }

            Gate::forUser($approver)->authorize('approve', $locked);

            $this->refreshTotals($locked);
            $locked->update(['status' => PayrollRunStatus::Approved, 'approved_by' => $approver->id, 'approved_at' => now()]);
            $this->payrollPostings->payrollApproved($locked);
        });
    }

    /**
     * @param  SalaryPaymentData  $data
     */
    public function markPaid(PayrollRun $run, array $data, User $payer): void
    {
        DB::transaction(function () use ($run, $data, $payer) {
            /** @var PayrollRun $locked */
            $locked = PayrollRun::whereKey($run->id)->lockForUpdate()->firstOrFail();
            if ($locked->status !== PayrollRunStatus::Approved) {
                throw new ApprovalException("Payroll {$locked->run_no} must be approved (and not yet paid) before it is paid.");
            }

            $locked->update([
                'status' => PayrollRunStatus::Paid,
                'paid_at' => $data['paid_at'],
                'paid_by' => $payer->id,
                'payment_method' => $data['payment_method'],
                'payment_reference' => $data['payment_reference'] ?? null,
            ]);
            $this->payrollPostings->payrollPaid($locked);
        });
    }

    private function refreshTotals(PayrollRun $run): void
    {
        $sum = fn (string $col) => Ledger::toCents((float) $run->lines()->sum($col)) / 100;

        $run->update([
            'total_gross' => $sum('gross_pay'),
            'total_income_tax' => $sum('income_tax'),
            'total_employee_pension' => $sum('employee_pension'),
            'total_employer_pension' => $sum('employer_pension'),
            'total_other_deductions' => $sum('other_deductions'),
            'total_net_pay' => $sum('net_pay'),
        ]);
    }
}
