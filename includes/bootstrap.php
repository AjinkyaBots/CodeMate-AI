<?php
declare(strict_types=1);

/**
 * Shared bootstrap: constants, autoloader and error handling.
 * Required by every page and every API endpoint.
 */
define('ROOT_DIR', dirname(__DIR__));
define('DATA_DIR', ROOT_DIR . '/data');

spl_autoload_register(static function (string $class): void {
    $prefix = 'CodeMate\\';
    if (strncmp($class, $prefix, strlen($prefix)) !== 0) {
        return;
    }
    $file = ROOT_DIR . '/src/' . str_replace('\\', '/', substr($class, strlen($prefix))) . '.php';
    if (is_file($file)) {
        require $file;
    }
});

use CodeMate\Config;

function app(string $path, mixed $default = null): mixed
{
    return Config::get($path, $default);
}

function e(?string $value): string
{
    return htmlspecialchars((string) $value, ENT_QUOTES, 'UTF-8');
}
