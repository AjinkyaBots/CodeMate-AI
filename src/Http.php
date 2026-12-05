<?php
declare(strict_types=1);

namespace CodeMate;

/** Minimal cURL JSON client. */
final class Http
{
    /** @return array{0:int,1:?array,2:string} [status, decoded JSON, raw body] */
    public static function postJson(string $url, array $headers, array $body, int $timeout): array
    {
        $payload = json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
        if ($payload === false) {
            throw new ApiException('Could not encode request payload: ' . json_last_error_msg(), 'encode_error', 400);
        }

        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_POST           => true,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT        => $timeout,
            CURLOPT_CONNECTTIMEOUT => 15,
            CURLOPT_HTTPHEADER     => array_merge(['Content-Type: application/json'], $headers),
            CURLOPT_POSTFIELDS     => $payload,
        ]);
        $raw = curl_exec($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $err = curl_error($ch);
        curl_close($ch);

        if ($raw === false) {
            throw new ApiException('Could not reach the AI service: ' . ($err ?: 'network error'), 'network', 502);
        }
        $decoded = json_decode($raw, true);
        return [$status, is_array($decoded) ? $decoded : null, (string) $raw];
    }
}
