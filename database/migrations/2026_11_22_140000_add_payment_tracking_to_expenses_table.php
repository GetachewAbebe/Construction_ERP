<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Expense vouchers are approved first (posted to Accrued Expenses Payable) and paid
 * later. Track the payment so the accrual is cleared from the ledger.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('expenses', function (Blueprint $table) {
            $table->string('payment_status', 20)->nullable()->after('status'); // unpaid, paid (null until approved)
            $table->date('paid_at')->nullable()->after('payment_status');
            $table->foreignId('paid_by')->nullable()->after('paid_at')->constrained('users')->nullOnDelete();
            $table->string('payment_method', 50)->nullable()->after('paid_by');
            $table->string('payment_reference', 100)->nullable()->after('payment_method');
            $table->index(['status', 'payment_status']);
        });

        // Muster-roll payouts were paid when they were approved.
        DB::table('expenses')
            ->where('status', 'approved')
            ->whereIn('id', DB::table('muster_rolls')->whereNotNull('expense_id')->select('expense_id'))
            ->update(['payment_status' => 'paid']);

        DB::table('expenses')->where('status', 'approved')->whereNull('payment_status')->update(['payment_status' => 'unpaid']);
    }

    public function down(): void
    {
        Schema::table('expenses', function (Blueprint $table) {
            $table->dropIndex(['status', 'payment_status']);
            $table->dropConstrainedForeignId('paid_by');
            $table->dropColumn(['payment_status', 'paid_at', 'payment_method', 'payment_reference']);
        });
    }
};
