<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Double-entry general ledger: chart of accounts, fiscal periods, journal entries.
 *
 * Journal entries are immutable once posted; corrections are made with reversing
 * entries. Every operational document (expense, GRN, client IPC, receipt,
 * subcontractor certificate) posts exactly one entry per business event, enforced
 * by the unique (source_type, source_id, event) key.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('ledger_accounts', function (Blueprint $table) {
            $table->id();
            $table->string('code', 20)->unique();
            $table->string('name');
            $table->string('type', 20); // asset, liability, equity, revenue, expense
            $table->foreignId('parent_id')->nullable()->constrained('ledger_accounts')->nullOnDelete();
            $table->boolean('is_system')->default(false); // used by automatic posting rules; cannot be deactivated
            $table->boolean('is_active')->default(true);
            $table->text('description')->nullable();
            $table->timestamps();

            $table->index(['type', 'is_active']);
        });

        Schema::create('fiscal_periods', function (Blueprint $table) {
            $table->id();
            $table->string('name', 50)->unique(); // e.g. 2026-11
            $table->date('start_date');
            $table->date('end_date');
            $table->string('status', 20)->default('open'); // open, closed
            $table->foreignId('closed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('closed_at')->nullable();
            $table->timestamps();

            $table->unique(['start_date', 'end_date']);
        });

        Schema::create('journal_entries', function (Blueprint $table) {
            $table->id();
            $table->string('entry_no', 30)->unique();
            $table->date('entry_date');
            $table->foreignId('fiscal_period_id')->constrained('fiscal_periods')->restrictOnDelete();
            $table->string('description', 500);
            $table->string('source_type', 100)->nullable(); // morph class of originating document
            $table->unsignedBigInteger('source_id')->nullable();
            $table->string('event', 50)->nullable(); // approved, certified, received, manual, reversal ...
            $table->foreignId('project_id')->nullable()->constrained('projects')->nullOnDelete();
            $table->foreignId('reversal_of_id')->nullable()->unique()->constrained('journal_entries')->restrictOnDelete();
            $table->decimal('total_amount', 15, 2);
            $table->foreignId('posted_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->unique(['source_type', 'source_id', 'event'], 'journal_entries_source_event_unique');
            $table->index('entry_date');
            $table->index(['project_id', 'entry_date']);
        });

        Schema::create('journal_lines', function (Blueprint $table) {
            $table->id();
            $table->foreignId('journal_entry_id')->constrained('journal_entries')->cascadeOnDelete();
            $table->foreignId('ledger_account_id')->constrained('ledger_accounts')->restrictOnDelete();
            $table->foreignId('project_id')->nullable()->constrained('projects')->nullOnDelete();
            $table->decimal('debit', 15, 2)->default(0);
            $table->decimal('credit', 15, 2)->default(0);
            $table->string('memo', 500)->nullable();
            $table->timestamps();

            $table->index(['ledger_account_id', 'journal_entry_id']);
            $table->index('project_id');
        });

        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE journal_lines ADD CONSTRAINT journal_lines_amounts_check CHECK (debit >= 0 AND credit >= 0 AND (debit = 0) <> (credit = 0))');
            DB::statement("ALTER TABLE ledger_accounts ADD CONSTRAINT ledger_accounts_type_check CHECK (type IN ('asset','liability','equity','revenue','expense'))");
            DB::statement("ALTER TABLE fiscal_periods ADD CONSTRAINT fiscal_periods_status_check CHECK (status IN ('open','closed'))");
        }

        $now = now();
        $accounts = [
            // Assets
            ['1010', 'Cash on Hand', 'asset'],
            ['1020', 'Bank Accounts', 'asset'],
            ['1200', 'Accounts Receivable - Clients', 'asset'],
            ['1210', 'Retention Receivable - Clients', 'asset'],
            ['1300', 'Inventory - Materials & Spares', 'asset'],
            ['1400', 'VAT Input Recoverable', 'asset'],
            // Liabilities
            ['2100', 'Accounts Payable - Suppliers', 'liability'],
            ['2110', 'Subcontractor Payable', 'liability'],
            ['2120', 'Goods Received Not Invoiced', 'liability'],
            ['2130', 'Retention Payable - Subcontractors', 'liability'],
            ['2150', 'Accrued Expenses Payable', 'liability'],
            ['2200', 'VAT Output Payable', 'liability'],
            ['2300', 'Client Advance Payments', 'liability'],
            // Equity
            ['3000', "Owner's Capital", 'equity'],
            ['3100', 'Retained Earnings', 'equity'],
            // Revenue
            ['4000', 'Contract Revenue', 'revenue'],
            // Expenses
            ['5100', 'Materials Cost', 'expense'],
            ['5200', 'Direct Labor & Wages', 'expense'],
            ['5300', 'Subcontract Costs', 'expense'],
            ['5400', 'Fuel & Machinery Operation', 'expense'],
            ['5410', 'Equipment Rental', 'expense'],
            ['5500', 'Transport & Logistics', 'expense'],
            ['5600', 'Permits & Legal', 'expense'],
            ['5700', 'Site Utilities & Overhead', 'expense'],
            ['5800', 'Equipment Maintenance & Repairs', 'expense'],
            ['5900', 'Contract Deductions & Penalties', 'expense'],
            ['5990', 'Other Expenses', 'expense'],
        ];

        DB::table('ledger_accounts')->insert(array_map(fn (array $a) => [
            'code' => $a[0],
            'name' => $a[1],
            'type' => $a[2],
            'is_system' => true,
            'is_active' => true,
            'created_at' => $now,
            'updated_at' => $now,
        ], $accounts));
    }

    public function down(): void
    {
        Schema::dropIfExists('journal_lines');
        Schema::dropIfExists('journal_entries');
        Schema::dropIfExists('fiscal_periods');
        Schema::dropIfExists('ledger_accounts');
    }
};
