<?php

declare(strict_types=1);

namespace Tests\Feature\Finance;

use App\Enums\FiscalPeriodStatus;
use App\Models\ClientPaymentCertificate;
use App\Models\Expense;
use App\Models\FiscalPeriod;
use App\Models\InventoryItem;
use App\Models\JournalEntry;
use App\Models\LedgerAccount;
use App\Models\Project;
use App\Models\PurchaseOrder;
use App\Models\PurchaseOrderItem;
use App\Models\User;
use App\Models\Vendor;
use App\Services\Ledger\Ledger;
use App\Services\Ledger\LedgerException;
use App\Services\Ledger\LedgerReports;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use LogicException;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class GeneralLedgerTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private Project $project;

    protected function setUp(): void
    {
        parent::setUp();

        Role::firstOrCreate(['name' => 'Administrator', 'guard_name' => 'web']);
        $this->admin = User::factory()->create(['role' => 'Administrator']);
        $this->admin->assignRole('Administrator');
        $this->project = Project::create(['name' => 'Bole Tower', 'budget' => 1_000_000, 'status' => 'in_progress']);
    }

    /**
     * @return array<array-key, array{debit: float, credit: float}>
     */
    private function linesByAccount(JournalEntry $entry): array
    {
        $out = [];
        foreach ($entry->lines()->with('account')->get() as $line) {
            $out[$line->account->code] = ['debit' => (float) $line->debit, 'credit' => (float) $line->credit];
        }

        return $out;
    }

    private function entryFor(Model $source, string $event): JournalEntry
    {
        return JournalEntry::where('source_type', $source::class)
            ->where('source_id', $source->getKey())
            ->where('event', $event)
            ->firstOrFail();
    }

    private function pendingExpense(float $amount, string $category = 'Materials', ?string $date = null): Expense
    {
        return Expense::create([
            'project_id' => $this->project->id,
            'user_id' => User::factory()->create()->id,
            'amount' => $amount,
            'category' => $category,
            'description' => 'Cement purchase',
            'expense_date' => $date ?? now()->toDateString(),
            'status' => 'pending',
        ]);
    }

    public function test_expense_approval_posts_balanced_entry_to_category_account(): void
    {
        $expense = $this->pendingExpense(11500, 'Transport & Logistics');

        $this->actingAs($this->admin)->post(route('finance.expenses.approve', $expense))->assertSessionHasNoErrors();

        $entry = $this->entryFor($expense, 'approved');
        $this->assertSame([
            '5500' => ['debit' => 11500.0, 'credit' => 0.0],
            '2150' => ['debit' => 0.0, 'credit' => 11500.0],
        ], $this->linesByAccount($entry));
        $this->assertSame($this->project->id, $entry->project_id);

        // Approving again is a no-op: still exactly one entry.
        $this->actingAs($this->admin)->post(route('finance.expenses.approve', $expense));
        $this->assertSame(1, JournalEntry::where('source_id', $expense->id)->where('source_type', Expense::class)->count());
    }

    public function test_closed_period_blocks_posting_and_rolls_back_the_approval(): void
    {
        $lastMonth = now()->subMonthNoOverflow();
        $period = FiscalPeriod::forDate($lastMonth);
        $period->update(['status' => FiscalPeriodStatus::Closed]);

        $expense = $this->pendingExpense(500, 'Materials', $lastMonth->toDateString());

        $this->actingAs($this->admin)
            ->from(route('finance.expenses.index'))
            ->post(route('finance.expenses.approve', $expense))
            ->assertRedirect(route('finance.expenses.index'))
            ->assertSessionHas('error');

        $this->assertSame('pending', $expense->fresh()?->status);
        $this->assertSame(0, JournalEntry::count());
    }

    public function test_goods_receipt_debits_inventory_at_po_price_and_credits_grni(): void
    {
        $vendor = Vendor::create(['name' => 'Cement Co', 'code' => 'CEM', 'is_active' => true]);
        $cement = InventoryItem::create([
            'item_no' => 'CEM-01', 'name' => 'Cement', 'unit_of_measurement' => 'bags', 'quantity' => 0, 'status' => 'in_stock',
        ]);

        $this->actingAs($this->admin)->post(route('inventory.purchase-orders.store'), [
            'vendor_id' => $vendor->id,
            'project_id' => $this->project->id,
            'order_date' => now()->toDateString(),
            'tax_rate' => 15,
            'items' => [
                ['inventory_item_id' => $cement->id, 'item_name' => 'Cement', 'unit_of_measurement' => 'bags', 'quantity' => 100, 'unit_price' => 1200],
                ['item_name' => 'Formwork plywood (direct to site)', 'unit_of_measurement' => 'sheets', 'quantity' => 10, 'unit_price' => 950],
            ],
        ]);
        $po = PurchaseOrder::firstOrFail();
        $poItems = PurchaseOrderItem::where('purchase_order_id', $po->id)->orderBy('id')->get()->values()->all();

        $this->actingAs($this->admin)->post(route('inventory.goods-receiving.store'), [
            'purchase_order_id' => $po->id,
            'received_date' => now()->toDateString(),
            'items' => [
                ['purchase_order_item_id' => $poItems[0]->id, 'inventory_item_id' => $cement->id, 'item_name' => 'Cement', 'unit_of_measurement' => 'bags', 'quantity_delivered' => 60, 'quantity_accepted' => 60, 'quantity_rejected' => 0],
                ['purchase_order_item_id' => $poItems[1]->id, 'item_name' => 'Formwork plywood (direct to site)', 'unit_of_measurement' => 'sheets', 'quantity_delivered' => 10, 'quantity_accepted' => 10, 'quantity_rejected' => 0],
            ],
        ])->assertSessionHasNoErrors();

        $entry = JournalEntry::where('event', 'received')->firstOrFail();
        $this->assertSame([
            '1300' => ['debit' => 72000.0, 'credit' => 0.0],  // 60 bags x 1,200 into stock
            '5100' => ['debit' => 9500.0, 'credit' => 0.0],   // non-stock line expensed to project
            '2120' => ['debit' => 0.0, 'credit' => 81500.0],  // owed to supplier until invoice
        ], $this->linesByAccount($entry));
    }

    public function test_goods_receipt_rejects_lines_from_another_po(): void
    {
        $vendor = Vendor::create(['name' => 'Steel Co', 'code' => 'STL', 'is_active' => true]);
        foreach (['A', 'B'] as $suffix) {
            $this->actingAs($this->admin)->post(route('inventory.purchase-orders.store'), [
                'vendor_id' => $vendor->id,
                'order_date' => now()->toDateString(),
                'items' => [['item_name' => "Rebar {$suffix}", 'unit_of_measurement' => 'kg', 'quantity' => 10, 'unit_price' => 100]],
            ]);
        }
        [$poA, $poB] = PurchaseOrder::orderBy('id')->get()->all();
        $foreignLine = PurchaseOrderItem::where('purchase_order_id', $poB->id)->firstOrFail();

        $this->actingAs($this->admin)->post(route('inventory.goods-receiving.store'), [
            'purchase_order_id' => $poA->id,
            'received_date' => now()->toDateString(),
            'items' => [['purchase_order_item_id' => $foreignLine->id, 'item_name' => 'Rebar B', 'unit_of_measurement' => 'kg', 'quantity_delivered' => 10, 'quantity_accepted' => 10]],
        ])->assertSessionHasErrors('items');

        $this->assertEquals(0, (float) $foreignLine->fresh()?->quantity_received);
        $this->assertSame(0, JournalEntry::count());
    }

    public function test_client_ipc_certification_and_payment_post_revenue_receivable_and_cash(): void
    {
        $this->actingAs($this->admin)->post(route('finance.client-certificates.store'), [
            'project_id' => $this->project->id,
            'period_start' => now()->subMonth()->toDateString(),
            'period_end' => now()->toDateString(),
            'submission_date' => now()->toDateString(),
            'work_description' => 'Foundation works',
            'cumulative_gross_amount' => 5_000_000,
            'previous_gross_amount' => 0,
            'retention_rate' => 5,
            'advance_recoupment_rate' => 10,
            'tax_rate' => 15,
        ]);
        $ipc = ClientPaymentCertificate::firstOrFail();

        // Payment before certification is refused.
        $this->actingAs($this->admin)->post(route('finance.client-certificates.payments.store', $ipc), [
            'amount' => 1000, 'payment_date' => now()->toDateString(), 'payment_method' => 'Bank Transfer',
        ])->assertSessionHas('error');
        $this->assertSame(0, $ipc->receipts()->count());

        $certifier = User::factory()->create(['role' => 'Administrator']);
        $certifier->assignRole('Administrator');
        $this->actingAs($certifier)->post(route('finance.client-certificates.certify', $ipc))->assertSessionHas('success');

        $this->assertSame([
            '1200' => ['debit' => 4_887_500.0, 'credit' => 0.0],
            '1210' => ['debit' => 250_000.0, 'credit' => 0.0],
            '2300' => ['debit' => 500_000.0, 'credit' => 0.0],
            '4000' => ['debit' => 0.0, 'credit' => 5_000_000.0],
            '2200' => ['debit' => 0.0, 'credit' => 637_500.0],
        ], $this->linesByAccount($this->entryFor($ipc, 'certified')));

        // Re-certifying is refused and does not post twice.
        $this->actingAs($certifier)->post(route('finance.client-certificates.certify', $ipc))->assertSessionHas('error');
        $this->assertSame(1, JournalEntry::where('event', 'certified')->count());

        $this->actingAs($this->admin)->post(route('finance.client-certificates.payments.store', $ipc), [
            'amount' => 2_000_000, 'payment_date' => now()->toDateString(), 'payment_method' => 'Bank Transfer',
        ])->assertSessionHas('success');

        $reports = app(LedgerReports::class);
        $this->assertSame(2_887_500.0, $reports->accountBalance('accounts_receivable'));
        $this->assertSame(2_000_000.0, $reports->accountBalance('bank'));

        $tb = $reports->trialBalance();
        $this->assertTrue($tb['balanced']);

        $pl = $reports->profitAndLoss(now()->startOfYear(), now()->endOfYear());
        $this->assertSame(5_000_000.0, $pl['total_revenue']);
    }

    public function test_unbalanced_entries_are_refused(): void
    {
        $this->expectException(LedgerException::class);

        app(Ledger::class)->post(now(), 'Bad entry', [
            ['account' => 'cash', 'debit' => 100],
            ['account' => 'contract_revenue', 'credit' => 99.99],
        ]);
    }

    public function test_entries_are_immutable_and_corrected_by_reversal(): void
    {
        $ledger = app(Ledger::class);
        $entry = $ledger->post(now(), 'Owner capital injection', [
            ['account' => 'bank', 'debit' => 250_000],
            ['account' => '3000', 'credit' => 250_000],
        ], postedBy: $this->admin->id);

        try {
            $entry->update(['description' => 'tampered']);
            $this->fail('Journal entry update should be refused.');
        } catch (LogicException) {
            // expected
        }

        $reversal = $ledger->reverse($entry, now(), 'Posted to wrong bank', $this->admin->id);
        $this->assertSame($entry->id, $reversal->reversal_of_id);
        $this->assertSame(0.0, app(LedgerReports::class)->accountBalance('bank'));

        $this->expectException(LedgerException::class);
        $ledger->reverse($entry, now(), 'again');
    }

    public function test_ledger_pages_render(): void
    {
        $this->actingAs($this->admin);

        foreach ([
            'finance.ledger.trial-balance' => 'Finance/Ledger/TrialBalance',
            'finance.ledger.profit-loss' => 'Finance/Ledger/ProfitLoss',
            'finance.ledger.journal.index' => 'Finance/Ledger/Journal',
            'finance.ledger.journal.create' => 'Finance/Ledger/JournalCreate',
            'finance.ledger.accounts.index' => 'Finance/Ledger/Accounts',
            'finance.ledger.periods.index' => 'Finance/Ledger/Periods',
        ] as $route => $component) {
            $this->get(route($route))->assertOk()->assertInertia(fn ($page) => $page->component($component));
        }
    }

    public function test_ledger_is_restricted_to_finance_roles(): void
    {
        Role::firstOrCreate(['name' => 'HumanResourceManager', 'guard_name' => 'web']);
        $hr = User::factory()->create(['role' => 'HumanResourceManager']);
        $hr->assignRole('HumanResourceManager');

        $this->actingAs($hr)->get(route('finance.ledger.trial-balance'))->assertForbidden();
    }

    public function test_manual_journal_entry_and_reversal_via_http(): void
    {
        $bank = LedgerAccount::where('code', '1020')->firstOrFail();
        $capital = LedgerAccount::where('code', '3000')->firstOrFail();

        $this->actingAs($this->admin)->post(route('finance.ledger.journal.store'), [
            'entry_date' => now()->toDateString(),
            'description' => 'Opening balance - CBE account',
            'lines' => [
                ['ledger_account_id' => $bank->id, 'debit' => '150000.00'],
                ['ledger_account_id' => $capital->id, 'credit' => '150000.00'],
            ],
        ])->assertRedirect(route('finance.ledger.journal.index'));

        $entry = JournalEntry::where('event', 'manual')->firstOrFail();
        $this->assertSame(150_000.0, app(LedgerReports::class)->accountBalance('bank'));

        // Unbalanced manual entries are refused with a message, not a 500.
        $this->actingAs($this->admin)->from(route('finance.ledger.journal.create'))->post(route('finance.ledger.journal.store'), [
            'entry_date' => now()->toDateString(),
            'description' => 'Typo',
            'lines' => [
                ['ledger_account_id' => $bank->id, 'debit' => '100'],
                ['ledger_account_id' => $capital->id, 'credit' => '10'],
            ],
        ])->assertRedirect(route('finance.ledger.journal.create'))->assertSessionHas('error');
        $this->assertSame(1, JournalEntry::count());

        $this->actingAs($this->admin)->post(route('finance.ledger.journal.reverse', $entry), ['reason' => 'Wrong account'])
            ->assertSessionHas('success');
        $this->assertSame(0.0, app(LedgerReports::class)->accountBalance('bank'));
    }

    public function test_period_close_and_reopen_permissions(): void
    {
        Role::firstOrCreate(['name' => 'FinancialManager', 'guard_name' => 'web']);
        $finance = User::factory()->create(['role' => 'FinancialManager']);
        $finance->assignRole('FinancialManager');
        $period = FiscalPeriod::forDate(now());

        $this->actingAs($finance)->post(route('finance.ledger.periods.close', $period))->assertSessionHas('success');
        $this->assertTrue(FiscalPeriod::findOrFail($period->id)->isClosed());

        // Finance managers can close but only administrators can reopen.
        $this->actingAs($finance)->post(route('finance.ledger.periods.reopen', $period))->assertForbidden();
        $this->actingAs($this->admin)->post(route('finance.ledger.periods.reopen', $period))->assertSessionHas('success');
        $this->assertFalse(FiscalPeriod::findOrFail($period->id)->isClosed());
    }

    public function test_system_accounts_cannot_be_deactivated(): void
    {
        $ar = LedgerAccount::where('code', '1200')->firstOrFail();

        $this->actingAs($this->admin)->put(route('finance.ledger.accounts.update', $ar), [
            'name' => $ar->name, 'is_active' => false,
        ])->assertSessionHas('error');
        $this->assertTrue($ar->fresh()?->is_active);

        $this->actingAs($this->admin)->post(route('finance.ledger.accounts.store'), [
            'code' => '5610', 'name' => 'Site Security', 'type' => 'expense',
        ])->assertSessionHas('success');
        $this->assertDatabaseHas('ledger_accounts', ['code' => '5610', 'is_system' => false]);
    }

    public function test_backfill_posts_historical_documents_once(): void
    {
        // Approved before the ledger existed: no journal entry yet.
        $expense = Expense::create([
            'project_id' => $this->project->id, 'user_id' => $this->admin->id, 'amount' => 3200,
            'category' => 'Permits & Legal', 'expense_date' => now()->toDateString(), 'status' => 'approved',
            'approved_by' => $this->admin->id,
        ]);

        $this->assertSame(0, Artisan::call('ledger:backfill', ['--dry-run' => true]));
        $this->assertSame(0, JournalEntry::count());

        $this->assertSame(0, Artisan::call('ledger:backfill'));
        $this->assertSame(0, Artisan::call('ledger:backfill'));

        $this->assertSame(1, JournalEntry::count());
        $this->assertSame(['5600' => ['debit' => 3200.0, 'credit' => 0.0], '2150' => ['debit' => 0.0, 'credit' => 3200.0]],
            $this->linesByAccount($this->entryFor($expense, 'approved')));
    }
}
