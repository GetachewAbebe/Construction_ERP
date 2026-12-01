<?php

declare(strict_types=1);

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Webhook\DeploymentWebhookController;
use App\Http\Middleware\EnsureAccountIsActive;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
|
| Here is where you can register API routes for your application.
| These routes are loaded by the RouteServiceProvider and assigned to the "api" middleware group.
|
*/

// Authentication with rate limiting (max 5 attempts/minute)
Route::post('/login', [AuthController::class, 'login'])
    ->middleware('throttle:5,1');

// Cryptographically signed deployment webhook with rate limiting
Route::post('/webhooks/deploy', DeploymentWebhookController::class)
    ->middleware('throttle:10,1');

// Protected API routes requiring valid Sanctum token
Route::middleware(['auth:sanctum', EnsureAccountIsActive::class])->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);
});
