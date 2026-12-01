<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Accounts payable: supplier invoices matched against PO + goods receipt
 * (three-way match), approval, and supplier payments.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('purchase_order_items', function (Blueprint $table) {
            $table->decimal('quantity_invoiced', 12, 2)->default(0)->after('quantity_received');
        });

        Schema::create('supplier_invoices', function (Blueprint $table) {
            $table->id();
            $table->string('invoice_no', 30)->unique();            // internal reference, e.g. SINV-2026-0001
            $table->string('vendor_invoice_no', 100);              // number printed on the supplier's invoice
            $table->foreignId('vendor_id')->constrained('vendors')->restrictOnDelete();
            $table->foreignId('purchase_order_id')->constrained('purchase_orders')->restrictOnDelete();
            $table->foreignId('project_id')->nullable()->constrained('projects')->nullOnDelete();
            $table->date('invoice_date');
            $table->date('due_date');
            $table->decimal('subtotal', 15, 2);
            $table->decimal('tax_rate', 5, 2)->default(15);
            $table->decimal('tax_amount', 15, 2)->default(0);
            $table->decimal('total_amount', 15, 2);                // subtotal + VAT
            $table->decimal('withholding_rate', 5, 2)->default(0);
            $table->decimal('withholding_amount', 15, 2)->default(0);
            $table->decimal('net_payable', 15, 2);                 // total - withholding (paid to supplier)
            $table->decimal('price_variance', 15, 2)->default(0);  // invoice vs PO price, within tolerance
            $table->decimal('amount_paid', 15, 2)->default(0);
            $table->decimal('balance_due', 15, 2);
            $table->string('status', 30)->default('pending_approval'); // pending_approval, approved, partially_paid, paid, rejected
            $table->foreignId('submitted_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('approved_at')->nullable();
            $table->text('rejection_reason')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['status', 'due_date']);
            $table->index('purchase_order_id');
            $table->index(['vendor_id', 'vendor_invoice_no']);
        });

        Schema::create('supplier_invoice_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('supplier_invoice_id')->constrained('supplier_invoices')->cascadeOnDelete();
            $table->foreignId('purchase_order_item_id')->constrained('purchase_order_items')->restrictOnDelete();
            $table->string('item_name');
            $table->string('unit_of_measurement', 50);
            $table->decimal('quantity', 12, 2);
            $table->decimal('po_unit_price', 14, 2);   // price accrued at goods receipt
            $table->decimal('unit_price', 14, 2);      // price on the supplier's invoice
            $table->decimal('line_total', 15, 2);
            $table->timestamps();
        });

        Schema::create('supplier_payments', function (Blueprint $table) {
            $table->id();
            $table->string('payment_no', 30)->unique();
            $table->foreignId('supplier_invoice_id')->constrained('supplier_invoices')->restrictOnDelete();
            $table->foreignId('vendor_id')->constrained('vendors')->restrictOnDelete();
            $table->date('payment_date');
            $table->decimal('amount', 15, 2);
            $table->string('payment_method', 50);       // Bank Transfer, CPO, Cheque, Cash
            $table->string('bank_name', 100)->nullable();
            $table->string('reference', 100)->nullable();
            $table->foreignId('paid_by')->nullable()->constrained('users')->nullOnDelete();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['vendor_id', 'payment_date']);
        });

        if (DB::getDriverName() === 'pgsql') {
            // The same supplier invoice must never be entered twice (case-insensitive);
            // a rejected invoice's number may be re-used for the corrected one.
            DB::statement("CREATE UNIQUE INDEX supplier_invoices_vendor_number_unique ON supplier_invoices (vendor_id, LOWER(vendor_invoice_no)) WHERE status <> 'rejected'");
            DB::statement('ALTER TABLE supplier_invoices ADD CONSTRAINT supplier_invoices_amounts_check CHECK (subtotal >= 0 AND amount_paid >= 0 AND balance_due >= 0 AND amount_paid <= net_payable)');
            DB::statement('ALTER TABLE supplier_payments ADD CONSTRAINT supplier_payments_amount_check CHECK (amount > 0)');
            DB::statement('ALTER TABLE purchase_order_items ADD CONSTRAINT purchase_order_items_invoiced_check CHECK (quantity_invoiced >= 0 AND quantity_invoiced <= quantity_received)');
        }

        $now = now();
        DB::table('ledger_accounts')->insertOrIgnore([
            ['code' => '2210', 'name' => 'Withholding Tax Payable', 'type' => 'liability', 'is_system' => true, 'is_active' => true, 'created_at' => $now, 'updated_at' => $now],
            ['code' => '5150', 'name' => 'Purchase Price Variance', 'type' => 'expense', 'is_system' => true, 'is_active' => true, 'created_at' => $now, 'updated_at' => $now],
        ]);
    }

    public function down(): void
    {
        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE purchase_order_items DROP CONSTRAINT IF EXISTS purchase_order_items_invoiced_check');
        }
        Schema::dropIfExists('supplier_payments');
        Schema::dropIfExists('supplier_invoice_items');
        Schema::dropIfExists('supplier_invoices');
        Schema::table('purchase_order_items', function (Blueprint $table) {
            $table->dropColumn('quantity_invoiced');
        });
        DB::table('ledger_accounts')->whereIn('code', ['2210', '5150'])
            ->whereNotExists(fn ($q) => $q->select(DB::raw(1))->from('journal_lines')->whereColumn('journal_lines.ledger_account_id', 'ledger_accounts.id'))
            ->delete();
    }
};
