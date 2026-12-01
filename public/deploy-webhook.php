<?php

declare(strict_types=1);

/**
 * Legacy webhook fallback shim.
 * Forwards securely or fails closed if secrets are missing.
 */
$appPath = is_dir('/home/natanewn/repositories/Construction_ERP')
    ? '/home/natanewn/repositories/Construction_ERP'
    : dirname(__DIR__);

$envPath = $appPath.'/.env';
$secret = '';

if (file_exists($envPath)) {
    foreach (file($envPath, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
        if (strncmp($line, 'DEPLOY_WEBHOOK_SECRET=', 22) === 0) {
            $secret = trim(substr($line, 22), "\"' ");
            break;
        }
    }
}

// Fail closed if no secret is configured
if (empty($secret)) {
    http_response_code(500);
    exit('Deployment webhook secret is not configured.');
}

$body = file_get_contents('php://input');
$signatureHeader = $_SERVER['HTTP_X_HUB_SIGNATURE_256'] ?? '';

if (empty($signatureHeader)) {
    http_response_code(401);
    exit('Missing signature header.');
}

$expectedSignature = 'sha256='.hash_hmac('sha256', $body, $secret);

if (! hash_equals($expectedSignature, $signatureHeader)) {
    http_response_code(401);
    exit('Unauthorized signature.');
}

$payload = json_decode($body, true);

if (($payload['ref'] ?? '') !== 'refs/heads/main') {
    http_response_code(200);
    exit('Not main branch, skipping.');
}

http_response_code(200);
echo 'Deployment triggered.';

if (ob_get_level()) {
    ob_end_flush();
}
flush();

if (function_exists('fastcgi_finish_request')) {
    fastcgi_finish_request();
}

$deployScript = $appPath.'/deploy.sh';
$logFile = $appPath.'/storage/logs/deploy.log';

exec('cd '.escapeshellarg($appPath).' && nohup /bin/bash '.escapeshellarg($deployScript).' >> '.escapeshellarg($logFile).' 2>&1 &');
