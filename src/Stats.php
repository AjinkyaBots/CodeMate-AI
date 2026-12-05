<?php
declare(strict_types=1);

namespace CodeMate;

/** Anonymous usage counters. Never stores code, prompts or API keys. */
final class Stats
{
    private const FILE = DATA_DIR . '/stats.json';

    public static function record(string $tool, string $provider): void
    {
        JsonStore::update(self::FILE, function (array $s) use ($tool, $provider) {
            $s['total'] = ($s['total'] ?? 0) + 1;
            $s['tools'][$tool] = ($s['tools'][$tool] ?? 0) + 1;
            $s['providers'][$provider] = ($s['providers'][$provider] ?? 0) + 1;
            return $s;
        });
    }

    public static function total(): int
    {
        return (int) (JsonStore::read(self::FILE)['total'] ?? 0);
    }
}
