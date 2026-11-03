<?php

declare(strict_types=1);

namespace App\Http\Controllers\Webhook;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class DeploymentWebhookController extends Controller
{
    /**
     * Handle incoming deployment webhooks with cryptographic HMAC SHA-256 verification.
     */
    public function __invoke(Request $request): JsonResponse
    {
        $secret = config('services.deploy.secret', env('DEPLOY_WEBHOOK_SECRET'));

        if (empty($secret)) {
            Log::error('Deployment webhook called but DEPLOY_WEBHOOK_SECRET is not configured.');

            return response()->json([
                'message' => 'Deployment webhook is not configured on this server.',
            ], 500);
        }

        $signatureHeader = $request->header('X-Hub-Signature-256');

        if (! is_string($signatureHeader) || empty($signatureHeader)) {
            return response()->json(['message' => 'Missing signature header.'], 401);
        }

        $body = $request->getContent();
        $expectedSignature = 'sha256='.hash_hmac('sha256', $body, (string) $secret);

        if (! hash_equals($expectedSignature, $signatureHeader)) {
            Log::warning('Deployment webhook signature verification failed from IP: '.$request->ip());

            return response()->json(['message' => 'Invalid signature.'], 401);
        }

        $payload = json_decode($body, true);
        $ref = $payload['ref'] ?? '';

        if ($ref !== 'refs/heads/main') {
            return response()->json([
                'message' => 'Not main branch. Deployment skipped.',
                'ref' => $ref,
            ]);
        }

        $deployScript = base_path('deploy.sh');

        if (! file_exists($deployScript)) {
            Log::error('deploy.sh not found at: '.$deployScript);

            return response()->json(['message' => 'Deploy script not found.'], 500);
        }

        // Execute deploy script detached from web process
        $command = 'nohup /bin/bash '.escapeshellarg($deployScript).' >> '.escapeshellarg(storage_path('logs/deploy.log')).' 2>&1 &';
        exec($command);

        Log::info('Production deployment triggered successfully via authenticated webhook.');

        return response()->json([
            'message' => 'Deployment triggered successfully.',
            'timestamp' => now()->toIso8601String(),
        ]);
    }
}

