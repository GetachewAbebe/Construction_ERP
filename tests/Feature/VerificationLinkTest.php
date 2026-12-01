<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Employee;
use App\Models\Expense;
use App\Models\InventoryItem;
use App\Models\InventoryLoan;
use App\Models\Project;
use App\Models\User;
use App\Services\QrCodeService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use Tests\TestCase;

class VerificationLinkTest extends TestCase
{
    use RefreshDatabase;

    private function expense(): Expense
    {
        $project = Project::firstOrCreate(['name' => 'Bole Tower'], ['budget' => 1_000, 'status' => 'in_progress']);

        return Expense::create(['project_id' => $project->id, 'user_id' => User::factory()->create()->id, 'amount' => 10, 'category' => 'Other', 'expense_date' => now()->toDateString(), 'status' => 'approved']);
    }

    public function test_only_the_printed_link_opens_a_document(): void
    {
        [$mine, $other] = [$this->expense(), $this->expense()];
        $link = QrCodeService::verificationUrl('verify.expense-voucher', $mine->id);

        $this->get($link)->assertOk();
        $this->get("/verify/expense-voucher/{$mine->id}")->assertForbidden();
        $this->get(str_replace("voucher/{$mine->id}", "voucher/{$other->id}", $link))->assertForbidden();
        $this->get($link.'x')->assertForbidden();
    }

    public function test_the_link_works_behind_another_host_name(): void
    {
        $link = QrCodeService::verificationUrl('verify.expense-voucher', $this->expense()->id);

        $this->get('http://erp.example.com'.parse_url($link, PHP_URL_PATH).'?'.parse_url($link, PHP_URL_QUERY))->assertOk();
    }

    public function test_every_verification_route_is_signed(): void
    {
        foreach (Route::getRoutes()->getRoutes() as $route) {
            if (str_starts_with($route->uri(), 'verify/')) {
                $this->assertContains('signed:relative', $route->gatherMiddleware(), $route->uri());
            }
        }
    }

    public function test_receipt_on_site_is_confirmed_once(): void
    {
        $employee = Employee::create(['first_name' => 'A', 'last_name' => 'B', 'email' => 'a@example.com', 'hire_date' => '2025-01-01', 'status' => 'Active']);
        $item = InventoryItem::create(['item_no' => 'DRL', 'name' => 'Drill', 'quantity' => 5, 'unit_of_measurement' => 'pcs']);
        $loan = InventoryLoan::create(['inventory_item_id' => $item->id, 'employee_id' => $employee->id, 'requested_by_user_id' => User::factory()->create()->id, 'quantity' => 1, 'status' => 'approved', 'requested_at' => now()]);
        $confirm = QrCodeService::verificationUrl('verify.gate-pass.confirm', $loan->id);

        $this->post("/verify/gate-pass/{$loan->id}/confirm")->assertForbidden();
        $this->get(QrCodeService::verificationUrl('verify.gate-pass', $loan->id))->assertOk()->assertSee($confirm);
        $this->post($confirm)->assertSessionHas('success');
        $this->post($confirm)->assertSessionHas('error');
        $this->assertSame(1, substr_count((string) $loan->refresh()->notes, 'Confirmed received'));
    }
}
