<?php

declare(strict_types=1);

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

Route::get('/up', function () {
    try {
        DB::select('SELECT 1');

        return response()->json([
            'status' => 'up',
            'database' => 'ok',
            'timestamp' => now()->toIso8601String(),
        ]);
    } catch (Throwable) {
        return response()->json([
            'status' => 'degraded',
            'database' => 'unavailable',
            'timestamp' => now()->toIso8601String(),
        ], 503);
    }
});
