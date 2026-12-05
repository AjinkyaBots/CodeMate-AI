<?php
declare(strict_types=1);

namespace CodeMate;

/** Tiny, lock-safe JSON file storage (used for stats and rate limiting only). */
final class JsonStore
{
    public static function read(string $file, array $default = []): array
    {
        $raw = @file_get_contents($file);
        $data = $raw === false ? null : json_decode($raw, true);
        return is_array($data) ? $data : $default;
    }

    /** Read-modify-write under an exclusive lock. $fn receives the data and returns the new data. */
    public static function update(string $file, callable $fn, array $default = []): array
    {
        $fp = @fopen($file, 'c+');
        if ($fp === false) {
            return $default; // storage not writable: fail soft, never break the app
        }
        flock($fp, LOCK_EX);
        $raw = stream_get_contents($fp);
        $data = json_decode($raw ?: '', true);
        if (!is_array($data)) {
            $data = $default;
        }
        $data = $fn($data);
        ftruncate($fp, 0);
        rewind($fp);
        fwrite($fp, json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
        fflush($fp);
        flock($fp, LOCK_UN);
        fclose($fp);
        return $data;
    }
}
