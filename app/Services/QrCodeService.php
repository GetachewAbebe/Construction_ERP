<?php

declare(strict_types=1);

namespace App\Services;

use BaconQrCode\Common\ErrorCorrectionLevel;
use BaconQrCode\Encoder\Encoder;
use Illuminate\Support\Facades\URL;

class QrCodeService
{
    /** Blank modules around the code; scanners need four. */
    private const QUIET_ZONE = 4;

    /**
     * Inline SVG for a text or URL.
     *
     * Medium error correction: a printed code still scans with about 15% of it damaged.
     */
    public function svg(string $text, int $size = 180, string $fgColor = '#0f172a', string $bgColor = '#ffffff'): string
    {
        $matrix = Encoder::encode($text, ErrorCorrectionLevel::M(), 'UTF-8')->getMatrix();
        $modules = $matrix->getWidth();
        $total = $modules + 2 * self::QUIET_ZONE;

        $path = '';
        for ($y = 0; $y < $modules; $y++) {
            for ($x = 0; $x < $modules; $x++) {
                if ($matrix->get($x, $y) === 1) {
                    $path .= sprintf('M%d %dh1v1h-1z', $x + self::QUIET_ZONE, $y + self::QUIET_ZONE);
                }
            }
        }

        return sprintf(
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %1$d %1$d" width="%2$d" height="%2$d" shape-rendering="crispEdges"><rect width="%1$d" height="%1$d" fill="%3$s"/><path d="%4$s" fill="%5$s"/></svg>',
            $total, $size, $bgColor, $path, $fgColor
        );
    }

    /**
     * Link to the public check of a document. It is signed, so only someone holding the
     * printed document has it; document numbers cannot be tried one after the other.
     * Signed with APP_KEY: a new key invalidates the codes already printed.
     */
    public static function verificationUrl(string $route, int|string $document): string
    {
        return url(URL::signedRoute($route, [$document], absolute: false));
    }
}
