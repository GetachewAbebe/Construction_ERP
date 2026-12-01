<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Gap-safe, race-free document numbering (PO-2026-0001, GRN-2026-0001, ...).
 * One row per series; incremented atomically by App\Services\DocumentNumbers.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('document_sequences', function (Blueprint $table) {
            $table->string('series', 150)->primary(); // "<table>:<prefix>", e.g. purchase_orders:PO-2026-
            $table->unsignedBigInteger('last_value');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('document_sequences');
    }
};
