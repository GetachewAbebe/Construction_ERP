<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Exception;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\Process\Process;

class MaintenanceController extends Controller
{
    public function index(): InertiaResponse
    {
        // Get system information
        $systemInfo = [
            'php_version' => PHP_VERSION,
            'laravel_version' => app()->version(),
            'environment' => config('app.env'),
            'debug_mode' => config('app.debug') ? 'Enabled' : 'Disabled',
            'timezone' => config('app.timezone'),
            'database_connection' => config('database.default'),
        ];

        // Check if there are pending migrations
        $pendingMigrations = $this->getPendingMigrations();

        // Get cache statistics
        $cacheInfo = [
            'driver' => config('cache.default'),
            'prefix' => config('cache.prefix'),
        ];

        // Get storage information
        $storageInfo = [
            'logs_size' => $this->getDirectorySize(storage_path('logs')),
            'cache_size' => $this->getDirectorySize(storage_path('framework/cache')),
            'sessions_size' => $this->getDirectorySize(storage_path('framework/sessions')),
        ];

        // Get recent log files
        $logFiles = $this->getRecentLogFiles();

        // Get database backups
        $backups = $this->listBackupsData();

        return Inertia::render('Admin/Maintenance/Index', compact('systemInfo', 'cacheInfo', 'storageInfo', 'logFiles', 'pendingMigrations', 'backups'));
    }

    public function runMigrations(): RedirectResponse
    {
        try {
            // Use --force for production environment compatibility
            Artisan::call('migrate', ['--force' => true]);
            $output = Artisan::output();

            return redirect()->route('admin.maintenance.index')
                ->with('success', 'Database schema synchronization complete. '.$output);
        } catch (Exception $e) {
            return redirect()->route('admin.maintenance.index')
                ->with('error', 'Migration operation failed: '.$e->getMessage());
        }
    }

    private function getPendingMigrations(): int
    {
        try {
            Artisan::call('migrate:status');
            $status = Artisan::output();

            // Count lines that say 'No' in the 'Ran?' column
            return substr_count($status, '| No');
        } catch (Exception $e) {
            return 0;
        }
    }

    public function clearCache(): RedirectResponse
    {
        try {
            Artisan::call('cache:clear');
            Artisan::call('config:clear');
            Artisan::call('route:clear');
            Artisan::call('view:clear');

            return redirect()->route('admin.maintenance.index')
                ->with('success', 'System cache matrix successfully purged. All cached configurations, routes, and views have been expunged from memory.');
        } catch (Exception $e) {
            return redirect()->route('admin.maintenance.index')
                ->with('error', 'Cache purge operation failed: '.$e->getMessage());
        }
    }

    public function optimizeSystem(): RedirectResponse
    {
        try {
            Artisan::call('optimize');
            Artisan::call('config:cache');
            Artisan::call('route:cache');
            Artisan::call('view:cache');

            return redirect()->route('admin.maintenance.index')
                ->with('success', 'System optimization protocols executed successfully. Application performance has been enhanced through strategic caching.');
        } catch (Exception $e) {
            return redirect()->route('admin.maintenance.index')
                ->with('error', 'Optimization operation failed: '.$e->getMessage());
        }
    }

    public function clearLogs(): RedirectResponse
    {
        try {
            $logPath = storage_path('logs');
            $files = File::files($logPath);

            foreach ($files as $file) {
                if ($file->getExtension() === 'log') {
                    File::delete($file->getPathname());
                }
            }

            return redirect()->route('admin.maintenance.index')
                ->with('success', 'System log archives successfully expunged. All historical log files have been removed from storage.');
        } catch (Exception $e) {
            return redirect()->route('admin.maintenance.index')
                ->with('error', 'Log purge operation failed: '.$e->getMessage());
        }
    }

    public function createBackup(): RedirectResponse
    {
        try {
            $timestamp = now()->format('Y-m-d_His');
            $backupFileName = "backup_{$timestamp}.sql";
            $backupPath = storage_path("app/backups/{$backupFileName}");

            // Ensure backup directory exists
            if (! File::exists(storage_path('app/backups'))) {
                File::makeDirectory(storage_path('app/backups'), 0755, true);
            }

            // Get database configuration
            $database = config('database.default');
            $connection = config("database.connections.{$database}");

            if ($database === 'pgsql') {
                $process = new Process(
                    [
                        'pg_dump',
                        '-h', (string) ($connection['host'] ?? '127.0.0.1'),
                        '-p', (string) ($connection['port'] ?? '5432'),
                        '-U', (string) ($connection['username'] ?? ''),
                        '-d', (string) ($connection['database'] ?? ''),
                        '-f', $backupPath,
                    ],
                    null,
                    ['PGPASSWORD' => (string) ($connection['password'] ?? '')],
                    null,
                    120
                );
                $process->run();
            } elseif ($database === 'mysql') {
                $process = new Process(
                    [
                        'mysqldump',
                        '-h', (string) ($connection['host'] ?? '127.0.0.1'),
                        '-P', (string) ($connection['port'] ?? '3306'),
                        '-u', (string) ($connection['username'] ?? ''),
                        '--result-file='.$backupPath,
                        (string) ($connection['database'] ?? ''),
                    ],
                    null,
                    ['MYSQL_PWD' => (string) ($connection['password'] ?? '')],
                    null,
                    120
                );
                $process->run();
            } else {
                return redirect()->route('admin.maintenance.index')
                    ->with('error', 'Database backup not supported for this connection type.');
            }

            if ($process->isSuccessful() && File::exists($backupPath)) {
                return redirect()->route('admin.maintenance.index')
                    ->with('success', "Database backup successfully created: {$backupFileName}. Archive stored in secure backup repository.");
            } else {
                return redirect()->route('admin.maintenance.index')
                    ->with('error', 'Database backup operation failed. Ensure database credentials and utilities are properly configured.');
            }
        } catch (Exception $e) {
            return redirect()->route('admin.maintenance.index')
                ->with('error', 'Backup creation failed: '.$e->getMessage());
        }
    }

    public function downloadBackup(string $filename): BinaryFileResponse|RedirectResponse
    {
        $filename = basename($filename);
        $backupPath = storage_path("app/backups/{$filename}");

        if (! preg_match('/^backup_\d{4}-\d{2}-\d{2}_\d{6}\.sql$/', $filename) || ! File::exists($backupPath)) {
            return redirect()->route('admin.maintenance.index')
                ->with('error', 'Backup file not found in repository.');
        }

        return response()->download($backupPath);
    }

    public function listBackups(): JsonResponse
    {
        return response()->json($this->listBackupsData());
    }

    /**
     * @return list<array{name: string, size: string, date: string}>
     */
    private function listBackupsData(): array
    {
        $backupPath = storage_path('app/backups');

        if (! File::exists($backupPath)) {
            return [];
        }

        $files = File::files($backupPath);
        $backups = [];

        foreach ($files as $file) {
            $backups[] = [
                'name' => $file->getFilename(),
                'size' => $this->formatBytes($file->getSize()),
                'date' => date('Y-m-d H:i:s', $file->getMTime()),
            ];
        }

        return $backups;
    }

    private function getDirectorySize(string $path): string
    {
        if (! File::exists($path)) {
            return '0 B';
        }

        $size = 0;
        foreach (File::allFiles($path) as $file) {
            $size += $file->getSize();
        }

        return $this->formatBytes($size);
    }

    private function formatBytes(float|int $bytes, int $precision = 2): string
    {
        $units = ['B', 'KB', 'MB', 'GB', 'TB'];

        for ($i = 0; $bytes > 1024 && $i < count($units) - 1; $i++) {
            $bytes /= 1024;
        }

        return round($bytes, $precision).' '.$units[$i];
    }

    /**
     * @return list<array{name: string, size: string, modified: string}>
     */
    private function getRecentLogFiles(int $limit = 5): array
    {
        $logPath = storage_path('logs');

        if (! File::exists($logPath)) {
            return [];
        }

        $files = File::files($logPath);
        $logs = [];

        foreach ($files as $file) {
            if ($file->getExtension() === 'log') {
                $logs[] = [
                    'name' => $file->getFilename(),
                    'size' => $this->formatBytes($file->getSize()),
                    'modified' => date('Y-m-d H:i:s', $file->getMTime()),
                ];
            }
        }

        // Sort by modification time (newest first)
        usort($logs, function ($a, $b) {
            return strtotime($b['modified']) - strtotime($a['modified']);
        });

        return array_slice($logs, 0, $limit);
    }
}
