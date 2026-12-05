<?php
declare(strict_types=1);

/**
 * POST /api/ai.php
 * Relays one request to Gemini / OpenAI / Claude using the key the visitor sends.
 * The key is used for this single request only: never stored, never logged.
 */
require __DIR__ . '/../includes/bootstrap.php';

use CodeMate\{ApiException, Config, ProviderFactory, PromptBuilder, RateLimiter, ResponseParser, Response, Stats};

@set_time_limit((int) Config::get('limits.request_timeout_seconds', 120) + 15);

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    Response::error('Use POST.', 'method', 405);
}

// Same-origin only (the browser sends Origin on POST requests)
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '') {
    $originHost = (string) parse_url($origin, PHP_URL_HOST);
    $thisHost = explode(':', $_SERVER['HTTP_HOST'] ?? '')[0];
    if (strcasecmp($originHost, $thisHost) !== 0) {
        Response::error('Cross-origin requests are not allowed.', 'origin', 403);
    }
}

try {
    $req = json_decode(file_get_contents('php://input') ?: '', true);
    if (!is_array($req)) {
        throw new ApiException('Invalid request body.', 'bad_request');
    }

    $providers = Config::get('providers', []);
    $providerId = is_string($req['provider'] ?? null) ? $req['provider'] : '';
    if (!isset($providers[$providerId])) {
        throw new ApiException('Choose an AI provider first.', 'bad_provider');
    }
    $apiKey = trim((string) ($req['apiKey'] ?? ''));
    if ($apiKey === '' || strlen($apiKey) > 300) {
        throw new ApiException('Add your API key in Settings first.', 'no_key', 401);
    }
    $model = trim((string) ($req['model'] ?? '')) ?: $providers[$providerId]['default_model'];
    if (!preg_match('/^[A-Za-z0-9._:\-]{2,100}$/', $model)) {
        throw new ApiException('That model ID has characters that are not allowed.', 'bad_model');
    }

    RateLimiter::hit((int) Config::get('limits.rate_limit_per_minute', 20));

    // Connection test
    if (($req['action'] ?? '') === 'ping') {
        $t0 = microtime(true);
        ProviderFactory::make($providerId, $apiKey, $model)->complete('Reply with the JSON object {"pong":true} and nothing else.', 'ping');
        Response::json(['ok' => true, 'meta' => ['provider' => $providerId, 'model' => $model, 'ms' => (int) ((microtime(true) - $t0) * 1000)]]);
    }

    $tools = Config::get('tools', []);
    $toolId = (string) ($req['tool'] ?? '');
    if (!isset($tools[$toolId])) {
        throw new ApiException('Unknown tool.', 'bad_tool');
    }
    $tool = $tools[$toolId];

    $code = (string) ($req['code'] ?? '');
    if (trim($code) === '') {
        throw new ApiException('There is no code to work on yet.', 'no_code');
    }
    $maxCode = (int) Config::get('limits.max_code_chars', 60000);
    if (mb_strlen($code) > $maxCode) {
        throw new ApiException("Code is too long (limit {$maxCode} characters). Select a smaller part and try again.", 'too_long', 413);
    }
    $maxPrompt = (int) Config::get('limits.max_prompt_chars', 2000);
    $instruction = mb_substr(trim((string) ($req['instruction'] ?? '')), 0, $maxPrompt);
    if (in_array($toolId, ['edit', 'ask'], true) && $instruction === '') {
        throw new ApiException('Type what you want the AI to do first.', 'no_prompt');
    }

    $requestedLevel = is_string($req['level'] ?? null) ? $req['level'] : '';
    $level = isset(Config::get('levels', [])[$requestedLevel]) ? $requestedLevel : 'beginner';
    $clean = static fn(string $v, int $max = 60): string => mb_substr(preg_replace('/[^\p{L}\p{N} .+#_\-]/u', '', $v) ?? '', 0, $max);

    $payload = [
        'code' => $code,
        'language' => $clean((string) ($req['language'] ?? 'plaintext')) ?: 'plaintext',
        'filename' => $clean((string) ($req['filename'] ?? ''), 80),
        'instruction' => $instruction,
        'target_language' => $clean((string) ($req['targetLanguage'] ?? '')),
        'scope_note' => !empty($req['isSelection']) ? 'The code is only a selected part of a larger file.' : '',
    ];
    if (($tool['needs'] ?? '') === 'target_language' && $payload['target_language'] === '') {
        throw new ApiException('Choose a language to convert to.', 'no_target');
    }

    $t0 = microtime(true);
    $result = ProviderFactory::make($providerId, $apiKey, $model)->complete(
        PromptBuilder::system($tool['kind'], $level),
        PromptBuilder::user($toolId, $tool, $payload)
    );
    $lineCount = max(1, count(preg_split('/\R/', $code) ?: []));
    $data = ResponseParser::parse($tool['kind'], $result['text'], $lineCount);

    Stats::record($toolId, $providerId);

    Response::json([
        'ok' => true,
        'mode' => $tool['kind'],
        'tool' => $toolId,
        'output' => $tool['output'] ?? 'replace',
        'data' => $data,
        'meta' => [
            'provider' => $providerId,
            'model' => $model,
            'ms' => (int) ((microtime(true) - $t0) * 1000),
            'usage' => $result['usage'],
        ],
    ]);
} catch (ApiException $e) {
    Response::error($e->getMessage(), $e->errorCode(), $e->getCode() ?: 400);
} catch (Throwable $e) {
    Response::error('Something went wrong on the server. Please try again.', 'server', 500);
}
