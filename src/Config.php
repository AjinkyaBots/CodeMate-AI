<?php
declare(strict_types=1);

namespace CodeMate;

/** Reads data/config.json (the single source of truth for site settings). */
final class Config
{
    private static ?array $cache = null;

    public static function all(): array
    {
        if (self::$cache === null) {
            $raw = @file_get_contents(DATA_DIR . '/config.json');
            $data = $raw === false ? null : json_decode($raw, true);
            if (!is_array($data)) {
                throw new \RuntimeException('data/config.json is missing or contains invalid JSON.');
            }
            self::$cache = $data;
        }
        return self::$cache;
    }

    public static function get(string $path, mixed $default = null): mixed
    {
        $node = self::all();
        foreach (explode('.', $path) as $part) {
            if (!is_array($node) || !array_key_exists($part, $node)) {
                return $default;
            }
            $node = $node[$part];
        }
        return $node;
    }

    /** Config that is safe to send to the browser (prompts stay on the server). */
    public static function forBrowser(): array
    {
        $cfg = self::all();
        foreach ($cfg['tools'] as $id => $tool) {
            unset($cfg['tools'][$id]['instruction']);
        }
        foreach ($cfg['levels'] as $id => $level) {
            unset($cfg['levels'][$id]['style']);
        }
        return $cfg;
    }
}
