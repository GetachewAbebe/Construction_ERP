<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Fixed-asset register with monthly straight-line depreciation and disposal.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('fixed_assets', function (Blueprint $table) {
            $table->id();
            $table->string('asset_no', 30)->unique();                 // FA-2026-0001
            $table->string('name');
            $table->string('category', 40);                           // heavy_equipment, vehicles, tools, buildings, office_it, furniture
            $table->string('serial_number', 100)->nullable();
            $table->text('description')->nullable();
            $table->foreignId('equipment_id')->nullable()->constrained('equipment')->nullOnDelete();
            $table->foreignId('project_id')->nullable()->constrained('projects')->nullOnDelete(); // where it is used / charged
            $table->string('acquired_via', 20);                       // opening, bank, cash, inventory
            $table->foreignId('inventory_item_id')->nullable()->constrained('inventory_items')->nullOnDelete();
            $table->date('acquisition_date');
            $table->decimal('cost', 15, 2);
            $table->decimal('residual_value', 15, 2)->default(0);
            $table->unsignedSmallInteger('useful_life_months');
            $table->decimal('accumulated_depreciation', 15, 2)->default(0);
            $table->string('status', 20)->default('active');          // active, fully_depreciated, disposed
            $table->date('disposed_at')->nullable();
            $table->decimal('disposal_proceeds', 15, 2)->nullable();
            $table->decimal('disposal_gain_loss', 15, 2)->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['status', 'category']);
        });

        Schema::create('depreciation_runs', function (Blueprint $table) {
            $table->id();
            $table->string('period', 7)->unique();                    // 2026-11
            $table->decimal('total_amount', 15, 2);
            $table->unsignedInteger('asset_count');
            $table->foreignId('posted_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('depreciation_lines', function (Blueprint $table) {
            $table->id();
            $table->foreignId('depreciation_run_id')->constrained('depreciation_runs')->cascadeOnDelete();
            $table->foreignId('fixed_asset_id')->constrained('fixed_assets')->restrictOnDelete();
            $table->decimal('amount', 15, 2);
            $table->decimal('accumulated_after', 15, 2);
            $table->timestamps();

            $table->unique(['depreciation_run_id', 'fixed_asset_id']);
        });

        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE fixed_assets ADD CONSTRAINT fixed_assets_values_check CHECK (cost > 0 AND residual_value >= 0 AND residual_value < cost AND useful_life_months > 0 AND accumulated_depreciation >= 0 AND accumulated_depreciation <= cost - residual_value)');
        }

        $now = now();
        DB::table('ledger_accounts')->insertOrIgnore([
            ['code' => '1500', 'name' => 'Property, Plant & Equipment', 'type' => 'asset', 'is_system' => true, 'is_active' => true, 'created_at' => $now, 'updated_at' => $now],
            ['code' => '1590', 'name' => 'Accumulated Depreciation', 'type' => 'asset', 'is_system' => true, 'is_active' => true, 'created_at' => $now, 'updated_at' => $now],
            ['code' => '4900', 'name' => 'Gain on Disposal of Assets', 'type' => 'revenue', 'is_system' => true, 'is_active' => true, 'created_at' => $now, 'updated_at' => $now],
            ['code' => '5450', 'name' => 'Depreciation Expense', 'type' => 'expense', 'is_system' => true, 'is_active' => true, 'created_at' => $now, 'updated_at' => $now],
            ['code' => '5950', 'name' => 'Loss on Disposal of Assets', 'type' => 'expense', 'is_system' => true, 'is_active' => true, 'created_at' => $now, 'updated_at' => $now],
        ]);
    }

    public function down(): void
    {
        Schema::dropIfExists('depreciation_lines');
        Schema::dropIfExists('depreciation_runs');
        Schema::dropIfExists('fixed_assets');
        DB::table('ledger_accounts')->whereIn('code', ['1500', '1590', '4900', '5450', '5950'])
            ->whereNotExists(fn ($q) => $q->select(DB::raw(1))->from('journal_lines')->whereColumn('journal_lines.ledger_account_id', 'ledger_accounts.id'))
            ->delete();
    }
};
