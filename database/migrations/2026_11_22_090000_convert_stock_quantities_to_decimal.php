<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Stock was stored as whole numbers while PO / GRN / work-order lines are decimal,
 * so fractional receipts (e.g. 2.4 t of rebar, 0.5 L of oil) were silently rounded.
 * Loans stay integer: they track discrete tools/assets.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('inventory_items', function (Blueprint $table) {
            $table->decimal('quantity', 14, 3)->default(0)->change();
        });

        Schema::table('inventory_logs', function (Blueprint $table) {
            $table->decimal('change_amount', 14, 3)->change();
            $table->decimal('previous_quantity', 14, 3)->change();
            $table->decimal('new_quantity', 14, 3)->change();
        });
    }

    public function down(): void
    {
        // Lossy: fractional quantities are rounded back to whole numbers.
        Schema::table('inventory_items', function (Blueprint $table) {
            $table->integer('quantity')->default(0)->change();
        });

        Schema::table('inventory_logs', function (Blueprint $table) {
            $table->integer('change_amount')->change();
            $table->integer('previous_quantity')->change();
            $table->integer('new_quantity')->change();
        });
    }
};
