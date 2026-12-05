<?php
declare(strict_types=1);

namespace CodeMate\Providers;

use CodeMate\{ApiException, Http};

final class OpenAIProvider extends AbstractProvider
{
    public function complete(string $system, string $user): array
    {
        [$status, $json, $raw] = Http::postJson('https://api.openai.com/v1/chat/completions', [
            'Authorization: Bearer ' . $this->apiKey,
        ], [
            'model' => $this->model,
            'messages' => [
                ['role' => 'system', 'content' => $system],
                ['role' => 'user', 'content' => $user],
            ],
            'max_completion_tokens' => $this->maxTokens,
            'response_format' => ['type' => 'json_object'],
        ], $this->timeout);

        if ($status >= 400 || !$json) {
            $this->failFromResponse($status, $json, $raw);
        }
        $text = $json['choices'][0]['message']['content'] ?? '';
        if ($text === '') {
            throw new ApiException('ChatGPT returned an empty answer. Try again or use another model.', 'empty', 502);
        }
        return ['text' => $text, 'usage' => [
            'input' => $json['usage']['prompt_tokens'] ?? null,
            'output' => $json['usage']['completion_tokens'] ?? null,
        ]];
    }
}
