<?php
declare(strict_types=1);

require __DIR__ . '/../includes/bootstrap.php';

use CodeMate\{Config, Response};

try {
    Response::json(['ok' => true, 'config' => Config::forBrowser()]);
} catch (Throwable $e) {
    Response::error('Configuration could not be loaded.', 'config', 500);
}
