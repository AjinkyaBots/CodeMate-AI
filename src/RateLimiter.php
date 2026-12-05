<?php
declare(strict_types=1);

namespace CodeMate;

/** Sliding-window limiter per visitor (hashed IP) stored in data/ratelimit.json. */
final class RateLimiter
{
    public static function hit(int $maxPerMinute): void
    {
        $id = substr(hash('sha256', $_SERVER['REMOTE_ADDR'] ?? 'unknown'), 0, 16);
        $now = time();
        $blocked = false;

        JsonStore::update(DATA_DIR . '/ratelimit.json', function (array $db) use ($id, $now, $maxPerMinute, &$blocked) {
            foreach ($db as $key => $stamps) {
                $db[$key] = array_values(array_filter($stamps, fn($t) => $t > $now - 60));
                if (!$db[$key]) {
                    unset($db[$key]);
                }
            }
            $stamps = $db[$id] ?? [];
            if (count($stamps) >= $maxPerMinute) {
                $blocked = true;
            } else {
                $stamps[] = $now;
            }
            $db[$id] = $stamps;
            return $db;
        });

        if ($blocked) {
            throw new ApiException('You are going a bit fast. Please wait a minute and try again.', 'rate_limited', 429);
        }
    }
}
