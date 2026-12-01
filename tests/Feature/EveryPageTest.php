<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\AssetClassification;
use App\Models\Employee;
use App\Models\Equipment;
use App\Models\FixedAsset;
use App\Models\InventoryItem;
use App\Models\InventoryLoan;
use App\Models\LeaveRequest;
use App\Models\NotificationTemplate;
use App\Models\Project;
use App\Models\PurchaseOrder;
use App\Models\User;
use App\Models\Vendor;
use App\Models\Warehouse;
use App\Services\QrCodeService;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Routing\Route as LaravelRoute;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Tests\TestCase;

/**
 * Opens every page with a full sample dataset. With Eloquent strict mode on (see
 * AppServiceProvider) this also fails on N+1 queries and unknown attributes.
 */
class EveryPageTest extends TestCase
{
    use RefreshDatabase;

    /** Not pages: streams, external side effects, or answers that depend on a token or file. */
    private const SKIPPED = ['storage/{path}', 'reset-password/{token}', 'up', 'sanctum/csrf-cookie', 'profile-picture/{filename}',
        'finance/expenses/{expense}/attachment', 'documents/{document}/download', 'projects/daily-reports/{report}/photos/{index}',
        'admin/maintenance/backup/download/{filename}', 'notifications/{id}/open'];

    private const MAX_QUERIES = 60;

    public function test_every_page_opens_for_an_administrator(): void
    {
        $this->seed(DatabaseSeeder::class);
        $admin = User::factory()->create();
        $admin->assignRole('Administrator');

        $this->sampleDocuments($admin);

        $problems = [];
        $opened = 0;
        foreach (Route::getRoutes()->getRoutesByMethod()['GET'] as $route) {
            $url = $this->url($route);
            if ($url === null) {
                continue;
            }

            DB::flushQueryLog();
            DB::enableQueryLog();
            $response = $this->actingAs($admin->fresh() ?? $admin)->get($url);
            if ($response->baseResponse instanceof StreamedResponse) {
                $response->streamedContent(); // a download fails while it is written, not before
            }
            $queries = count(DB::getQueryLog());
            $opened++;

            if ($response->getStatusCode() >= 400) {
                $problems[] = "{$url}: {$response->getStatusCode()} ".($response->exception?->getMessage() ?? '');
            } elseif ($queries > self::MAX_QUERIES) {
                $problems[] = "{$url}: {$queries} queries";
            }
        }

        $this->assertGreaterThan(180, $opened);
        $this->assertSame([], $problems, implode("\n", $problems));
    }

    /** Two of each document the seeders do not create, so a list with more than one row is opened too. */
    private function sampleDocuments(User $admin): void
    {
        $project = Project::query()->firstOrFail();
        $employee = Employee::query()->firstOrFail();
        $vendor = Vendor::create(['name' => 'Derba Cement', 'code' => 'DERBA', 'is_active' => true]);
        $warehouse = Warehouse::query()->firstOrFail();
        $machine = Equipment::query()->firstOrFail();
        $machine->update(['project_id' => $project->id]);
        $approver = User::factory()->create();
        $approver->assignRole('Administrator');

        foreach ([1, 2] as $n) {
            $this->actingAs($admin);
            $item = InventoryItem::create(['item_no' => "SMP-{$n}", 'name' => "Sample {$n}", 'unit_of_measurement' => 'bags', 'warehouse_id' => $warehouse->id, 'store_location' => $warehouse->name, 'quantity' => 100, 'unit_cost' => 50]);
            AssetClassification::create(['name' => "Class {$n}", 'code' => "CL{$n}", 'slug' => "class-{$n}"]);
            NotificationTemplate::create(['key' => "sample-{$n}", 'name' => 'Sample', 'body' => 'Hello', 'type' => 'email', 'is_active' => true]);
            LeaveRequest::create(['employee_id' => $employee->id, 'start_date' => now()->addDays($n * 10), 'end_date' => now()->addDays($n * 10 + 1), 'reason' => 'Rest', 'status' => 'Pending']);
            InventoryLoan::create(['inventory_item_id' => $item->id, 'employee_id' => $employee->id, 'requested_by_user_id' => $approver->id, 'quantity' => 1, 'status' => 'pending', 'requested_at' => now()]);

            $this->send('inventory.requisitions.store', ['project_id' => $project->id, 'required_date' => now()->addWeek()->toDateString(), 'priority' => 'medium', 'items' => [['item_name' => 'Cement', 'unit_of_measurement' => 'bags', 'quantity_requested' => 10]]]);
            $this->send('inventory.purchase-orders.store', ['vendor_id' => $vendor->id, 'project_id' => $project->id, 'order_date' => now()->toDateString(), 'tax_rate' => 15, 'items' => [['inventory_item_id' => $item->id, 'item_name' => $item->name, 'unit_of_measurement' => 'bags', 'quantity' => 10, 'unit_price' => 50]]]);
            $order = PurchaseOrder::query()->latest('id')->firstOrFail();
            $line = $order->items()->firstOrFail();
            $this->send('inventory.goods-receiving.store', ['purchase_order_id' => $order->id, 'received_date' => now()->toDateString(), 'items' => [['purchase_order_item_id' => $line->id, 'inventory_item_id' => $item->id, 'item_name' => $item->name, 'unit_of_measurement' => 'bags', 'quantity_delivered' => 10, 'quantity_accepted' => 10]]]);
            $this->send('finance.payables.store', ['purchase_order_id' => $order->id, 'vendor_invoice_no' => "INV-{$n}", 'invoice_date' => now()->toDateString(), 'items' => [['purchase_order_item_id' => $line->id, 'quantity' => 10, 'unit_price' => 50]]]);
            $this->send('inventory.issues.store', ['warehouse_id' => $warehouse->id, 'project_id' => $project->id, 'issue_date' => now()->toDateString(), 'issued_to' => 'Foreman', 'items' => [['inventory_item_id' => $item->id, 'quantity' => 2]]]);
            $this->send('operations.maintenance.store', ['equipment_id' => $machine->id, 'order_type' => 'inspection', 'priority' => 'routine', 'title' => 'Inspection', 'operating_hours' => 10, 'labor_cost' => 100, 'parts' => [['inventory_item_id' => $item->id, 'part_name' => $item->name, 'quantity' => 1]]]);
            $this->send('finance.assets.store', ['name' => "Generator {$n}", 'category' => array_key_first(FixedAsset::CATEGORIES), 'acquired_via' => 'opening', 'acquisition_date' => now()->subYear()->toDateString(), 'cost' => 1000, 'useful_life_months' => 60]);
            $employee->update(['salary' => 10_000]);
            $this->send('payroll.store', ['period' => now()->subMonths($n)->format('Y-m')]);
        }
    }

    /**
     * @param  array<string, mixed>  $data
     */
    private function send(string $route, array $data): void
    {
        $this->post(route($route), $data)->assertSessionHasNoErrors()->assertSessionMissing('error');
    }

    /** The route's URL with the newest record of each bound model, or null when there is nothing to show. */
    private function url(LaravelRoute $route): ?string
    {
        if (in_array($route->uri(), self::SKIPPED, true) || str_starts_with($route->uri(), 'api/') || str_starts_with($route->uri(), '_')) {
            return null;
        }

        $models = [];
        foreach ($route->signatureParameters(['subClass' => Model::class]) as $parameter) {
            $models[$parameter->getName()] = (string) $parameter->getType();
        }

        $url = $route->uri();
        $value = null;
        foreach ($route->parameterNames() as $name) {
            $class = $models[$name] ?? $models[lcfirst(str_replace('_', '', ucwords($name, '_')))] ?? null;
            $record = $class !== null && is_subclass_of($class, Model::class) ? $class::query()->latest('id')->first() : null;
            $value = $record?->getRouteKey() ?? ['musterRollNo' => DB::table('muster_rolls')->value('muster_roll_no'), 'workOrderNo' => DB::table('maintenance_work_orders')->value('work_order_no')][$name] ?? null;
            if ($value === null) {
                return null;
            }
            $url = str_replace(['{'.$name.'}', '{'.$name.'?}'], (string) $value, $url);
        }

        if (in_array('signed:relative', $route->gatherMiddleware(), true)) {
            return QrCodeService::verificationUrl((string) $route->getName(), (string) ($value ?? ''));
        }

        return '/'.ltrim($url, '/');
    }
}
