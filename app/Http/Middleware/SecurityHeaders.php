<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SecurityHeaders
{
    /**
     * Add enterprise security and compliance headers to all incoming responses.
     */
    public function handle(Request $request, Closure $next): Response
    {
        /** @var Response $response */
        $response = $next($request);

        // Prevent clickjacking
        $response->headers->set('X-Frame-Options', 'SAMEORIGIN');

        // Prevent MIME type sniffing
        $response->headers->set('X-Content-Type-Options', 'nosniff');

        // Control referrer information leakage
        $response->headers->set('Referrer-Policy', 'strict-origin-when-cross-origin');

        // Restrict sensitive browser features/APIs
        $response->headers->set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)');

        // Cross-Origin Embedder and Opener Policy
        $response->headers->set('Cross-Origin-Opener-Policy', 'same-origin');

        // Enforce HSTS on production / HTTPS connections
        if ($request->isSecure() || app()->environment('production')) {
            $response->headers->set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
        }

        // Allow Vite development server origins when in local development
        $viteOrigins = app()->environment('local', 'testing')
            ? ' http://127.0.0.1:5173 http://localhost:5173 ws://127.0.0.1:5173 ws://localhost:5173'
            : '';

        // Content Security Policy
        $csp = [
            "default-src 'self'{$viteOrigins}",
            "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://fonts.googleapis.com{$viteOrigins}",
            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com{$viteOrigins}",
            "font-src 'self' https://fonts.gstatic.com data:{$viteOrigins}",
            "img-src 'self' data: blob: https:{$viteOrigins}",
            "connect-src 'self' ws: wss: http: https:{$viteOrigins}",
            "frame-ancestors 'self'",
            "base-uri 'self'",
            "form-action 'self'",
        ];

        $response->headers->set('Content-Security-Policy', implode('; ', $csp));

        return $response;
    }
}
