<?php
declare(strict_types=1);

namespace CodeMate\Providers;

use CodeMate\{ApiException, Http};

final class ClaudeProvider extends AbstractProvider
{
    public function complete(string $system, string $user): array
    {
        [$status, $json, $raw] = Http::postJson('https://api.anthropic.com/v1/messages', [
            'x-api-key: ' . $this->apiKey,
            'anthropic-version: 2023-06-01',
        ], [
            'model' => $this->model,
            'max_tokens' => $this->maxTokens,
            'system' => $system,
            'messages' => [['role' => 'user', 'content' => $user]],
        ], $this->timeout);

        if ($status >= 400 || !$json) {
            $this->failFromResponse($status, $json, $raw);
        }
        $text = '';
        foreach ($json['content'] ?? [] as $block) {
            if (($block['type'] ?? '') === 'text') {
                $text .= $block['text'];
            }
        }
        if ($text === '') {
            throw new ApiException('Claude returned an empty answer. Try again or use another model.', 'empty', 502);
        }
        return ['text' => $text, 'usage' => [
            'input' => $json['usage']['input_tokens'] ?? null,
            'output' => $json['usage']['output_tokens'] ?? null,
        ]];
    }
}
