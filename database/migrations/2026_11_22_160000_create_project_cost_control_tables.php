<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Project cost control: cost codes (budget lines), a lockable budget baseline,
 * change orders (variations) and cost-code tagging of transactions.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('projects', function (Blueprint $table) {
            $table->decimal('contract_value', 15, 2)->default(0)->after('budget'); // original contract sum with the client
            $table->timestamp('budget_locked_at')->nullable()->after('contract_value');
            $table->foreignId('budget_locked_by')->nullable()->after('budget_locked_at')->constrained('users')->nullOnDelete();
        });

        Schema::create('project_cost_codes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('project_id')->constrained('projects')->cascadeOnDelete();
            $table->string('code', 30);
            $table->string('name');
            $table->string('category', 30)->default('materials'); // materials, labor, subcontract, equipment, overhead, other
            $table->decimal('original_budget', 15, 2)->default(0);
            $table->decimal('approved_changes', 15, 2)->default(0); // sum of approved change-order budget lines
            $table->timestamps();

            $table->unique(['project_id', 'code']);
        });

        Schema::create('change_orders', function (Blueprint $table) {
            $table->id();
            $table->string('change_order_no', 30)->unique();  // CO-2026-0001
            $table->foreignId('project_id')->constrained('projects')->restrictOnDelete();
            $table->string('title');
            $table->text('description')->nullable();
            $table->string('reason', 40)->default('client_instruction'); // client_instruction, design_change, site_condition, internal
            $table->decimal('contract_change', 15, 2)->default(0);       // change in contract value (revenue), may be negative
            $table->string('status', 30)->default('pending_approval');   // pending_approval, approved, rejected
            $table->foreignId('submitted_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('approved_at')->nullable();
            $table->text('rejection_reason')->nullable();
            $table->timestamps();

            $table->index(['project_id', 'status']);
        });

        Schema::create('change_order_lines', function (Blueprint $table) {
            $table->id();
            $table->foreignId('change_order_id')->constrained('change_orders')->cascadeOnDelete();
            $table->foreignId('project_cost_code_id')->constrained('project_cost_codes')->restrictOnDelete();
            $table->decimal('budget_change', 15, 2); // + increase / - decrease of the cost code budget
            $table->timestamps();
        });

        foreach (['expenses', 'purchase_orders', 'material_issues', 'subcontractors', 'journal_lines'] as $tableName) {
            Schema::table($tableName, function (Blueprint $table) use ($tableName) {
                $fk = $table->foreignId('project_cost_code_id')->nullable()->constrained('project_cost_codes');
                // Posted ledger lines are immutable: a cost code in use by the ledger cannot be deleted.
                $tableName === 'journal_lines' ? $fk->restrictOnDelete() : $fk->nullOnDelete();
                $table->index('project_cost_code_id');
            });
        }
    }

    public function down(): void
    {
        foreach (['expenses', 'purchase_orders', 'material_issues', 'subcontractors', 'journal_lines'] as $tableName) {
            Schema::table($tableName, function (Blueprint $table) {
                $table->dropConstrainedForeignId('project_cost_code_id');
            });
        }
        Schema::dropIfExists('change_order_lines');
        Schema::dropIfExists('change_orders');
        Schema::dropIfExists('project_cost_codes');
        Schema::table('projects', function (Blueprint $table) {
            $table->dropConstrainedForeignId('budget_locked_by');
            $table->dropColumn(['contract_value', 'budget_locked_at']);
        });
    }
};
