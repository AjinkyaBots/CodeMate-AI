<?php
declare(strict_types=1);

namespace CodeMate;

use CodeMate\Providers\{AbstractProvider, ClaudeProvider, GeminiProvider, OpenAIProvider};

final class ProviderFactory
{
    public static function make(string $id, string $apiKey, string $model): AbstractProvider
    {
        $max = (int) Config::get('limits.max_output_tokens', 8192);
        $timeout = (int) Config::get('limits.request_timeout_seconds', 120);

        return match ($id) {
            'gemini' => new GeminiProvider($apiKey, $model, $max, $timeout),
            'openai' => new OpenAIProvider($apiKey, $model, $max, $timeout),
            'claude' => new ClaudeProvider($apiKey, $model, $max, $timeout),
            default => throw new ApiException('Unknown AI provider.', 'bad_provider'),
        };
    }
}
