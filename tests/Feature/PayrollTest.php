<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Employee;
use App\Models\JournalEntry;
use App\Models\PayrollLine;
use App\Models\PayrollRun;
use App\Models\User;
use App\Services\Ledger\LedgerReports;
use App\Services\Payroll\PayrollCalculator;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class PayrollTest extends TestCase
{
    use RefreshDatabase;

    private User $hr;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        foreach (['Administrator', 'HumanResourceManager', 'FinancialManager', 'InventoryManager'] as $role) {
            Role::firstOrCreate(['name' => $role, 'guard_name' => 'web']);
        }
        $this->hr = $this->userWithRole('HumanResourceManager');
        $this->admin = $this->userWithRole('Administrator');
    }

    private function userWithRole(string $role): User
    {
        $u = User::factory()->create(['role' => $role]);
        $u->assignRole($role);

        return $u;
    }

    private function employee(string $first, float $salary, string $status = 'Active'): Employee
    {
        return Employee::create([
            'first_name' => $first, 'last_name' => 'Test', 'email' => strtolower($first).'@example.com',
            'hire_date' => now()->subYear()->toDateString(), 'status' => $status, 'salary' => $salary,
            'position' => 'Engineer', 'tin_number' => '0012345678',
        ]);
    }

    public function test_income_tax_brackets(): void
    {
        $calc = app(PayrollCalculator::class);

        $this->assertSame(0.0, $calc->incomeTax(2_000));
        $this->assertSame(150.0, $calc->incomeTax(3_000));     // 15% - 300
        $this->assertSame(500.0, $calc->incomeTax(5_000));     // 20% - 500
        $this->assertSame(1_150.0, $calc->incomeTax(8_000));   // 25% - 850
        $this->assertSame(2_250.0, $calc->incomeTax(12_000));  // 30% - 1,350
        $this->assertSame(4_950.0, $calc->incomeTax(20_000));  // 35% - 2,050
    }

    public function test_payslip_arithmetic(): void
    {
        $slip = app(PayrollCalculator::class)->payslip([
            'basic_salary' => 10_000, 'absent_days' => 3, 'taxable_allowances' => 1_000,
            'non_taxable_allowances' => 500, 'overtime' => 0, 'other_deductions' => 200,
        ]);

        $this->assertSame(1_000.0, $slip['absence_deduction']);  // 10,000 / 30 x 3
        $this->assertSame(9_000.0, $slip['earned_basic']);
        $this->assertSame(10_500.0, $slip['gross_pay']);
        $this->assertSame(10_000.0, $slip['taxable_income']);    // non-taxable allowance excluded
        $this->assertSame(1_650.0, $slip['income_tax']);
        $this->assertSame(630.0, $slip['employee_pension']);     // 7% of earned basic
        $this->assertSame(990.0, $slip['employer_pension']);     // 11%
        $this->assertSame(8_020.0, $slip['net_pay']);            // 10,500 - 1,650 - 630 - 200
    }

    public function test_prepare_approve_and_pay_posts_payroll_to_the_ledger(): void
    {
        $abebe = $this->employee('Abebe', 12_000);
        $this->employee('Sara', 8_000);
        $this->employee('Former', 9_000, 'Terminated');
        $this->employee('Volunteer', 0);

        $this->actingAs($this->hr)->post(route('payroll.store'), ['period' => '2026-10'])->assertSessionHasNoErrors();
        $run = PayrollRun::firstOrFail();
        $this->assertSame('PAY-2026-10', $run->run_no);
        $this->assertSame(2, $run->lines()->count(), 'Only active, salaried employees are included.');

        // One run per month.
        $this->actingAs($this->hr)->post(route('payroll.store'), ['period' => '2026-10'])->assertSessionHasErrors('period');

        // Abebe: 2 days absent and a 300 ETB advance recovery.
        $line = PayrollLine::where('employee_id', $abebe->id)->firstOrFail();
        $this->actingAs($this->hr)->put(route('payroll.lines.update', [$run, $line]), ['absent_days' => 2, 'other_deductions' => 300, 'other_deductions_note' => 'Salary advance'])
            ->assertSessionHas('success');
        $line = PayrollLine::findOrFail($line->id);
        $this->assertEquals(11_200, (float) $line->gross_pay);       // 12,000 - 800
        $this->assertEquals(2_010, (float) $line->income_tax);       // 11,200 x 30% - 1,350
        $this->assertEquals(784, (float) $line->employee_pension);
        $this->assertEquals(8_106, (float) $line->net_pay);          // 11,200 - 2,010 - 784 - 300

        // Net pay can never go negative.
        $this->actingAs($this->hr)->put(route('payroll.lines.update', [$run, $line]), ['other_deductions' => 50_000])
            ->assertSessionHasErrors('other_deductions');

        // Preparer cannot approve; finance is not a payroll approver; an administrator approves.
        $this->actingAs($this->hr)->post(route('payroll.approve', $run))->assertSessionHas('error');
        $this->actingAs($this->userWithRole('FinancialManager'))->post(route('payroll.approve', $run))->assertSessionHas('error');
        $this->actingAs($this->admin)->post(route('payroll.approve', $run))->assertSessionHas('success');

        $run = PayrollRun::findOrFail($run->id);
        $this->assertSame('approved', $run->status->value);
        // Sara 8,000: tax 1,150, pension 560 -> net 6,290.
        $this->assertEquals(19_200, (float) $run->total_gross);
        $this->assertEquals(3_160, (float) $run->total_income_tax);
        $this->assertEquals(14_396, (float) $run->total_net_pay);

        $entry = JournalEntry::where('source_type', PayrollRun::class)->where('event', 'approved')->firstOrFail();
        $lines = $entry->lines()->with('account')->get()->mapWithKeys(fn ($l) => [$l->account->code => [(float) $l->debit, (float) $l->credit]])->all();
        $this->assertEquals([
            '5210' => [19_200.0, 0.0],   // gross salaries
            '5220' => [2_112.0, 0.0],    // employer pension 11% of 19,200
            '2220' => [0.0, 3_160.0],    // PAYE to remit
            '2230' => [0.0, 3_456.0],    // pension 7% (1,344) + 11% (2,112)
            '2250' => [0.0, 300.0],      // advance recovered
            '2240' => [0.0, 14_396.0],   // net owed to staff
        ], $lines);

        // Approved payslips are frozen.
        $this->actingAs($this->hr)->put(route('payroll.lines.update', [$run, $line]), ['absent_days' => 0])->assertSessionHas('error');

        $this->actingAs($this->hr)->post(route('payroll.pay', $run), ['paid_at' => now()->toDateString(), 'payment_method' => 'Bank Transfer', 'payment_reference' => 'CBE-BATCH-77'])
            ->assertSessionHas('success');
        $this->assertSame('paid', PayrollRun::findOrFail($run->id)->status->value);

        $reports = app(LedgerReports::class);
        $this->assertSame(0.0, $reports->accountBalance('salaries_payable'));
        $this->assertSame(-14_396.0, $reports->accountBalance('bank'));
        $this->assertTrue($reports->trialBalance()['balanced']);
    }

    public function test_pages_render_and_access_is_restricted(): void
    {
        $this->employee('Abebe', 12_000);
        $this->actingAs($this->hr)->post(route('payroll.store'), ['period' => '2026-11']);
        $run = PayrollRun::firstOrFail();
        $line = $run->lines()->firstOrFail();

        $this->actingAs($this->hr)->get(route('payroll.index'))->assertOk()->assertInertia(fn ($p) => $p->component('Payroll/Index'));
        $this->actingAs($this->admin)->get(route('payroll.show', $run))->assertOk()->assertInertia(fn ($p) => $p->component('Payroll/Show')->where('canApprove', true));
        $this->actingAs($this->hr)->get(route('payroll.payslip', [$run, $line]))->assertOk()->assertInertia(fn ($p) => $p->component('Payroll/Payslip'));

        $this->actingAs($this->userWithRole('InventoryManager'))->get(route('payroll.index'))->assertForbidden();
    }
}
