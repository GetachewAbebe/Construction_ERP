<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Payments of taxes and statutory deductions to the authorities
 * (VAT, withholding tax, PAYE, pension, other payroll deductions).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('statutory_remittances', function (Blueprint $table) {
            $table->id();
            $table->string('remittance_no', 30)->unique();        // REM-2026-0001
            $table->string('type', 30);                            // vat, withholding_tax, income_tax, pension, payroll_deductions
            $table->string('period_label', 20);                    // tax period paid, e.g. 2026-10
            $table->date('payment_date');
            $table->decimal('amount_paid', 15, 2);                 // cash out (0 when VAT input exceeds output)
            $table->decimal('vat_output_cleared', 15, 2)->default(0);
            $table->decimal('vat_input_cleared', 15, 2)->default(0);
            $table->string('payment_method', 50);
            $table->string('reference', 100)->nullable();          // ERCA / pension agency receipt no.
            $table->text('notes')->nullable();
            $table->foreignId('paid_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['type', 'payment_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('statutory_remittances');
    }
};
