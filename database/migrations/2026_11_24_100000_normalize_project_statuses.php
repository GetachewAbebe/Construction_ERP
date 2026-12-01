<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Project status was stored in several spellings ('active', 'In Progress', 'operational', ...).
 * Normalise to the App\Enums\ProjectStatus values.
 */
return new class extends Migration
{
    private const MAP = [
        'planned' => 'planned',
        'active' => 'in_progress',
        'operational' => 'in_progress',
        'inprogress' => 'in_progress',
        'ongoing' => 'in_progress',
        'onhold' => 'on_hold',
        'suspended' => 'on_hold',
        'completed' => 'completed',
        'complete' => 'completed',
        'closed' => 'completed',
        'cancelled' => 'cancelled',
        'canceled' => 'cancelled',
    ];

    public function up(): void
    {
        foreach (DB::table('projects')->select('id', 'status')->get() as $project) {
            $key = strtolower((string) preg_replace('/[^a-z]/i', '', (string) $project->status));
            DB::table('projects')->where('id', $project->id)->update(['status' => self::MAP[$key] ?? 'in_progress']);
        }

        DB::statement("ALTER TABLE projects ALTER COLUMN status SET DEFAULT 'in_progress'");
    }

    public function down(): void
    {
        DB::statement("ALTER TABLE projects ALTER COLUMN status SET DEFAULT 'active'");
    }
};
