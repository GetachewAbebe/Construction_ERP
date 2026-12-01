<?php

declare(strict_types=1);

namespace App\Services;

use Symfony\Component\HttpFoundation\StreamedResponse;

class CsvExport
{
    /**
     * @param  list<string>  $columns
     * @param  iterable<array<int, scalar|null>>  $rows
     */
    public static function download(string $filename, array $columns, iterable $rows): StreamedResponse
    {
        return response()->streamDownload(function () use ($columns, $rows): void {
            /** @var resource $handle */
            $handle = fopen('php://output', 'w');
            fwrite($handle, "\xEF\xBB\xBF"); // UTF-8 mark, so Excel shows Amharic text correctly
            fputcsv($handle, $columns, escape: '');
            foreach ($rows as $row) {
                fputcsv($handle, array_map(self::cell(...), $row), escape: '');
            }
            fclose($handle);
        }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8', 'Cache-Control' => 'no-store']);
    }

    /** Text starting like a formula would be run by a spreadsheet when the file is opened. */
    private static function cell(string|int|float|bool|null $value): string|int|float
    {
        if (is_string($value) && preg_match('/^[=+\-@\t\r]/', $value) === 1 && ! is_numeric($value)) {
            return "'".$value;
        }

        return is_bool($value) ? (int) $value : ($value ?? '');
    }
}
