<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\ClientPaymentCertificate;
use App\Models\Project;
use App\Models\PurchaseOrder;
use App\Models\User;
use App\Services\DocumentNumbers;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use RuntimeException;
use Tests\TestCase;

class DocumentNumbersTest extends TestCase
{
    use RefreshDatabase;

    public function test_numbers_are_sequential_and_continue_from_existing_documents(): void
    {
        $year = date('Y');
        // Simulate numbers issued before the sequence table existed (one of them deleted).
        DB::table('vendors')->insert(['name' => 'V', 'code' => 'V1', 'created_at' => now(), 'updated_at' => now()]);
        $vendorId = (int) DB::table('vendors')->value('id');
        $userId = User::factory()->create()->id;
        foreach (['0007', '0012'] as $n) {
            DB::table('purchase_orders')->insert([
                'po_no' => "PO-{$year}-{$n}", 'vendor_id' => $vendorId, 'created_by' => $userId,
                'order_date' => now()->toDateString(), 'created_at' => now(), 'updated_at' => now(),
                'deleted_at' => $n === '0012' ? now() : null,
            ]);
        }

        $this->assertSame("PO-{$year}-0013", PurchaseOrder::previewPoNo());
        $this->assertSame("PO-{$year}-0013", PurchaseOrder::previewPoNo(), 'Previewing must not consume a number.');
        $this->assertSame("PO-{$year}-0013", PurchaseOrder::generatePoNo());
        $this->assertSame("PO-{$year}-0014", PurchaseOrder::generatePoNo());
    }

    public function test_rolled_back_transaction_releases_the_number(): void
    {
        $prefix = 'GRN-'.date('Y').'-';
        try {
            DB::transaction(function () {
                DocumentNumbers::next('goods_receiving_notes', 'grn_no', 'GRN-'.date('Y').'-');
                throw new RuntimeException('save failed');
            });
        } catch (RuntimeException) {
        }

        $this->assertSame("{$prefix}0001", DocumentNumbers::next('goods_receiving_notes', 'grn_no', $prefix));
    }

    public function test_projects_sharing_a_name_prefix_get_distinct_certificate_numbers(): void
    {
        $tower = Project::create(['name' => 'Bole Tower', 'budget' => 1, 'status' => 'in_progress']);
        $mall = Project::create(['name' => 'Bole Mall', 'budget' => 1, 'status' => 'in_progress']);

        $first = ClientPaymentCertificate::generateCertificateNo($tower);
        $second = ClientPaymentCertificate::generateCertificateNo($mall);

        $this->assertSame('IPC-BOL-01', $first);
        $this->assertSame('IPC-BOL-02', $second);
    }
}
