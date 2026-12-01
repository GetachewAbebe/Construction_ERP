<?php

declare(strict_types=1);

namespace Tests\Feature\Finance;

use App\Models\ClientPaymentCertificate;
use App\Models\Project;
use App\Models\Subcontractor;
use App\Models\SubcontractorCertificate;
use App\Models\SubcontractorPayment;
use App\Models\User;
use App\Services\Ledger\LedgerReports;
use App\Services\Projects\ContractSettlementService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Testing\TestResponse;
use Spatie\Permission\Models\Role;
use Symfony\Component\HttpFoundation\Response;
use Tests\TestCase;

class ContractSettlementTest extends TestCase
{
    use RefreshDatabase;

    private User $engineer;

    private User $finance;

    private Project $project;

    private LedgerReports $reports;

    protected function setUp(): void
    {
        parent::setUp();

        foreach (['Administrator', 'FinancialManager', 'HumanResourceManager'] as $role) {
            Role::firstOrCreate(['name' => $role, 'guard_name' => 'web']);
        }
        $this->engineer = User::factory()->create(['role' => 'Administrator']);
        $this->engineer->assignRole('Administrator');
        $this->finance = User::factory()->create(['role' => 'FinancialManager']);
        $this->finance->assignRole('FinancialManager');
        $this->project = Project::create(['name' => 'Bole Tower', 'budget' => 10_000_000, 'status' => 'in_progress']);
        $this->reports = app(LedgerReports::class);
    }

    private function approvedSubcontractorCertificate(): SubcontractorCertificate
    {
        $sub = Subcontractor::create(['project_id' => $this->project->id, 'name' => 'Abay Masonry', 'trade' => 'Masonry', 'contract_sum' => 1_000_000, 'status' => 'active']);
        $this->actingAs($this->engineer)->post(route('contracts.subcontractors.certificates.store', $sub), [
            'period_start' => now()->subMonth()->toDateString(), 'period_end' => now()->toDateString(),
            'work_description' => 'Block work', 'gross_amount' => 200_000, 'retention_percent' => 5,
        ]);
        $cert = SubcontractorCertificate::firstOrFail();
        $this->actingAs($this->finance)->post(route('contracts.certificates.approve', $cert))->assertSessionHas('success');

        return SubcontractorCertificate::findOrFail($cert->id);
    }

    /**
     * @return TestResponse<Response>
     */
    private function pay(string $url, float $amount): TestResponse
    {
        return $this->actingAs($this->finance)->post($url, ['amount' => $amount, 'payment_date' => now()->toDateString(), 'payment_method' => 'Bank Transfer']);
    }

    public function test_subcontractor_certificate_payments_with_withholding_and_retention_release(): void
    {
        $cert = $this->approvedSubcontractorCertificate(); // gross 200,000, retention 10,000, net 190,000
        $url = route('finance.subcontractors.certificates.pay', $cert);

        $this->pay($url, 100_000)->assertSessionHas('success');  // 2% WHT = 2,000 withheld, 98,000 paid
        $cert = SubcontractorCertificate::findOrFail($cert->id);
        $this->assertEquals(100_000, (float) $cert->amount_paid);
        $this->assertSame('approved', $cert->status->value);

        $this->pay($url, 90_000.01)->assertSessionHasErrors('amount');
        $this->pay($url, 90_000)->assertSessionHas('success');
        $this->assertSame('paid', SubcontractorCertificate::findOrFail($cert->id)->status->value);
        $this->pay($url, 1)->assertSessionHas('error'); // already paid

        $this->assertSame(0.0, $this->reports->accountBalance('subcontractor_payable'));
        $this->assertSame(-186_200.0, $this->reports->accountBalance('bank')); // 98,000 + 88,200
        $this->assertSame(3_800.0, $this->reports->accountBalance('withholding_tax'));

        // Retention release at the end of the defects period.
        $sub = Subcontractor::firstOrFail();
        $releaseUrl = route('finance.subcontractors.retention.release', $sub);
        $this->pay($releaseUrl, 10_000.01)->assertSessionHasErrors('amount');
        $this->pay($releaseUrl, 10_000)->assertSessionHas('success');
        $this->assertSame(0.0, $this->reports->accountBalance('retention_payable'));
        $this->assertSame(0.0, app(ContractSettlementService::class)->subcontractorRetentionHeld($sub));
        $this->assertTrue($this->reports->trialBalance()['balanced']);
    }

    public function test_only_finance_can_pay_subcontractors(): void
    {
        $cert = $this->approvedSubcontractorCertificate();
        $hr = User::factory()->create(['role' => 'HumanResourceManager']);
        $hr->assignRole('HumanResourceManager');

        $this->actingAs($hr)->post(route('finance.subcontractors.certificates.pay', $cert), [
            'amount' => 1_000, 'payment_date' => now()->toDateString(), 'payment_method' => 'Cash',
        ])->assertForbidden();
    }

    public function test_client_advance_is_recovered_and_retention_is_collected(): void
    {
        // Advance received first.
        $this->actingAs($this->finance)->post(route('finance.receivables.advances.store'), [
            'project_id' => $this->project->id, 'amount' => 1_000_000, 'receipt_date' => now()->toDateString(), 'payment_method' => 'CPO',
        ])->assertSessionHas('success');
        $this->assertSame(1_000_000.0, $this->reports->accountBalance('client_advances'));

        // IPC 5M: retention 5% (250k), advance recovery 10% (500k).
        $this->actingAs($this->engineer)->post(route('finance.client-certificates.store'), [
            'project_id' => $this->project->id, 'period_start' => now()->subMonth()->toDateString(), 'period_end' => now()->toDateString(),
            'submission_date' => now()->toDateString(), 'work_description' => 'Foundations',
            'cumulative_gross_amount' => 5_000_000, 'previous_gross_amount' => 0,
            'retention_rate' => 5, 'advance_recoupment_rate' => 10, 'tax_rate' => 15,
        ]);
        $ipc = ClientPaymentCertificate::firstOrFail();
        $this->actingAs($this->finance)->post(route('finance.client-certificates.certify', $ipc))->assertSessionHas('success');

        $settlement = app(ContractSettlementService::class);
        $project = Project::findOrFail($this->project->id);
        $this->assertSame(500_000.0, $settlement->clientAdvanceOutstanding($project));
        $this->assertSame(500_000.0, $this->reports->accountBalance('client_advances'), 'Advance liability now matches the unrecovered balance.');
        $this->assertSame(250_000.0, $settlement->clientRetentionHeld($project));

        // Part of the retention released at practical completion.
        $url = route('finance.receivables.retention-releases.store');
        $base = ['project_id' => $project->id, 'release_date' => now()->toDateString(), 'payment_method' => 'Bank Transfer', 'notes' => '50% at practical completion'];
        $this->actingAs($this->finance)->post($url, $base + ['amount' => 125_000])->assertSessionHas('success');
        $this->actingAs($this->finance)->post($url, $base + ['amount' => 125_000.01])->assertSessionHasErrors('amount');
        $this->assertSame(125_000.0, $this->reports->accountBalance('retention_receivable'));

        // Aging: due in 30 days -> current today, 1-30 days late after 45 days.
        $now = $settlement->receivablesAging()['totals'];
        $this->assertSame(4_887_500.0, $now['current']);
        $later = $settlement->receivablesAging(now()->addDays(45))['totals'];
        $this->assertSame(4_887_500.0, $later['d1_30']);
        $this->assertSame(125_000.0, $later['retention_held']);
        $this->assertTrue($this->reports->trialBalance()['balanced']);

        $this->actingAs($this->finance)->get(route('finance.receivables.index'))->assertOk()
            ->assertInertia(fn ($p) => $p->component('Finance/Receivables/Index')->has('aging.rows', 1));
    }

    public function test_backfill_settles_certificates_marked_paid_before_payments_existed(): void
    {
        $cert = $this->approvedSubcontractorCertificate();
        // Legacy data: status flipped to paid with no payment record.
        $cert->forceFill(['status' => 'paid', 'amount_paid' => $cert->net_payable])->save();
        $this->assertSame(190_000.0, $this->reports->accountBalance('subcontractor_payable'));

        $this->assertSame(0, Artisan::call('ledger:backfill'));
        $this->assertSame(0, Artisan::call('ledger:backfill'));

        $this->assertSame(0.0, $this->reports->accountBalance('subcontractor_payable'));
        $this->assertSame(1, SubcontractorPayment::count());
    }
}
