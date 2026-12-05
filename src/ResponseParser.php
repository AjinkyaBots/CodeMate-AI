<?php
declare(strict_types=1);

namespace CodeMate;

/** Turns the model's raw text into a clean, predictable structure the UI can rely on. */
final class ResponseParser
{
    private const SEVERITIES = ['critical', 'high', 'medium', 'low', 'info'];
    private const CATEGORIES = ['syntax', 'bug', 'security', 'performance', 'style', 'best-practice'];

    public static function parse(string $kind, string $raw, int $lineCount): array
    {
        $data = self::decode($raw);
        if ($data === null) {
            // Model ignored JSON rules: degrade gracefully instead of failing.
            if ($kind === 'answer') {
                return ['answer' => trim($raw)];
            }
            throw new ApiException('The AI answered in an unexpected format. Please run the tool again.', 'bad_format', 502);
        }
        return match ($kind) {
            'report' => self::report($data, $lineCount),
            'code' => self::code($data),
            default => ['answer' => trim((string) ($data['answer'] ?? $raw))],
        };
    }

    private static function decode(string $raw): ?array
    {
        $raw = trim($raw);
        $raw = preg_replace('/^```(?:json)?\s*|\s*```$/i', '', $raw) ?? $raw;
        $data = json_decode($raw, true);
        if (is_array($data)) {
            return $data;
        }
        $start = strpos($raw, '{');
        $end = strrpos($raw, '}');
        if ($start !== false && $end !== false && $end > $start) {
            $data = json_decode(substr($raw, $start, $end - $start + 1), true);
            if (is_array($data)) {
                return $data;
            }
        }
        return null;
    }

    private static function report(array $d, int $lineCount): array
    {
        $scores = [];
        foreach (['overall', 'correctness', 'security', 'performance', 'readability', 'maintainability'] as $key) {
            $v = $d['scores'][$key] ?? null;
            $scores[$key] = is_numeric($v) ? max(0, min(100, (int) round((float) $v))) : null;
        }
        if ($scores['overall'] === null) {
            $known = array_filter($scores, fn($v) => $v !== null);
            $scores['overall'] = $known ? (int) round(array_sum($known) / count($known)) : 0;
        }

        $issues = [];
        $rank = array_flip(self::SEVERITIES);
        foreach (array_slice(is_array($d['issues'] ?? null) ? $d['issues'] : [], 0, 40) as $i) {
            if (!is_array($i) || empty($i['title'])) {
                continue;
            }
            $sev = in_array($i['severity'] ?? '', self::SEVERITIES, true) ? $i['severity'] : 'medium';
            $cat = in_array($i['category'] ?? '', self::CATEGORIES, true) ? $i['category'] : 'best-practice';
            $line = max(1, min($lineCount, (int) ($i['line'] ?? 1)));
            $end = max($line, min($lineCount, (int) ($i['end_line'] ?? $line)));
            $issues[] = [
                'id' => 'i' . (count($issues) + 1),
                'severity' => $sev,
                'category' => $cat,
                'line' => $line,
                'end_line' => $end,
                'title' => mb_substr(trim((string) $i['title']), 0, 120),
                'explanation' => trim((string) ($i['explanation'] ?? '')),
                'suggestion' => trim((string) ($i['suggestion'] ?? '')),
                'fixed_snippet' => (string) ($i['fixed_snippet'] ?? ''),
            ];
        }
        usort($issues, fn($a, $b) => [$rank[$a['severity']], $a['line']] <=> [$rank[$b['severity']], $b['line']]);

        return [
            'summary' => trim((string) ($d['summary'] ?? '')),
            'scores' => $scores,
            'issues' => $issues,
            'positives' => array_values(array_filter(array_map('strval', array_slice(is_array($d['positives'] ?? null) ? $d['positives'] : [], 0, 8)))),
        ];
    }

    private static function code(array $d): array
    {
        $code = (string) ($d['code'] ?? '');
        if (trim($code) === '') {
            throw new ApiException('The AI did not return any code. Please try again.', 'empty_code', 502);
        }
        $code = preg_replace('/^```[a-z0-9+#-]*\R|\R```\s*$/i', '', $code) ?? $code;
        $changes = [];
        foreach (array_slice(is_array($d['changes'] ?? null) ? $d['changes'] : [], 0, 30) as $c) {
            if (is_array($c) && !empty($c['title'])) {
                $changes[] = ['title' => trim((string) $c['title']), 'detail' => trim((string) ($c['detail'] ?? ''))];
            }
        }
        return [
            'summary' => trim((string) ($d['summary'] ?? '')),
            'changes' => $changes,
            'code' => $code,
            'filename' => preg_replace('/[^A-Za-z0-9._-]/', '_', (string) ($d['filename'] ?? '')),
        ];
    }
}
