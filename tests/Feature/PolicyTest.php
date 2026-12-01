<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\Attendance;
use App\Models\DailyProgressReport;
use App\Models\Employee;
use App\Models\Expense;
use App\Models\FiscalPeriod;
use App\Models\InventoryItem;
use App\Models\InventoryLoan;
use App\Models\LeaveRequest;
use App\Models\MusterRoll;
use App\Models\Project;
use App\Models\PurchaseRequisition;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use PHPUnit\Framework\Attributes\DataProvider;
use Spatie\Permission\Models\Permission;
use Tests\TestCase;

class PolicyTest extends TestCase
{
    use RefreshDatabase;

    private Project $project;

    private Employee $employee;

    protected function setUp(): void
    {
        parent::setUp();

        $this->project = Project::create(['name' => 'Bole Tower', 'budget' => 1_000_000, 'status' => 'in_progress']);
        $this->employee = Employee::create(['first_name' => 'Abebe', 'last_name' => 'Kebede', 'email' => 'abebe@example.com', 'hire_date' => '2025-01-01', 'status' => 'Active']);
    }

    private function user(string $role): User
    {
        $user = User::factory()->create(['role' => $role]);
        $user->assignRole($role);

        return $user;
    }

    private function expense(?User $by = null): Expense
    {
        return Expense::create(['project_id' => $this->project->id, 'user_id' => ($by ?? User::factory()->create())->id, 'amount' => 1000, 'category' => 'Materials', 'expense_date' => now()->toDateString(), 'status' => 'pending']);
    }

    private function leave(): LeaveRequest
    {
        return LeaveRequest::create(['employee_id' => $this->employee->id, 'start_date' => now()->addDay()->toDateString(), 'end_date' => now()->addDays(2)->toDateString(), 'reason' => 'Rest', 'status' => 'Pending']);
    }

    private function loan(): InventoryLoan
    {
        $item = InventoryItem::firstOrCreate(['item_no' => 'DRILL'], ['name' => 'Drill', 'unit_of_measurement' => 'pcs', 'quantity' => 10, 'store_location' => 'Main', 'in_date' => now()->toDateString()]);

        return InventoryLoan::create(['inventory_item_id' => $item->id, 'employee_id' => $this->employee->id, 'requested_by_user_id' => User::factory()->create()->id, 'quantity' => 1, 'status' => 'pending', 'requested_at' => now()]);
    }

    private function requisition(): PurchaseRequisition
    {
        return PurchaseRequisition::create(['requisition_no' => 'PR-'.uniqid(), 'project_id' => $this->project->id, 'requested_by' => User::factory()->create()->id, 'required_date' => now()->addWeek()->toDateString(), 'status' => 'pending']);
    }

    private function musterRoll(string $status, ?User $by = null): MusterRoll
    {
        return MusterRoll::create(['muster_roll_no' => 'MR-'.uniqid(), 'project_id' => $this->project->id, 'date' => now()->toDateString(), 'status' => $status, 'total_net_amount' => 500, 'created_by' => ($by ?? User::factory()->create())->id]);
    }

    /**
     * @return array<string, array{string, list<string>}>
     */
    public static function approvers(): array
    {
        return [
            'expense' => ['expense', ['Administrator', 'FinancialManager']],
            'leave' => ['leave', ['Administrator', 'HumanResourceManager']],
            'loan' => ['loan', ['Administrator', 'InventoryManager']],
            'requisition' => ['requisition', ['Administrator', 'InventoryManager']],
        ];
    }

    /**
     * @param  list<string>  $approvers
     */
    #[DataProvider('approvers')]
    public function test_only_the_responsible_roles_decide_on_a_request(string $type, array $approvers): void
    {
        foreach (UserRole::values() as $role) {
            $user = $this->user($role);
            $document = $this->{$type}();
            $allowed = in_array($role, $approvers, true);

            $this->assertSame($allowed, $user->can('approveAny', $document::class), "{$role} / {$type} queue");
            $this->assertSame($allowed, $user->can('approve', $document), "{$role} / approve {$type}");
            $this->assertSame($allowed, $user->can('reject', $document), "{$role} / reject {$type}");
        }
    }

    public function test_the_approval_screens_enforce_the_policies(): void
    {
        $inventory = $this->user('InventoryManager');
        $hr = $this->user('HumanResourceManager');
        $leave = $this->leave();
        $loan = $this->loan();
        $expense = $this->expense();

        $this->actingAs($inventory)->post(route('admin.requests.leave.approve', $leave))->assertSessionHas('error');
        $this->actingAs($inventory)->post(route('admin.requests.leave.reject', $leave), ['rejection_reason' => 'No'])->assertSessionHas('error');
        $this->actingAs($hr)->post(route('admin.requests.items.approve', $loan))->assertSessionHas('error');
        $this->actingAs($hr)->post(route('admin.requests.items.reject', $loan), ['rejection_reason' => 'No'])->assertSessionHas('error');
        $this->actingAs($hr)->post(route('admin.requests.finance.reject', $expense), ['rejection_reason' => 'No'])->assertSessionHas('error');

        $this->assertSame('Pending', LeaveRequest::findOrFail($leave->id)->status);
        $this->assertSame('pending', $loan->fresh()?->status);
        $this->assertSame('pending', $expense->fresh()?->status);

        $this->actingAs($inventory)->get(route('admin.requests.leave-approvals.index'))->assertForbidden();
        $this->actingAs($hr)->get(route('admin.requests.finance'))->assertForbidden();
        $this->actingAs($hr)->get(route('admin.requests.items'))->assertForbidden();
        $this->actingAs($hr)->get(route('admin.requests.requisitions'))->assertForbidden();
        $this->actingAs($hr)->get(route('admin.requests.leave-approvals.index'))->assertOk();

        $this->actingAs($hr)->post(route('admin.requests.leave.approve', $leave))->assertSessionHas('success');
        $this->assertSame('Approved', LeaveRequest::findOrFail($leave->id)->status);
    }

    public function test_administrators_get_no_exemption_from_segregation_of_duties(): void
    {
        $admin = $this->user('Administrator');

        $this->assertFalse($admin->can('approve', $this->expense($admin)));
        $this->assertFalse($admin->can('pay', $this->expense($admin)));
        $this->assertFalse($admin->can('approve', $this->musterRoll('submitted', $admin)));
        $this->assertTrue($admin->can('approve', $this->expense()));
    }

    public function test_a_permission_named_like_a_policy_ability_grants_nothing(): void
    {
        $admin = $this->user('Administrator');
        $admin->givePermissionTo(Permission::create(['name' => 'approve', 'guard_name' => 'web']));

        $this->assertFalse($admin->fresh()?->can('approve', $this->expense($admin)));
    }

    public function test_administrators_keep_the_attendance_and_payroll_gates(): void
    {
        foreach (['manage-attendance' => ['Administrator', 'HumanResourceManager'], 'view-payroll' => ['Administrator', 'HumanResourceManager', 'FinancialManager']] as $gate => $roles) {
            foreach (UserRole::values() as $role) {
                $this->assertSame(in_array($role, $roles, true), Gate::forUser($this->user($role))->allows($gate), "{$role} / {$gate}");
            }
        }
    }

    public function test_finance_reads_employee_records_but_cannot_change_them(): void
    {
        $finance = $this->user('FinancialManager');
        $this->actingAs($finance);

        $this->get(route('hr.employees.index'))->assertOk()->assertInertia(fn ($p) => $p->where('canManage', false));
        $this->get(route('hr.employees.show', $this->employee))->assertOk();
        $this->get(route('hr.employees.create'))->assertForbidden();
        $this->get(route('hr.employees.edit', $this->employee))->assertForbidden();
        $this->put(route('hr.employees.update', $this->employee), [])->assertForbidden();
        $this->delete(route('hr.employees.destroy', $this->employee))->assertForbidden();
        $this->assertNotNull(Employee::find($this->employee->id));

        $this->actingAs($this->user('HumanResourceManager'))->delete(route('hr.employees.destroy', $this->employee))->assertRedirect();
        $this->assertNull(Employee::find($this->employee->id));
    }

    public function test_only_hr_checks_out_other_employees(): void
    {
        $attendance = Attendance::create(['employee_id' => $this->employee->id, 'date' => now()->toDateString(), 'clock_in' => now()->subHour(), 'morning_status' => 'present', 'afternoon_status' => 'absent']);

        $this->actingAs($this->user('FinancialManager'))->post(route('hr.attendance.check-out', $attendance))->assertForbidden();
        $this->actingAs($this->user('HumanResourceManager'))->post(route('hr.attendance.check-out', $attendance))->assertSessionHas('success');
    }

    public function test_only_administrators_reopen_a_period(): void
    {
        $period = FiscalPeriod::forDate(now());

        $this->actingAs($this->user('FinancialManager'))->post(route('finance.ledger.periods.reopen', $period))->assertForbidden();
        $this->actingAs($this->user('Administrator'))->post(route('finance.ledger.periods.reopen', $period))->assertSessionHas('success');
    }

    // ---- Muster rolls -------------------------------------------------------------------

    public function test_muster_rolls_are_paid_only_after_approval(): void
    {
        $this->actingAs($this->user('FinancialManager'));

        foreach (['draft', 'submitted', 'cancelled', 'paid'] as $status) {
            $roll = $this->musterRoll($status);
            $this->post(route('labor.muster-rolls.payout', $roll), ['payment_method' => 'cash'])->assertSessionHas('error');
            $this->assertSame($status, $roll->fresh()?->status->value);
        }
        $this->assertSame(0, Expense::count());
    }

    public function test_only_submitted_muster_rolls_can_be_approved(): void
    {
        $this->actingAs($this->user('FinancialManager'));

        foreach (['draft', 'approved', 'cancelled', 'paid'] as $status) {
            $roll = $this->musterRoll($status);
            $this->post(route('labor.muster-rolls.approve', $roll))->assertSessionHas('error');
            $this->assertSame($status, $roll->fresh()?->status->value);
        }

        $roll = $this->musterRoll('submitted');
        $this->post(route('labor.muster-rolls.approve', $roll))->assertSessionHas('success');
    }

    // ---- Private files ------------------------------------------------------------------

    public function test_receipts_are_private_and_shown_to_finance_only(): void
    {
        Storage::fake('local');
        Storage::fake('public');
        $finance = $this->user('FinancialManager');
        $this->actingAs($finance)->post(route('finance.expenses.store'), [
            'project_id' => $this->project->id, 'amount' => 100, 'category' => 'Materials', 'expense_date' => now()->toDateString(),
            'attachment' => UploadedFile::fake()->create('receipt.pdf', 10, 'application/pdf'),
        ])->assertSessionHasNoErrors();
        $expense = Expense::firstOrFail();

        Storage::disk('local')->assertExists((string) $expense->attachment_path);
        $this->assertSame([], Storage::disk('public')->allFiles());
        $this->assertSame(route('finance.expenses.attachment', $expense), $expense->attachment_url);

        $this->get(route('finance.expenses.attachment', $expense))->assertOk();
        $this->actingAs($this->user('HumanResourceManager'))->get(route('finance.expenses.attachment', $expense))->assertForbidden();
        $this->actingAs($finance)->get(route('finance.expenses.attachment', $this->expense()))->assertNotFound();

        // Replacing the receipt removes the old file.
        $old = (string) $expense->attachment_path;
        $this->put(route('finance.expenses.update', $expense), [
            'project_id' => $this->project->id, 'amount' => 100, 'category' => 'Materials', 'expense_date' => now()->toDateString(),
            'attachment' => UploadedFile::fake()->create('new.pdf', 10, 'application/pdf'),
        ])->assertSessionHasNoErrors();
        Storage::disk('local')->assertMissing($old);
        Storage::disk('local')->assertExists((string) $expense->fresh()?->attachment_path);

        auth()->logout();
        $this->get(route('finance.expenses.attachment', $expense))->assertRedirect();
    }

    public function test_site_photos_are_private_and_old_photo_urls_still_resolve(): void
    {
        Storage::fake('local');
        Storage::fake('public');
        $user = $this->user('InventoryManager');
        $report = DailyProgressReport::create(['project_id' => $this->project->id, 'user_id' => $user->id, 'report_date' => now()->toDateString(), 'weather' => 'Clear', 'manpower_count' => 1, 'work_performed' => 'Slab', 'photos' => ['reports/new.jpg', '/storage/reports/old.jpg', 'https://erp.example.com/storage/reports/older.jpg', 'reports/lost.jpg']]);
        Storage::disk('local')->put('reports/new.jpg', 'x');
        Storage::disk('public')->put('reports/old.jpg', 'x');
        Storage::disk('public')->put('reports/older.jpg', 'x');

        $this->get($report->photo_urls[0])->assertRedirect();
        $this->actingAs($user);
        foreach ([200, 200, 200, 404] as $i => $status) {
            $this->get($report->photo_urls[$i])->assertStatus($status);
        }
        $this->get(route('projects.daily-reports.photo', [$report, 9]))->assertNotFound();
    }

    public function test_old_public_files_can_be_moved_to_private_storage(): void
    {
        Storage::fake('local');
        Storage::fake('public');
        Storage::disk('public')->put('expenses/a.pdf', 'receipt');
        Storage::disk('public')->put('projects/1/documents/b.dwg', 'drawing');
        Storage::disk('public')->put('reports/clash.jpg', 'public version');
        Storage::disk('local')->put('reports/clash.jpg', 'private version');
        Storage::disk('public')->put('employees/face.jpg', 'avatar');

        $this->assertSame(0, Artisan::call('files:make-private', ['--dry-run' => true]));
        Storage::disk('public')->assertExists('expenses/a.pdf');

        $this->assertSame(1, Artisan::call('files:make-private'), 'A file that could not be moved is reported.');

        $this->assertSame('receipt', Storage::disk('local')->get('expenses/a.pdf'));
        $this->assertSame('drawing', Storage::disk('local')->get('projects/1/documents/b.dwg'));
        Storage::disk('public')->assertMissing(['expenses/a.pdf', 'projects/1/documents/b.dwg']);
        Storage::disk('public')->assertExists(['employees/face.jpg', 'reports/clash.jpg']);
        $this->assertSame('private version', Storage::disk('local')->get('reports/clash.jpg'), 'An existing private file is never overwritten.');
    }
}
