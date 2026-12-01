<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Services\PrivateFiles;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ProfilePictureController extends Controller
{
    /** Employee pictures only: the file name alone decides, whatever path is asked for. */
    public function show(string $filename, PrivateFiles $files): StreamedResponse
    {
        $path = 'employees/'.basename(str_replace('\\', '/', $filename));
        $disk = $files->diskFor($path);
        abort_unless($disk !== null && str_starts_with((string) $disk->mimeType($path), 'image/'), 404);

        return $disk->response($path);
    }
}
