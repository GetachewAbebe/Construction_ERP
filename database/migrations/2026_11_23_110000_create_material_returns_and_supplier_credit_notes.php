<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * - Material returns: unused materials coming back from site to store, against the store issue voucher.
 * - Supplier credit notes: price allowances and goods returned to the supplier, against a supplier invoice.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('material_issue_items', function (Blueprint $table) {
            $table->decimal('returned_quantity', 14, 3)->default(0)->after('quantity');
        });

        Schema::create('material_returns', function (Blueprint $table) {
            $table->id();
            $table->string('return_no', 30)->unique();              // MRN-2026-0001
            $table->foreignId('material_issue_id')->constrained('material_issues')->restrictOnDelete();
            $table->date('return_date');
            $table->string('returned_by_name');                      // site person bringing it back
            $table->string('reason', 500)->nullable();
            $table->decimal('total_value', 15, 2)->default(0);
            $table->foreignId('received_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('material_return_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('material_return_id')->constrained('material_returns')->cascadeOnDelete();
            $table->foreignId('material_issue_item_id')->constrained('material_issue_items')->restrictOnDelete();
            $table->foreignId('inventory_item_id')->constrained('inventory_items')->restrictOnDelete();
            $table->decimal('quantity', 14, 3);
            $table->decimal('unit_cost', 16, 4);
            $table->decimal('value', 15, 2);
            $table->timestamps();
        });

        Schema::table('supplier_invoices', function (Blueprint $table) {
            $table->decimal('credited_amount', 15, 2)->default(0)->after('amount_paid');
        });

        Schema::create('supplier_credit_notes', function (Blueprint $table) {
            $table->id();
            $table->string('credit_note_no', 30)->unique();          // SCN-2026-0001
            $table->string('vendor_credit_note_no', 100)->nullable(); // number on the supplier's document
            $table->foreignId('supplier_invoice_id')->constrained('supplier_invoices')->restrictOnDelete();
            $table->foreignId('vendor_id')->constrained('vendors')->restrictOnDelete();
            $table->string('type', 30);                               // price_adjustment, goods_return
            $table->date('credit_date');
            $table->string('reason', 500);
            $table->decimal('subtotal', 15, 2);
            $table->decimal('tax_amount', 15, 2);
            $table->decimal('withholding_amount', 15, 2);
            $table->decimal('net_amount', 15, 2);                     // reduces the supplier balance
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('supplier_credit_note_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('supplier_credit_note_id')->constrained('supplier_credit_notes')->cascadeOnDelete();
            $table->foreignId('supplier_invoice_item_id')->constrained('supplier_invoice_items')->restrictOnDelete();
            $table->decimal('quantity', 12, 2);                       // returned quantity (goods_return)
            $table->decimal('unit_price', 14, 2);
            $table->decimal('line_total', 15, 2);
            $table->decimal('stock_value', 15, 2)->default(0);        // value taken out of inventory at moving average
            $table->timestamps();
        });

        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE material_issue_items ADD CONSTRAINT material_issue_items_returned_check CHECK (returned_quantity >= 0 AND returned_quantity <= quantity)');
            DB::statement('ALTER TABLE supplier_invoices DROP CONSTRAINT IF EXISTS supplier_invoices_amounts_check');
            DB::statement('ALTER TABLE supplier_invoices ADD CONSTRAINT supplier_invoices_amounts_check CHECK (subtotal >= 0 AND amount_paid >= 0 AND credited_amount >= 0 AND balance_due >= 0 AND amount_paid + credited_amount <= net_payable)');
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('supplier_credit_note_items');
        Schema::dropIfExists('supplier_credit_notes');
        Schema::dropIfExists('material_return_items');
        Schema::dropIfExists('material_returns');
        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE material_issue_items DROP CONSTRAINT IF EXISTS material_issue_items_returned_check');
            DB::statement('ALTER TABLE supplier_invoices DROP CONSTRAINT IF EXISTS supplier_invoices_amounts_check');
            DB::statement('ALTER TABLE supplier_invoices ADD CONSTRAINT supplier_invoices_amounts_check CHECK (subtotal >= 0 AND amount_paid >= 0 AND balance_due >= 0 AND amount_paid <= net_payable)');
        }
        Schema::table('supplier_invoices', fn (Blueprint $table) => $table->dropColumn('credited_amount'));
        Schema::table('material_issue_items', fn (Blueprint $table) => $table->dropColumn('returned_quantity'));
    }
};
