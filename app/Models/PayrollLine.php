<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * One employee's payslip within a payroll run.
 *
 * @property int $id
 * @property int $payroll_run_id
 * @property int $employee_id
 * @property string $employee_name
 * @property string $basic_salary
 * @property string $absent_days
 * @property string $taxable_allowances
 * @property string $non_taxable_allowances
 * @property string $overtime
 * @property string $other_deductions
 * @property string $gross_pay
 * @property string $income_tax
 * @property string $employee_pension
 * @property string $employer_pension
 * @property string $net_pay
 * @property-read PayrollRun $run
 */
class PayrollLine extends Model
{
    protected $fillable = [
        'payroll_run_id', 'employee_id', 'employee_name', 'position', 'department', 'tin_number',
        'pension_number', 'bank_name', 'bank_account', 'basic_salary', 'absent_days', 'absence_deduction',
        'earned_basic', 'taxable_allowances', 'non_taxable_allowances', 'overtime', 'gross_pay',
        'taxable_income', 'income_tax', 'employee_pension', 'employer_pension', 'other_deductions',
        'other_deductions_note', 'net_pay',
    ];

    protected $casts = [
        'basic_salary' => 'decimal:2', 'absent_days' => 'decimal:2', 'absence_deduction' => 'decimal:2',
        'earned_basic' => 'decimal:2', 'taxable_allowances' => 'decimal:2', 'non_taxable_allowances' => 'decimal:2',
        'overtime' => 'decimal:2', 'gross_pay' => 'decimal:2', 'taxable_income' => 'decimal:2',
        'income_tax' => 'decimal:2', 'employee_pension' => 'decimal:2', 'employer_pension' => 'decimal:2',
        'other_deductions' => 'decimal:2', 'net_pay' => 'decimal:2',
    ];

    /**
     * @return BelongsTo<PayrollRun, $this>
     */
    public function run(): BelongsTo
    {
        return $this->belongsTo(PayrollRun::class, 'payroll_run_id');
    }

    /**
     * @return BelongsTo<Employee, $this>
     */
    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }
}
