<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Http\Middleware\RoleMiddleware;
use App\Models\AssetClassification;
use App\Models\Employee;
use App\Models\GoodsReceivingNote;
use App\Models\NotificationTemplate;
use App\Models\PayrollLine;
use App\Models\PayrollRun;
use App\Models\Project;
use App\Models\ProjectCostCode;
use App\Models\ProjectDocument;
use App\Models\ProjectMilestone;
use App\Models\PurchaseOrder;
use App\Models\PurchaseOrderItem;
use App\Models\PurchaseRequisition;
use App\Models\User;
use App\Models\Vendor;
use App\Models\Warehouse;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;
use Illuminate\Testing\TestResponse;
use Spatie\Permission\Models\Role;
use Symfony\Component\HttpFoundation\Response;
use Tests\TestCase;

class RequestValidationTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private Project $project;

    protected function setUp(): void
    {
        parent::setUp();

        foreach (UserRole::values() as $role) {
            Role::firstOrCreate(['name' => $role, 'guard_name' => 'web']);
        }
        $this->admin = User::factory()->create(['role' => 'Administrator']);
        $this->admin->assignRole('Administrator');
        $this->project = Project::create(['name' => 'Bole Tower', 'budget' => 1_000_000, 'status' => 'in_progress']);
        $this->actingAs($this->admin);
    }

    // ---- Documents --------------------------------------------------------------------

    /** @return TestResponse<Response> */
    private function upload(string $name, ?int $milestoneId = null): TestResponse
    {
        return $this->post(route('projects.documents.store', $this->project), [
            'title' => 'Drawing', 'document_type' => 'structural', 'milestone_id' => $milestoneId,
            'file' => UploadedFile::fake()->create($name, 10),
        ]);
    }

    public function test_executable_and_web_content_cannot_be_uploaded_as_a_document(): void
    {
        Storage::fake('local');

        foreach (['shell.php', 'page.html', 'image.svg', 'run.sh', 'plan.pdf.php', 'shell.phtml'] as $name) {
            $this->upload($name)->assertSessionHasErrors('file');
        }
        $this->assertSame(0, ProjectDocument::count());
    }

    public function test_documents_are_stored_privately(): void
    {
        Storage::fake('local');
        Storage::fake('public');

        $this->upload('Foundation.DWG')->assertSessionHasNoErrors();

        $document = ProjectDocument::firstOrFail();
        $this->assertStringEndsWith('.dwg', $document->file_path);
        Storage::disk('local')->assertExists($document->file_path);
        Storage::disk('public')->assertMissing($document->file_path);
    }

    public function test_documents_uploaded_before_storage_was_private_still_download_and_delete(): void
    {
        Storage::fake('local');
        Storage::fake('public');
        $this->upload('old.pdf');
        $document = ProjectDocument::firstOrFail();
        Storage::disk('local')->delete($document->file_path);
        Storage::disk('public')->put($document->file_path, 'old');

        $this->get(route('documents.download', $document))->assertOk()->assertDownload('old.pdf');
        $this->delete(route('documents.destroy', $document));
        Storage::disk('public')->assertMissing($document->file_path);
    }

    public function test_document_milestone_must_belong_to_the_project(): void
    {
        Storage::fake('local');
        $other = Project::create(['name' => 'Mall', 'budget' => 0, 'status' => 'in_progress']);

        $this->upload('a.pdf', $this->milestone($other)->id)->assertSessionHasErrors('milestone_id');
        $this->upload('a.pdf', $this->milestone($this->project)->id)->assertSessionHasNoErrors();
    }

    // ---- Goods receiving --------------------------------------------------------------

    private function orderLine(float $quantity): PurchaseOrderItem
    {
        $vendor = Vendor::firstOrCreate(['code' => 'V1'], ['name' => 'Supplier', 'is_active' => true]);
        $this->post(route('inventory.purchase-orders.store'), [
            'vendor_id' => $vendor->id, 'order_date' => now()->toDateString(), 'tax_rate' => 15,
            'items' => [['item_name' => 'Sand', 'unit_of_measurement' => 'm3', 'quantity' => $quantity, 'unit_price' => 100]],
        ])->assertSessionHasNoErrors();

        return PurchaseOrderItem::where('purchase_order_id', PurchaseOrder::latest('id')->firstOrFail()->id)->firstOrFail();
    }

    /** @return TestResponse<Response> */
    private function receive(PurchaseOrderItem $line, float $delivered, float $accepted, float $rejected = 0): TestResponse
    {
        return $this->post(route('inventory.goods-receiving.store'), [
            'purchase_order_id' => $line->purchase_order_id, 'received_date' => now()->toDateString(),
            'items' => [[
                'purchase_order_item_id' => $line->id, 'item_name' => 'Sand', 'unit_of_measurement' => 'm3',
                'quantity_delivered' => $delivered, 'quantity_accepted' => $accepted, 'quantity_rejected' => $rejected,
            ]],
        ]);
    }

    public function test_accepted_plus_rejected_cannot_exceed_delivered(): void
    {
        $line = $this->orderLine(100);

        $this->receive($line, 50, 40, 20)->assertSessionHasErrors('items.0.quantity_accepted');
        $this->assertSame(0, GoodsReceivingNote::count());

        $this->receive($line, 50, 40, 10)->assertSessionHasNoErrors();
    }

    public function test_no_more_than_the_ordered_quantity_can_be_received(): void
    {
        config(['payables.over_receipt_tolerance_percent' => 0]);
        $line = $this->orderLine(100);

        $this->receive($line, 60, 60)->assertSessionHasNoErrors();
        $this->receive($line, 41, 41)->assertSessionHasErrors('items');
        $this->assertEquals(60, (float) $line->fresh()?->quantity_received);
        $this->assertSame(1, GoodsReceivingNote::count(), 'A refused receipt leaves nothing behind.');

        $this->receive($line, 40, 40)->assertSessionHasNoErrors();
        $this->assertSame('received', PurchaseOrder::findOrFail($line->purchase_order_id)->status->value);
    }

    public function test_over_receipt_tolerance_is_configurable(): void
    {
        config(['payables.over_receipt_tolerance_percent' => 5]);
        $line = $this->orderLine(100);

        $this->receive($line, 106, 106)->assertSessionHasErrors('items');
        $this->receive($line, 105, 105)->assertSessionHasNoErrors();
    }

    public function test_no_more_than_the_requested_quantity_can_be_approved(): void
    {
        $requisition = PurchaseRequisition::create(['requisition_no' => 'PR-1', 'project_id' => $this->project->id, 'requested_by' => User::factory()->create()->id, 'required_date' => now()->addWeek()->toDateString(), 'status' => 'pending']);
        $line = $requisition->items()->create(['item_name' => 'Sand', 'unit_of_measurement' => 'm3', 'quantity_requested' => 10]);
        $approve = fn (float $quantity): TestResponse => $this->post(route('inventory.requisitions.approve', $requisition), ['items' => [['id' => $line->id, 'quantity_approved' => $quantity]]]);

        $approve(10.5)->assertSessionHasErrors('items.0.quantity_approved');
        $approve(6)->assertSessionHas('success');
        $this->assertEquals(6, (float) $line->refresh()->quantity_approved);
    }

    // ---- Nested records are only reachable through their own parent ---------------------

    private function milestone(Project $project): ProjectMilestone
    {
        return ProjectMilestone::create(['project_id' => $project->id, 'title' => 'Piling', 'status' => 'pending', 'progress' => 0, 'weight_pct' => 1, 'order' => 1]);
    }

    public function test_nested_records_of_another_parent_are_not_found(): void
    {
        $other = Project::create(['name' => 'Mall', 'budget' => 0, 'status' => 'in_progress']);
        $milestone = $this->milestone($other);
        $code = ProjectCostCode::create(['project_id' => $other->id, 'code' => 'X', 'name' => 'Other', 'category' => 'other']);

        foreach (['finance', 'admin.finance'] as $area) {
            $this->patch(route("{$area}.projects.milestones.progress", [$this->project, $milestone]), ['progress' => 10])->assertNotFound();
            $this->put(route("{$area}.projects.milestones.update", [$this->project, $milestone]), ['title' => 'X'])->assertNotFound();
            $this->delete(route("{$area}.projects.milestones.destroy", [$this->project, $milestone]))->assertNotFound();
        }
        $this->put(route('finance.projects.cost-control.cost-codes.update', [$this->project, $code]), ['name' => 'X', 'category' => 'other'])->assertNotFound();
        $this->delete(route('finance.projects.cost-control.cost-codes.destroy', [$this->project, $code]))->assertNotFound();

        $this->patch(route('finance.projects.milestones.progress', [$other, $milestone]), ['progress' => 10])->assertSessionHasNoErrors();
        $this->assertSame(10, (int) $milestone->fresh()?->progress);
    }

    public function test_payslips_are_only_reachable_through_their_own_run(): void
    {
        Employee::create(['first_name' => 'Abebe', 'last_name' => 'Kebede', 'email' => 'abebe@example.com', 'hire_date' => '2025-01-01', 'status' => 'Active', 'salary' => 10_000]);
        foreach ([now()->subMonths(2), now()->subMonth()] as $month) {
            $this->post(route('payroll.store'), ['period' => $month->format('Y-m')])->assertSessionHasNoErrors();
        }
        $run = PayrollRun::orderBy('id')->firstOrFail();
        $otherRun = PayrollRun::orderByDesc('id')->firstOrFail();
        $this->assertNotSame($run->id, $otherRun->id);
        $line = PayrollLine::where('payroll_run_id', $run->id)->firstOrFail();

        $this->get(route('payroll.payslip', [$otherRun, $line]))->assertNotFound();
        $this->delete(route('payroll.lines.destroy', [$otherRun, $line]))->assertNotFound();
        $this->get(route('payroll.payslip', [$run, $line]))->assertOk();
    }

    // ---- Unique rules ignore the record being edited -------------------------------------

    public function test_records_can_be_saved_without_changing_their_unique_fields(): void
    {
        $warehouse = Warehouse::create(['code' => 'BOLE', 'name' => 'Bole Store', 'is_active' => true]);
        $this->put(route('inventory.warehouses.update', $warehouse), ['code' => 'BOLE', 'name' => 'Bole Store', 'is_active' => true])->assertSessionHasNoErrors();
        $this->post(route('inventory.warehouses.store'), ['code' => 'BOLE', 'name' => 'Second'])->assertSessionHasErrors('code');

        $class = AssetClassification::create(['name' => 'Cement', 'code' => 'CEM', 'slug' => 'cement']);
        $this->put(route('inventory.asset-classifications.update', $class), ['name' => 'Cement', 'code' => 'CEM'])->assertSessionHasNoErrors();

        $template = NotificationTemplate::create(['key' => 'welcome', 'name' => 'Welcome', 'body' => 'Hi', 'type' => 'email', 'is_active' => true]);
        $this->put(route('admin.notification-templates.update', $template), ['key' => 'welcome', 'name' => 'Welcome', 'body' => 'Hello', 'type' => 'email'])->assertSessionHasNoErrors();
        $this->assertSame('Hello', $template->fresh()?->body);
    }

    // ---- Authorisation in requests ------------------------------------------------------

    public function test_attendance_sheets_require_the_attendance_permission_before_validation(): void
    {
        // Without the route's role check, so the request's own authorisation is what is tested.
        $this->withoutMiddleware(RoleMiddleware::class);
        $outsider = User::factory()->create();
        $outsider->assignRole('InventoryManager');

        $this->actingAs($outsider)->post(route('hr.attendance.daily-sheet.store'), [])->assertForbidden();
        $this->actingAs($this->admin)->post(route('hr.attendance.daily-sheet.store'), [])->assertSessionHasErrors();
    }

    // ---- Routes -------------------------------------------------------------------------

    public function test_every_route_points_at_an_existing_controller_method(): void
    {
        $missing = [];
        foreach (Route::getRoutes()->getRoutes() as $route) {
            $action = $route->getActionName();
            if (! str_contains($action, '@')) {
                continue;
            }
            [$class, $method] = explode('@', $action);
            if (! method_exists($class, $method)) {
                $missing[] = $route->uri()." -> {$action}";
            }
        }

        $this->assertSame([], $missing);
    }
}
