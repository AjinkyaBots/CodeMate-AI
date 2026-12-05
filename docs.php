<?php
require __DIR__ . '/includes/bootstrap.php';

$pageTitle = 'Guide - CodeMate AI';
$bodyClass = 'page-docs';
$extraCss = ['landing', 'docs'];
$tools = array_filter(app('tools'), fn($t) => empty($t['hidden']));
$providers = app('providers');
require __DIR__ . '/includes/head.php';
$active = 'docs';
require __DIR__ . '/includes/nav.php';
?>
<main class="wrap docs">
  <aside class="docs-nav">
    <a href="#start">Getting started</a>
    <a href="#keys">API keys</a>
    <a href="#tools">Tools</a>
    <a href="#ai-box">AI box</a>
    <a href="#shortcuts">Shortcuts</a>
    <a href="#privacy">Privacy</a>
    <a href="#deploy">Self-hosting</a>
  </aside>
  <article class="docs-body">
    <h1>Guide</h1>

    <h2 id="start">Getting started</h2>
    <ol>
      <li>Open <a href="settings.php">Settings</a>, choose a provider and paste your API key.</li>
      <li>Open the <a href="editor.php">editor</a>. Paste code, drag a file in, or use <b>Home &rarr; Open</b>.</li>
      <li>Open the <b>Analyze</b> or <b>Improve</b> tab and click a tool.</li>
    </ol>
    <p>Not sure where to begin? In the editor, click <b>Home &rarr; Sample</b> to load code with bugs in it, then run <b>Debug</b>.</p>

    <h2 id="keys">Getting an API key</h2>
    <div class="docs-cards">
      <?php foreach ($providers as $p): ?>
        <div class="docs-card"><img src="<?= e($p['logo']) ?>" alt="" width="36" height="36"><div><strong><?= e($p['label']) ?></strong><p><?= e($p['blurb']) ?></p><a class="link" href="<?= e($p['key_url']) ?>" target="_blank" rel="noopener">Create a key <i class="bi bi-box-arrow-up-right"></i></a></div></div>
      <?php endforeach; ?>
    </div>
    <p>Keys are tied to your own account and billing. Never share them. You can remove yours any time in Settings.</p>

    <h2 id="tools">Tools</h2>
    <table class="docs-table">
      <thead><tr><th>Tool</th><th>What it does</th><th>Result</th></tr></thead>
      <tbody>
      <?php foreach ($tools as $t): ?>
        <tr>
          <td><i class="bi <?= e($t['icon']) ?>"></i> <b><?= e($t['label']) ?></b></td>
          <td><?= e($t['desc']) ?></td>
          <td><?= ['report' => 'Report with score and highlighted lines', 'code' => ($t['output'] ?? '') === 'newfile' ? 'New file' : 'Side-by-side review, then apply', 'answer' => 'Written explanation'][$t['kind']] ?></td>
        </tr>
      <?php endforeach; ?>
      </tbody>
    </table>
    <p>Select some code first and the tool only works on the selection. Otherwise it uses the whole file.</p>

    <h2 id="ai-box">CodeMate AI box</h2>
    <p>Open the <b>Assistant</b> tab (or press <kbd>Ctrl</kbd>+<kbd>K</kbd>). Choose <b>Edit code</b> and describe the change, for example "add input validation" or "use async/await". You get a side-by-side comparison to accept or discard. Choose <b>Ask</b> to ask questions without changing anything.</p>

    <h2 id="shortcuts">Keyboard shortcuts</h2>
    <table class="docs-table">
      <tbody>
        <tr><td><kbd>Ctrl</kbd>+<kbd>K</kbd></td><td>Focus the AI box</td></tr>
        <tr><td><kbd>Ctrl</kbd>+<kbd>Enter</kbd></td><td>Send in the AI box</td></tr>
        <tr><td><kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>R</kbd></td><td>Rate code</td></tr>
        <tr><td><kbd>Ctrl</kbd>+<kbd>S</kbd></td><td>Download current file</td></tr>
        <tr><td><kbd>Alt</kbd>+<kbd>N</kbd></td><td>New file</td></tr>
        <tr><td><kbd>Shift</kbd>+<kbd>Alt</kbd>+<kbd>F</kbd></td><td>Format document</td></tr>
        <tr><td><kbd>Ctrl</kbd>+<kbd>F</kbd></td><td>Find in file</td></tr>
      </tbody>
    </table>

    <h2 id="privacy">Privacy</h2>
    <ul>
      <li>Your code, files and settings are kept in your browser's local storage.</li>
      <li>Your API key is kept in your browser too (or only for the tab if you turn off "Remember key").</li>
      <li>When you run a tool, your browser sends the code and key to this site's <code>api/ai.php</code> over HTTPS. It forwards the request to the provider and returns the answer. Nothing is written to disk.</li>
      <li>The server only keeps anonymous counters (how many times each tool ran) and a short rate-limit window.</li>
    </ul>

    <h2 id="deploy">Self-hosting</h2>
    <p>CodeMate AI runs on any PHP 8.1+ host with cURL, including cPanel. Upload the project, make sure <code>data/</code> is writable, and visit your domain. See the README on GitHub for details. Tools, prompts, limits and the model lists all live in <code>data/config.json</code>.</p>
  </article>
</main>
<?php require __DIR__ . '/includes/footer.php'; ?>
</body>
</html>
