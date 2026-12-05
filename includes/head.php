<?php
/** @var string $pageTitle @var string $bodyClass */
$pageTitle = $pageTitle ?? app('app.name');
$bodyClass = $bodyClass ?? '';
$extraCss = $extraCss ?? [];
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title><?= e($pageTitle) ?></title>
  <meta name="description" content="CodeMate AI is a browser code editor with built-in AI tools: syntax check, debug, security scan, optimize, repair and code rating. Bring your own Gemini, ChatGPT or Claude key.">
  <link rel="icon" type="image/svg+xml" href="assets/img/favicon.svg">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;700;800&family=JetBrains+Mono:wght@400;500;600&family=Nunito:wght@400;600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css">
  <link rel="stylesheet" href="assets/css/base.css">
<?php foreach ($extraCss as $css): ?>
  <link rel="stylesheet" href="assets/css/<?= e($css) ?>.css">
<?php endforeach; ?>
</head>
<body class="<?= e($bodyClass) ?>">
