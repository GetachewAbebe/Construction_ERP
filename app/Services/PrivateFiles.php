<?php

declare(strict_types=1);

namespace App\Services;

use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use RuntimeException;

/**
 * Business files (receipts, site photos, drawings, contracts). They live on the private
 * disk and are only served through routes that check the user's role.
 *
 * Files uploaded before they were private are still on the public disk until
 * `files:make-private` moves them, so reads fall back to it.
 */
class PrivateFiles
{
    public const DISK = 'local';

    public const LEGACY_DISK = 'public';

    public function store(UploadedFile $file, string $directory): string
    {
        $path = $file->store($directory, self::DISK);

        return $path !== false ? $path : throw new RuntimeException("The uploaded file could not be stored in {$directory}.");
    }

    /** The disk that holds the file, or null when it is missing. */
    public function diskFor(?string $path): ?FilesystemAdapter
    {
        if ($path === null || $path === '') {
            return null;
        }

        foreach ([self::DISK, self::LEGACY_DISK] as $name) {
            $disk = Storage::disk($name);
            if ($disk->exists($path)) {
                return $disk;
            }
        }

        return null;
    }

    public function delete(?string $path): void
    {
        if ($path !== null) {
            $this->diskFor($path)?->delete($path);
        }
    }
}
