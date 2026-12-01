<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * The Employee model already declared these fields, but the columns were never created.
 * Payroll needs them: TIN and pension number for remittances, bank details for salary transfers.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('employees', function (Blueprint $table) {
            foreach (['tin_number' => 30, 'pension_number' => 50, 'bank_name' => 100, 'bank_account' => 50] as $column => $length) {
                if (! Schema::hasColumn('employees', $column)) {
                    $table->string($column, $length)->nullable();
                }
            }
        });
    }

    public function down(): void
    {
        Schema::table('employees', function (Blueprint $table) {
            $table->dropColumn(['tin_number', 'pension_number', 'bank_name', 'bank_account']);
        });
    }
};
