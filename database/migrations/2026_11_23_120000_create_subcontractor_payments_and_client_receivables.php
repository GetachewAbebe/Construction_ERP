<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Closes money flows that were recorded but never settled:
 * - payments to subcontractors (certificates and retention release)
 * - advance payments received from clients
 * - retention released and collected from clients
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('subcontractor_certificates', function (Blueprint $table) {
            $table->decimal('amount_paid', 15, 2)->default(0)->after('net_payable');
        });

        // Certificates already marked paid before payments existed are treated as fully paid.
        DB::table('subcontractor_certificates')->where('status', 'paid')->update(['amount_paid' => DB::raw('net_payable')]);

        Schema::create('subcontractor_payments', function (Blueprint $table) {
            $table->id();
            $table->string('payment_no', 30)->unique();                 // SCP-2026-0001
            $table->foreignId('subcontractor_id')->constrained('subcontractors')->restrictOnDelete();
            $table->foreignId('subcontractor_certificate_id')->nullable()->constrained('subcontractor_certificates')->restrictOnDelete();
            $table->string('type', 30);                                   // certificate, retention_release
            $table->date('payment_date');
            $table->decimal('gross_amount', 15, 2);                       // liability settled
            $table->decimal('withholding_rate', 5, 2)->default(0);
            $table->decimal('withholding_amount', 15, 2)->default(0);
            $table->decimal('net_paid', 15, 2);                           // cash to the subcontractor
            $table->string('payment_method', 50);
            $table->string('reference', 100)->nullable();
            $table->foreignId('paid_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['subcontractor_id', 'type']);
        });

        Schema::create('client_advance_receipts', function (Blueprint $table) {
            $table->id();
            $table->string('receipt_no', 30)->unique();                 // ADV-2026-0001
            $table->foreignId('project_id')->constrained('projects')->restrictOnDelete();
            $table->date('receipt_date');
            $table->decimal('amount', 15, 2);
            $table->string('payment_method', 50);
            $table->string('bank_name', 100)->nullable();
            $table->string('reference', 100)->nullable();                // CPO / transfer ref, advance guarantee no.
            $table->foreignId('received_by')->nullable()->constrained('users')->nullOnDelete();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('client_retention_releases', function (Blueprint $table) {
            $table->id();
            $table->string('release_no', 30)->unique();                 // RTR-2026-0001
            $table->foreignId('project_id')->constrained('projects')->restrictOnDelete();
            $table->date('release_date');
            $table->decimal('amount', 15, 2);
            $table->string('payment_method', 50);
            $table->string('reference', 100)->nullable();
            $table->foreignId('received_by')->nullable()->constrained('users')->nullOnDelete();
            $table->text('notes')->nullable();                           // e.g. 50% at practical completion
            $table->timestamps();
        });

        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE subcontractor_certificates ADD CONSTRAINT subcontractor_certificates_paid_check CHECK (amount_paid >= 0 AND amount_paid <= net_payable)');
            DB::statement('ALTER TABLE subcontractor_payments ADD CONSTRAINT subcontractor_payments_amounts_check CHECK (gross_amount > 0 AND net_paid >= 0 AND withholding_amount >= 0)');
            DB::statement('ALTER TABLE client_advance_receipts ADD CONSTRAINT client_advance_receipts_amount_check CHECK (amount > 0)');
            DB::statement('ALTER TABLE client_retention_releases ADD CONSTRAINT client_retention_releases_amount_check CHECK (amount > 0)');
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('client_retention_releases');
        Schema::dropIfExists('client_advance_receipts');
        Schema::dropIfExists('subcontractor_payments');
        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE subcontractor_certificates DROP CONSTRAINT IF EXISTS subcontractor_certificates_paid_check');
        }
        Schema::table('subcontractor_certificates', fn (Blueprint $table) => $table->dropColumn('amount_paid'));
    }
};
