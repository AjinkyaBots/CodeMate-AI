<?php
declare(strict_types=1);

namespace CodeMate\Providers;

use CodeMate\{ApiException, Http};

final class GeminiProvider extends AbstractProvider
{
    public function complete(string $system, string $user): array
    {
        $url = 'https://generativelanguage.googleapis.com/v1beta/models/' . rawurlencode($this->model) . ':generateContent';
        [$status, $json, $raw] = Http::postJson($url, ['x-goog-api-key: ' . $this->apiKey], [
            'systemInstruction' => ['parts' => [['text' => $system]]],
            'contents' => [['role' => 'user', 'parts' => [['text' => $user]]]],
            'generationConfig' => [
                'maxOutputTokens' => $this->maxTokens,
                'responseMimeType' => 'application/json',
            ],
        ], $this->timeout);

        if ($status >= 400 || !$json) {
            $this->failFromResponse($status, $json, $raw);
        }
        $text = '';
        foreach ($json['candidates'][0]['content']['parts'] ?? [] as $part) {
            $text .= $part['text'] ?? '';
        }
        if ($text === '') {
            $reason = $json['promptFeedback']['blockReason'] ?? ($json['candidates'][0]['finishReason'] ?? 'empty');
            throw new ApiException('Gemini returned no text (' . $reason . '). Try again or use another model.', 'empty', 502);
        }
        return ['text' => $text, 'usage' => [
            'input' => $json['usageMetadata']['promptTokenCount'] ?? null,
            'output' => $json['usageMetadata']['candidatesTokenCount'] ?? null,
        ]];
    }
}
