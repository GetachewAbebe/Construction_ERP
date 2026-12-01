<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Columns for the approval workflow:
 * - subcontractor certificates are now submitted, then approved by someone else
 * - large purchase orders wait for approval and can be rejected with a reason
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('subcontractor_certificates', function (Blueprint $table) {
            $table->foreignId('submitted_by')->nullable()->after('project_id')->constrained('users')->nullOnDelete();
            $table->timestamp('approved_at')->nullable()->after('approved_by');
        });

        // Existing certificates were approved by whoever created them.
        DB::table('subcontractor_certificates')->whereNull('submitted_by')->update([
            'submitted_by' => DB::raw('approved_by'),
            'approved_at' => DB::raw('created_at'),
        ]);

        Schema::table('purchase_orders', function (Blueprint $table) {
            $table->text('rejection_reason')->nullable()->after('approved_at');
        });
    }

    public function down(): void
    {
        Schema::table('purchase_orders', function (Blueprint $table) {
            $table->dropColumn('rejection_reason');
        });

        Schema::table('subcontractor_certificates', function (Blueprint $table) {
            $table->dropConstrainedForeignId('submitted_by');
            $table->dropColumn('approved_at');
        });
    }
};
