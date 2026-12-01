<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Services\PrivateFiles;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Storage;

class MakeFilesPrivate extends Command
{
    protected $signature = 'files:make-private {--dry-run : List the files without moving them}';

    protected $description = 'Move receipts, site photos and project documents from the public to the private disk';

    private const DIRECTORIES = ['expenses', 'reports', 'projects'];

    public function handle(): int
    {
        $public = Storage::disk(PrivateFiles::LEGACY_DISK);
        $private = Storage::disk(PrivateFiles::DISK);
        $moved = $failed = 0;

        foreach (self::DIRECTORIES as $directory) {
            foreach ($public->allFiles($directory) as $path) {
                if ($this->option('dry-run')) {
                    $this->line($path);
                    $moved++;

                    continue;
                }

                // Never overwrite, and delete the public copy only once the private one is complete.
                $stream = $private->exists($path) ? null : $public->readStream($path);
                $copied = $stream !== null && $private->writeStream($path, $stream);
                if (is_resource($stream)) {
                    fclose($stream);
                }
                if (! $copied || $private->size($path) !== $public->size($path) || ! $public->delete($path)) {
                    $this->error("Not moved: {$path}");
                    $failed++;

                    continue;
                }
                $moved++;
            }
        }

        $this->info($this->option('dry-run') ? "{$moved} file(s) would be moved." : "{$moved} file(s) moved.");

        return $failed === 0 ? self::SUCCESS : self::FAILURE;
    }
}
