<?php
declare(strict_types=1);

namespace CodeMate\Providers;

use CodeMate\ApiException;

abstract class AbstractProvider
{
    public function __construct(
        protected string $apiKey,
        protected string $model,
        protected int $maxTokens,
        protected int $timeout
    ) {
    }

    /** @return array{text:string, usage:array} */
    abstract public function complete(string $system, string $user): array;

    /** Turn an HTTP error from the provider into a friendly message. */
    protected function failFromResponse(int $status, ?array $json, string $raw): never
    {
        $detail = $json['error']['message'] ?? $json['message'] ?? substr(strip_tags($raw), 0, 200);
        $detail = str_replace($this->apiKey, '***', (string) $detail);

        $message = match (true) {
            in_array($status, [401, 403], true) => 'The provider rejected your API key. Check that it is correct and has access to this model.',
            $status === 404 => 'Model not found. Pick another model in Settings or type a valid model ID.',
            $status === 429 => 'The provider says you are out of quota or sending too many requests. Try again shortly.',
            $status >= 500 => 'The AI provider is having trouble right now. Please try again.',
            default => 'The AI provider returned an error.',
        };
        throw new ApiException($message . ($detail ? ' (' . $detail . ')' : ''), 'provider_' . $status, $status === 429 ? 429 : 502);
    }
}
