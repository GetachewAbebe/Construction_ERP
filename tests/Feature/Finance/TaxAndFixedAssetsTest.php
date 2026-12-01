<?php

declare(strict_types=1);

namespace Tests\Feature\Finance;

use App\Models\DepreciationRun;
use App\Models\FixedAsset;
use App\Models\InventoryItem;
use App\Models\JournalEntry;
use App\Models\Project;
use App\Models\StatutoryRemittance;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\InventoryService;
use App\Services\Ledger\Ledger;
use App\Services\Ledger\LedgerReports;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class TaxAndFixedAssetsTest extends TestCase
{
    use RefreshDatabase;

    private User $finance;

    private LedgerReports $reports;

    protected function setUp(): void
    {
        parent::setUp();

        Role::firstOrCreate(['name' => 'FinancialManager', 'guard_name' => 'web']);
        $this->finance = User::factory()->create(['role' => 'FinancialManager']);
        $this->finance->assignRole('FinancialManager');
        $this->reports = app(LedgerReports::class);
    }

    /**
     * @param  list<array{account: string, debit?: float|int, credit?: float|int}>  $lines
     */
    private function journal(string $description, array $lines): void
    {
        app(Ledger::class)->post(now()->subMonthNoOverflow()->startOfMonth()->addDays(10), $description, $lines, postedBy: $this->finance->id);
    }

    // ---- Statutory remittances --------------------------------------------------------

    public function test_vat_settlement_offsets_input_and_pays_the_net(): void
    {
        $this->journal('Sales VAT', [['account' => 'accounts_receivable', 'debit' => 15_000], ['account' => 'vat_output', 'credit' => 15_000]]);
        $this->journal('Purchase VAT', [['account' => 'vat_input', 'debit' => 4_000], ['account' => 'accounts_payable', 'credit' => 4_000]]);

        $this->actingAs($this->finance)->get(route('finance.tax.index'))
            ->assertInertia(fn ($p) => $p->component('Finance/Tax/Index')->where('outstanding.0.balance', 11_000));

        $this->actingAs($this->finance)->post(route('finance.tax.remittances.store'), [
            'type' => 'vat', 'period' => now()->subMonthNoOverflow()->format('Y-m'), 'payment_date' => now()->toDateString(),
            'payment_method' => 'Bank Transfer', 'reference' => 'MOR-VAT-881',
        ])->assertSessionHas('success');

        $r = StatutoryRemittance::firstOrFail();
        $this->assertEquals(11_000, (float) $r->amount_paid);
        $this->assertEquals(4_000, (float) $r->vat_input_cleared);
        $this->assertSame(0.0, $this->reports->accountBalance('vat_output'));
        $this->assertSame(0.0, $this->reports->accountBalance('vat_input'));
        $this->assertSame(-11_000.0, $this->reports->accountBalance('bank'));
    }

    public function test_vat_credit_is_offset_without_payment_and_carried_forward(): void
    {
        $this->journal('Sales VAT', [['account' => 'accounts_receivable', 'debit' => 3_000], ['account' => 'vat_output', 'credit' => 3_000]]);
        $this->journal('Purchase VAT', [['account' => 'vat_input', 'debit' => 5_000], ['account' => 'accounts_payable', 'credit' => 5_000]]);

        $this->actingAs($this->finance)->post(route('finance.tax.remittances.store'), [
            'type' => 'vat', 'period' => now()->subMonthNoOverflow()->format('Y-m'), 'payment_date' => now()->toDateString(), 'payment_method' => 'Bank Transfer',
        ])->assertSessionHas('success');

        $this->assertEquals(0, (float) StatutoryRemittance::firstOrFail()->amount_paid);
        $this->assertSame(2_000.0, $this->reports->accountBalance('vat_input'), 'Excess input VAT carries forward.');
        $this->assertSame(0.0, $this->reports->accountBalance('bank'));
    }

    public function test_paye_remittance_cannot_exceed_what_is_owed(): void
    {
        $this->journal('Payroll', [['account' => 'staff_salaries', 'debit' => 3_160], ['account' => 'income_tax_payable', 'credit' => 3_160]]);
        $base = ['type' => 'income_tax', 'period' => now()->subMonthNoOverflow()->format('Y-m'), 'payment_date' => now()->toDateString(), 'payment_method' => 'Bank Transfer'];

        $this->actingAs($this->finance)->post(route('finance.tax.remittances.store'), $base + ['amount' => 3_160.01])->assertSessionHasErrors('amount');
        $this->actingAs($this->finance)->post(route('finance.tax.remittances.store'), $base)->assertSessionHas('success'); // defaults to the period balance

        $this->assertSame(0.0, $this->reports->accountBalance('income_tax_payable'));
        $this->actingAs($this->finance)->post(route('finance.tax.remittances.store'), $base)->assertSessionHasErrors('amount');
    }

    // ---- Fixed assets -----------------------------------------------------------------

    public function test_register_depreciate_and_dispose_asset(): void
    {
        $project = Project::create(['name' => 'Bole Tower', 'budget' => 0, 'status' => 'in_progress']);

        $this->actingAs($this->finance)->post(route('finance.assets.store'), [
            'name' => 'Toyota Hilux', 'category' => 'vehicles', 'acquired_via' => 'bank', 'project_id' => $project->id,
            'acquisition_date' => now()->subMonths(2)->startOfMonth()->toDateString(),
            'cost' => 3_600_000, 'residual_value' => 600_000, 'useful_life_months' => 60,
        ])->assertSessionHasNoErrors();
        $asset = FixedAsset::firstOrFail();
        $this->assertSame(50_000.0, $asset->monthly_depreciation);  // (3.6M - 0.6M) / 60
        $this->assertSame(3_600_000.0, $this->reports->accountBalance('fixed_assets'));
        $this->assertSame(-3_600_000.0, $this->reports->accountBalance('bank'));

        $first = now()->subMonths(2)->format('Y-m');
        $second = now()->subMonth()->format('Y-m');
        $this->actingAs($this->finance)->post(route('finance.assets.depreciate'), ['period' => $first])->assertSessionHas('success');

        // Months must run in order, once.
        $this->actingAs($this->finance)->post(route('finance.assets.depreciate'), ['period' => $first])->assertSessionHas('error');
        $this->actingAs($this->finance)->post(route('finance.assets.depreciate'), ['period' => now()->format('Y-m')])->assertSessionHas('error');
        $this->actingAs($this->finance)->post(route('finance.assets.depreciate'), ['period' => $second])->assertSessionHas('success');

        $this->assertSame(2, DepreciationRun::count());
        $this->assertEquals(100_000, (float) FixedAsset::findOrFail($asset->id)->accumulated_depreciation);
        $pl = $this->reports->profitAndLoss(now()->startOfYear()->subYear(), now(), $project->id);
        $this->assertSame(100_000.0, $pl['total_expenses'], 'Depreciation is charged to the asset project.');

        // Sell for 3,300,000: NBV 3,500,000 -> loss 200,000.
        $this->actingAs($this->finance)->post(route('finance.assets.dispose', $asset), ['disposed_at' => now()->toDateString(), 'proceeds' => 3_300_000, 'payment_method' => 'Bank Transfer'])
            ->assertSessionHas('success');
        $asset = FixedAsset::findOrFail($asset->id);
        $this->assertSame('disposed', $asset->status->value);
        $this->assertEquals(-200_000, (float) $asset->disposal_gain_loss);
        $this->assertSame(0.0, $this->reports->accountBalance('fixed_assets'));
        $this->assertSame(0.0, $this->reports->accountBalance('accumulated_depreciation'));
        $this->assertSame(200_000.0, $this->reports->accountBalance('disposal_loss'));
        $this->assertTrue($this->reports->trialBalance()['balanced']);
    }

    public function test_opening_asset_with_depreciation_to_date(): void
    {
        $this->actingAs($this->finance)->post(route('finance.assets.store'), [
            'name' => 'Office building', 'category' => 'buildings', 'acquired_via' => 'opening',
            'acquisition_date' => '2020-01-01', 'cost' => 1_000_000, 'useful_life_months' => 240,
            'opening_accumulated_depreciation' => 250_000,
        ])->assertSessionHasNoErrors();

        $this->assertSame(1_000_000.0, $this->reports->accountBalance('fixed_assets'));
        $this->assertSame(-250_000.0, $this->reports->accountBalance('accumulated_depreciation')); // contra-asset (credit)
        $this->assertSame(750_000.0, $this->reports->accountBalance('opening_balance_equity'));
    }

    public function test_machinery_held_as_stock_moves_to_fixed_assets(): void
    {
        $warehouse = Warehouse::firstOrFail();
        $costed = InventoryItem::create(['item_no' => 'MIX', 'name' => 'Concrete mixer 750L', 'unit_of_measurement' => 'pcs', 'quantity' => 2, 'unit_cost' => 0, 'warehouse_id' => $warehouse->id, 'store_location' => $warehouse->name, 'in_date' => now()->toDateString()]);
        app(InventoryService::class)->setOpeningCost($costed, 180_000); // 2 x 180,000 in stock

        $this->actingAs($this->finance)->post(route('finance.assets.store'), [
            'name' => 'Concrete mixer 750L', 'category' => 'heavy_equipment', 'acquired_via' => 'inventory',
            'inventory_item_id' => $costed->id, 'acquisition_date' => now()->toDateString(), 'useful_life_months' => 84,
        ])->assertSessionHasNoErrors()->assertSessionHas('success');

        $asset = FixedAsset::firstOrFail();
        $this->assertEquals(180_000, (float) $asset->cost, 'Stock value becomes the asset cost.');
        $this->assertSame(1.0, InventoryItem::findOrFail($costed->id)->quantity);
        $this->assertSame(180_000.0, $this->reports->accountBalance('inventory'));
        $this->assertSame(180_000.0, $this->reports->accountBalance('fixed_assets'));

        // Uncosted stock (entered before costing) is valued now against opening equity.
        $uncosted = InventoryItem::create(['item_no' => 'EXC', 'name' => 'Excavator CAT 320', 'unit_of_measurement' => 'pcs', 'quantity' => 1, 'warehouse_id' => $warehouse->id, 'store_location' => $warehouse->name, 'in_date' => now()->toDateString()]);
        $this->actingAs($this->finance)->post(route('finance.assets.store'), [
            'name' => 'Excavator CAT 320', 'category' => 'heavy_equipment', 'acquired_via' => 'inventory',
            'inventory_item_id' => $uncosted->id, 'acquisition_date' => now()->toDateString(), 'cost' => 9_500_000, 'useful_life_months' => 120,
        ])->assertSessionHasNoErrors();
        $this->assertSame(0.0, InventoryItem::findOrFail($uncosted->id)->quantity);
        $this->assertSame(9_680_000.0, $this->reports->accountBalance('fixed_assets'));
        $this->assertSame(1, JournalEntry::where('source_type', FixedAsset::class)->where('description', 'like', '%Excavator%')->count());
    }

    public function test_pages_render(): void
    {
        $this->actingAs($this->finance);
        $this->get(route('finance.assets.index'))->assertOk()->assertInertia(fn ($p) => $p->component('Finance/Assets/Index'));
        $this->get(route('finance.assets.create'))->assertOk()->assertInertia(fn ($p) => $p->component('Finance/Assets/Create'));
    }
}
