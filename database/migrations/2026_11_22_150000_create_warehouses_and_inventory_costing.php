<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

/**
 * Inventory costing and warehouses.
 *
 * - Each inventory_items row is stock of one item in one warehouse (this was already
 *   the model, with the free-text store_location); store_location becomes a real
 *   warehouse and is kept in sync for display.
 * - Each stock row carries a moving-average unit cost.
 * - inventory_logs becomes a valued stock ledger (quantity and value per movement).
 * - Material issue vouchers charge stock to projects.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('warehouses', function (Blueprint $table) {
            $table->id();
            $table->string('code', 30)->unique();
            $table->string('name')->unique();
            $table->string('location')->nullable();
            $table->foreignId('project_id')->nullable()->constrained('projects')->nullOnDelete(); // site store
            $table->string('keeper_name')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::table('inventory_items', function (Blueprint $table) {
            $table->foreignId('warehouse_id')->nullable()->after('store_location')->constrained('warehouses')->restrictOnDelete();
            $table->decimal('unit_cost', 16, 4)->default(0)->after('quantity');
            $table->index(['warehouse_id', 'item_no']);
        });

        Schema::table('inventory_logs', function (Blueprint $table) {
            $table->foreignId('warehouse_id')->nullable()->after('inventory_item_id')->constrained('warehouses')->nullOnDelete();
            $table->decimal('unit_cost', 16, 4)->nullable()->after('new_quantity');
            $table->decimal('value', 15, 2)->nullable()->after('unit_cost'); // signed value of the movement
            $table->foreignId('project_id')->nullable()->after('value')->constrained('projects')->nullOnDelete();
            $table->string('source_type', 100)->nullable()->after('project_id');
            $table->unsignedBigInteger('source_id')->nullable()->after('source_type');
            $table->index(['source_type', 'source_id']);
            $table->index(['inventory_item_id', 'created_at']);
        });

        // Existing locations become warehouses; items without one go to a main store.
        $now = now();
        $locations = DB::table('inventory_items')->whereNotNull('store_location')->where('store_location', '!=', '')
            ->distinct()->orderBy('store_location')->pluck('store_location');
        $usedCodes = [];
        foreach ($locations as $location) {
            $base = strtoupper(Str::limit((string) preg_replace('/[^A-Za-z0-9]/', '', Str::ascii((string) $location)), 10, '')) ?: 'WH';
            $code = $base;
            for ($i = 2; in_array($code, $usedCodes, true); $i++) {
                $code = "{$base}{$i}";
            }
            $usedCodes[] = $code;
            $id = DB::table('warehouses')->insertGetId(['code' => $code, 'name' => trim((string) $location), 'created_at' => $now, 'updated_at' => $now]);
            DB::table('inventory_items')->where('store_location', $location)->update(['warehouse_id' => $id]);
        }

        if (DB::table('inventory_items')->whereNull('warehouse_id')->exists() || ! DB::table('warehouses')->exists()) {
            $main = DB::table('warehouses')->where('name', 'Main Store')->value('id')
                ?? DB::table('warehouses')->insertGetId(['code' => in_array('MAIN', $usedCodes, true) ? 'MAINSTORE' : 'MAIN', 'name' => 'Main Store', 'created_at' => $now, 'updated_at' => $now]);
            DB::table('inventory_items')->whereNull('warehouse_id')->update(['warehouse_id' => $main, 'store_location' => 'Main Store']);
        }

        Schema::create('material_issues', function (Blueprint $table) {
            $table->id();
            $table->string('issue_no', 30)->unique();          // SIV-2026-0001
            $table->foreignId('warehouse_id')->constrained('warehouses')->restrictOnDelete();
            $table->foreignId('project_id')->constrained('projects')->restrictOnDelete();
            $table->date('issue_date');
            $table->string('issued_to');                         // receiving foreman / engineer
            $table->string('purpose', 500)->nullable();
            $table->decimal('total_value', 15, 2)->default(0);
            $table->foreignId('issued_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->index(['project_id', 'issue_date']);
        });

        Schema::create('material_issue_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('material_issue_id')->constrained('material_issues')->cascadeOnDelete();
            $table->foreignId('inventory_item_id')->constrained('inventory_items')->restrictOnDelete();
            $table->string('item_name');
            $table->string('unit_of_measurement', 50);
            $table->decimal('quantity', 14, 3);
            $table->decimal('unit_cost', 16, 4);
            $table->decimal('value', 15, 2);
            $table->timestamps();
        });

        DB::table('ledger_accounts')->insertOrIgnore([
            ['code' => '3200', 'name' => 'Opening Balance Equity', 'type' => 'equity', 'is_system' => true, 'is_active' => true, 'created_at' => $now, 'updated_at' => $now],
            ['code' => '5160', 'name' => 'Inventory Adjustments & Shrinkage', 'type' => 'expense', 'is_system' => true, 'is_active' => true, 'created_at' => $now, 'updated_at' => $now],
        ]);
    }

    public function down(): void
    {
        Schema::dropIfExists('material_issue_items');
        Schema::dropIfExists('material_issues');

        Schema::table('inventory_logs', function (Blueprint $table) {
            $table->dropIndex(['source_type', 'source_id']);
            $table->dropIndex(['inventory_item_id', 'created_at']);
            $table->dropConstrainedForeignId('warehouse_id');
            $table->dropConstrainedForeignId('project_id');
            $table->dropColumn(['unit_cost', 'value', 'source_type', 'source_id']);
        });

        Schema::table('inventory_items', function (Blueprint $table) {
            $table->dropIndex(['warehouse_id', 'item_no']);
            $table->dropConstrainedForeignId('warehouse_id');
            $table->dropColumn('unit_cost');
        });

        Schema::dropIfExists('warehouses');

        DB::table('ledger_accounts')->whereIn('code', ['3200', '5160'])
            ->whereNotExists(fn ($q) => $q->select(DB::raw(1))->from('journal_lines')->whereColumn('journal_lines.ledger_account_id', 'ledger_accounts.id'))
            ->delete();
    }
};
