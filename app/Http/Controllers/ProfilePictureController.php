<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ProfilePictureController extends Controller
{
    /** Employee pictures only: the file name alone decides, whatever path is asked for. */
    public function show(string $filename): StreamedResponse
    {
        $path = 'employees/'.basename(str_replace('\\', '/', $filename));
        $disk = Storage::disk('public');
        abort_unless($disk->exists($path) && str_starts_with((string) $disk->mimeType($path), 'image/'), 404);

        return $disk->response($path);
    }
}
