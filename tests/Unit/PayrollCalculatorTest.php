<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Services\Payroll\PayrollCalculator;
use Tests\TestCase;

class PayrollCalculatorTest extends TestCase
{
    public function test_zero_and_negative_taxable_income_yield_zero_tax(): void
    {
        $calc = new PayrollCalculator;

        $this->assertSame(0.0, $calc->incomeTax(0.0));
        $this->assertSame(0.0, $calc->incomeTax(-500.0));
    }

    public function test_absent_days_and_negative_inputs_are_clamped_safely(): void
    {
        $calc = new PayrollCalculator;

        $slip = $calc->payslip([
            'basic_salary' => 9_000.0,
            'absent_days' => 45.0,
            'taxable_allowances' => -100.0,
            'non_taxable_allowances' => -50.0,
            'overtime' => -25.0,
            'other_deductions' => -10.0,
        ]);

        $this->assertSame(30.0, $slip['absent_days']);
        $this->assertSame(9_000.0, $slip['absence_deduction']);
        $this->assertSame(0.0, $slip['earned_basic']);
        $this->assertSame(0.0, $slip['taxable_allowances']);
        $this->assertSame(0.0, $slip['non_taxable_allowances']);
        $this->assertSame(0.0, $slip['overtime']);
        $this->assertSame(0.0, $slip['other_deductions']);
        $this->assertSame(0.0, $slip['net_pay']);
    }
}

