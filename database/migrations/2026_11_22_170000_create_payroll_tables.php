<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Monthly payroll: runs (one per month), payslip lines with tax and pension,
 * approval posting to the ledger, and payment.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payroll_runs', function (Blueprint $table) {
            $table->id();
            $table->string('run_no', 30)->unique();            // PAY-2026-11
            $table->unsignedSmallInteger('period_year');
            $table->unsignedTinyInteger('period_month');
            $table->date('period_start');
            $table->date('period_end');
            $table->string('status', 20)->default('draft');     // draft, approved, paid
            $table->decimal('total_gross', 15, 2)->default(0);
            $table->decimal('total_income_tax', 15, 2)->default(0);
            $table->decimal('total_employee_pension', 15, 2)->default(0);
            $table->decimal('total_employer_pension', 15, 2)->default(0);
            $table->decimal('total_other_deductions', 15, 2)->default(0);
            $table->decimal('total_net_pay', 15, 2)->default(0);
            $table->foreignId('prepared_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('approved_at')->nullable();
            $table->date('paid_at')->nullable();
            $table->foreignId('paid_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('payment_method', 50)->nullable();
            $table->string('payment_reference', 100)->nullable();
            $table->timestamps();

            $table->unique(['period_year', 'period_month']);
        });

        Schema::create('payroll_lines', function (Blueprint $table) {
            $table->id();
            $table->foreignId('payroll_run_id')->constrained('payroll_runs')->cascadeOnDelete();
            $table->foreignId('employee_id')->constrained('employees')->restrictOnDelete();
            // Snapshot of the employee at the time of the run (payslips must not change later).
            $table->string('employee_name');
            $table->string('position')->nullable();
            $table->string('department')->nullable();
            $table->string('tin_number')->nullable();
            $table->string('pension_number')->nullable();
            $table->string('bank_name')->nullable();
            $table->string('bank_account')->nullable();
            // Earnings
            $table->decimal('basic_salary', 14, 2);
            $table->decimal('absent_days', 5, 2)->default(0);
            $table->decimal('absence_deduction', 14, 2)->default(0);
            $table->decimal('earned_basic', 14, 2);
            $table->decimal('taxable_allowances', 14, 2)->default(0);
            $table->decimal('non_taxable_allowances', 14, 2)->default(0);
            $table->decimal('overtime', 14, 2)->default(0);
            $table->decimal('gross_pay', 14, 2);
            // Deductions
            $table->decimal('taxable_income', 14, 2);
            $table->decimal('income_tax', 14, 2);
            $table->decimal('employee_pension', 14, 2);
            $table->decimal('employer_pension', 14, 2);
            $table->decimal('other_deductions', 14, 2)->default(0);
            $table->string('other_deductions_note')->nullable();
            $table->decimal('net_pay', 14, 2);
            $table->timestamps();

            $table->unique(['payroll_run_id', 'employee_id']);
        });

        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE payroll_lines ADD CONSTRAINT payroll_lines_net_check CHECK (net_pay >= 0)');
        }

        $now = now();
        DB::table('ledger_accounts')->insertOrIgnore([
            ['code' => '2220', 'name' => 'Employment Income Tax Payable', 'type' => 'liability', 'is_system' => true, 'is_active' => true, 'created_at' => $now, 'updated_at' => $now],
            ['code' => '2230', 'name' => 'Pension Contributions Payable', 'type' => 'liability', 'is_system' => true, 'is_active' => true, 'created_at' => $now, 'updated_at' => $now],
            ['code' => '2240', 'name' => 'Salaries Payable', 'type' => 'liability', 'is_system' => true, 'is_active' => true, 'created_at' => $now, 'updated_at' => $now],
            ['code' => '2250', 'name' => 'Other Payroll Deductions Payable', 'type' => 'liability', 'is_system' => true, 'is_active' => true, 'created_at' => $now, 'updated_at' => $now],
            ['code' => '5210', 'name' => 'Staff Salaries & Allowances', 'type' => 'expense', 'is_system' => true, 'is_active' => true, 'created_at' => $now, 'updated_at' => $now],
            ['code' => '5220', 'name' => 'Employer Pension Contribution', 'type' => 'expense', 'is_system' => true, 'is_active' => true, 'created_at' => $now, 'updated_at' => $now],
        ]);
    }

    public function down(): void
    {
        Schema::dropIfExists('payroll_lines');
        Schema::dropIfExists('payroll_runs');
        DB::table('ledger_accounts')->whereIn('code', ['2220', '2230', '2240', '2250', '5210', '5220'])
            ->whereNotExists(fn ($q) => $q->select(DB::raw(1))->from('journal_lines')->whereColumn('journal_lines.ledger_account_id', 'ledger_accounts.id'))
            ->delete();
    }
};
