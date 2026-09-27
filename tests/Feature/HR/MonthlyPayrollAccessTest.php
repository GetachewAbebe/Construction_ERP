<?php

declare(strict_types=1);

namespace Tests\Feature\HR;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class MonthlyPayrollAccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_financial_manager_can_access_staff_monthly_payroll_summary(): void
    {
        Role::findOrCreate('Financial Manager', 'web');
        Role::findOrCreate('FinancialManager', 'web');

        $financeUser = User::factory()->create([
            'role' => 'Financial Manager',
        ]);
        $financeUser->assignRole('Financial Manager');

        $response = $this->actingAs($financeUser)->get(route('hr.attendance.monthly-summary'));

        $response->assertStatus(200);
    }

    public function test_financial_manager_can_access_weekly_salary(): void
    {
        Role::findOrCreate('Financial Manager', 'web');

        $financeUser = User::factory()->create([
            'role' => 'Financial Manager',
        ]);
        $financeUser->assignRole('Financial Manager');

        $response = $this->actingAs($financeUser)->get(route('hr.attendance.weekly-salary'));

        $response->assertStatus(200);
    }

    public function test_financial_manager_can_export_monthly_payroll_summary(): void
    {
        Role::findOrCreate('Financial Manager', 'web');

        $financeUser = User::factory()->create([
            'role' => 'Financial Manager',
        ]);
        $financeUser->assignRole('Financial Manager');

        $response = $this->actingAs($financeUser)->get(route('hr.attendance.monthly-summary.export'));

        $response->assertStatus(200);
        $response->assertHeader('content-type', 'text/csv; charset=UTF-8');
    }

    public function test_hr_manager_can_access_staff_monthly_payroll_summary(): void
    {
        Role::findOrCreate('Human Resource Manager', 'web');

        $hrUser = User::factory()->create([
            'role' => 'Human Resource Manager',
        ]);
        $hrUser->assignRole('Human Resource Manager');

        $response = $this->actingAs($hrUser)->get(route('hr.attendance.monthly-summary'));

        $response->assertStatus(200);
    }

    public function test_financial_manager_cannot_access_operational_daily_attendance_sheet(): void
    {
        Role::findOrCreate('Financial Manager', 'web');

        $financeUser = User::factory()->create([
            'role' => 'Financial Manager',
        ]);
        $financeUser->assignRole('Financial Manager');

        $response = $this->actingAs($financeUser)->get(route('hr.attendance.daily-sheet'));

        $response->assertStatus(403);
    }
}
