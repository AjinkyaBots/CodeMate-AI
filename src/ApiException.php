<?php
declare(strict_types=1);

namespace CodeMate;

/** Error that is safe to show to the user. */
final class ApiException extends \RuntimeException
{
    public function __construct(string $message, private string $errorCode = 'error', int $httpStatus = 400)
    {
        parent::__construct($message, $httpStatus);
    }

    public function errorCode(): string
    {
        return $this->errorCode;
    }
}
