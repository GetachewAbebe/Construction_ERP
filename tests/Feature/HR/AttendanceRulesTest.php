<?php

declare(strict_types=1);

namespace Tests\Feature\HR;

use App\Models\Attendance;
use App\Models\Employee;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Symfony\Component\HttpFoundation\Response;
use Tests\TestCase;

class AttendanceRulesTest extends TestCase
{
    use RefreshDatabase;

    private Employee $employee;

    protected function setUp(): void
    {
        parent::setUp();

        $hr = User::factory()->create()->refresh();
        $hr->assignRole('HumanResourceManager');
        $this->actingAs($hr);
        $this->employee = Employee::create(['first_name' => 'Abebe', 'last_name' => 'Kebede', 'email' => 'a@example.com', 'hire_date' => '2025-01-01', 'status' => 'Active']);
    }

    /** @return TestResponse<Response> */
    private function press(string $time, string $session, string $action): TestResponse
    {
        $this->travelTo("2026-11-24 {$time}");

        return $this->postJson(route('hr.attendance.toggle'), ['employee_id' => $this->employee->id, 'date' => '2026-11-24', 'session' => $session, 'action' => $action])->assertOk();
    }

    private function record(): Attendance
    {
        return Attendance::where('employee_id', $this->employee->id)->firstOrFail();
    }

    public function test_arrival_is_judged_at_the_actual_time(): void
    {
        foreach (['08:00:00' => 'present', '08:30:40' => 'present', '08:31:00' => 'late', '11:00:00' => 'late'] as $time => $status) {
            Attendance::query()->delete();
            $this->press($time, 'morning', 'check-in')->assertJson(['status' => $status]);
            $this->assertSame(substr($time, 0, 5), $this->record()->clock_in?->format('H:i'));
            $this->assertEquals(0.5, (float) $this->record()->total_credit, 'Late still earns the morning.');
        }
    }

    public function test_a_full_day_earns_a_full_credit(): void
    {
        $this->press('08:15:00', 'morning', 'check-in');
        $this->press('17:30:00', 'afternoon', 'check-out')->assertJson(['status' => 'present']);

        $this->assertEquals(1.0, (float) $this->record()->total_credit);
        $this->assertSame('17:30', $this->record()->clock_out?->format('H:i'));
    }

    public function test_leaving_early_keeps_the_time_but_not_the_afternoon(): void
    {
        $this->press('08:15:00', 'morning', 'check-in');
        $this->press('15:00:00', 'afternoon', 'check-out')->assertJson(['status' => 'absent']);

        $this->assertSame('15:00', $this->record()->clock_out?->format('H:i'));
        $this->assertEquals(0.5, (float) $this->record()->total_credit);
    }

    public function test_the_attendance_settings_apply(): void
    {
        $admin = User::factory()->create()->refresh();
        $admin->assignRole('Administrator');
        $this->actingAs($admin)->post(route('admin.attendance-settings.update'), ['shift_start_time' => '09:00', 'shift_end_time' => '17:00', 'grace_period_minutes' => 15])->assertSessionHasNoErrors();

        $this->press('09:15:00', 'morning', 'check-in')->assertJson(['status' => 'present']);
        $this->press('16:45:00', 'afternoon', 'check-out')->assertJson(['status' => 'present']);
        Attendance::query()->delete();
        $this->press('09:16:00', 'morning', 'check-in')->assertJson(['status' => 'late']);
        $this->press('16:44:00', 'afternoon', 'check-out')->assertJson(['status' => 'absent']);
    }

    public function test_checking_out_never_invents_a_check_in(): void
    {
        $this->press('17:45:00', 'afternoon', 'check-out');

        $this->assertNull($this->record()->clock_in);
        $this->assertSame('absent', $this->record()->morning_status);
        $this->assertEquals(0.5, (float) $this->record()->total_credit);
    }

    public function test_a_mark_can_be_taken_back_reset_or_set_to_leave(): void
    {
        $this->press('08:15:00', 'morning', 'check-in');
        $this->press('08:20:00', 'morning', 'check-in')->assertJson(['status' => 'absent']);
        $this->press('08:25:00', 'morning', 'leave')->assertJson(['status' => 'leave']);
        $this->press('08:26:00', 'morning', 'reset')->assertJson(['status' => 'absent']);
        $this->assertSame(1, Attendance::count());
    }
}
