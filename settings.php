<?php
require __DIR__ . '/includes/bootstrap.php';

$pageTitle = 'Settings - CodeMate AI';
$bodyClass = 'page-settings';
$extraCss = ['settings'];
require __DIR__ . '/includes/head.php';
$active = 'settings';
require __DIR__ . '/includes/nav.php';
?>
<main class="wrap settings">
  <aside class="set-nav" id="setNav">
    <h1>Settings</h1>
    <a href="#ai" class="on"><i class="bi bi-robot"></i> AI model</a>
    <a href="#behaviour"><i class="bi bi-chat-heart"></i> Explanations</a>
    <a href="#editor"><i class="bi bi-code-square"></i> Editor</a>
    <a href="#data"><i class="bi bi-database-lock"></i> Data &amp; privacy</a>
    <a class="set-back" href="editor.php"><i class="bi bi-arrow-left"></i> Back to editor</a>
  </aside>

  <div class="set-main" id="settingsRoot">
    <noscript>Settings needs JavaScript to run.</noscript>

    <section id="ai" class="set-card">
      <h2>AI model</h2>
      <p class="set-sub">Pick who powers CodeMate. Everything below is saved in this browser only.</p>

      <div class="provider-pick" id="providerPick" role="radiogroup" aria-label="AI provider"></div>

      <div class="field">
        <label for="apiKey">API key <a id="keyLink" class="link" href="#" target="_blank" rel="noopener">Get a key <i class="bi bi-box-arrow-up-right"></i></a></label>
        <div class="input-row">
          <input id="apiKey" type="password" autocomplete="off" spellcheck="false" placeholder="Paste your key here">
          <button class="btn btn-ghost btn-icon" id="toggleKey" type="button" aria-label="Show key"><i class="bi bi-eye"></i></button>
        </div>
        <label class="check"><input type="checkbox" id="rememberKey"> Remember my key on this device <small>(off = forgotten when you close the tab)</small></label>
      </div>

      <div class="field two">
        <div>
          <label for="modelSelect">Model</label>
          <select id="modelSelect"></select>
        </div>
        <div id="customModelWrap" hidden>
          <label for="customModel">Custom model ID</label>
          <input id="customModel" type="text" spellcheck="false" placeholder="e.g. gemini-2.5-pro">
        </div>
      </div>

      <div class="row-actions">
        <button class="btn btn-primary" id="saveAi" type="button"><i class="bi bi-check2"></i> Save</button>
        <button class="btn btn-ghost" id="testAi" type="button"><i class="bi bi-plug"></i> Test connection</button>
        <button class="btn btn-ghost danger" id="removeKey" type="button"><i class="bi bi-trash"></i> Remove key</button>
        <span id="testResult" class="test-result" role="status"></span>
      </div>
    </section>

    <section id="behaviour" class="set-card">
      <h2>Explanations</h2>
      <p class="set-sub">How should issues and answers be written?</p>
      <div class="level-pick" id="levelPick" role="radiogroup" aria-label="Explanation level"></div>
    </section>

    <section id="editor" class="set-card">
      <h2>Editor</h2>
      <p class="set-sub">Applies the next time the editor loads, and instantly if it is already open.</p>
      <div class="field two">
        <div><label for="edTheme">Theme</label>
          <select id="edTheme">
            <option value="codemate-dark">CodeMate Dark</option>
            <option value="vs-dark">Visual Studio Dark</option>
            <option value="hc-black">High contrast</option>
            <option value="vs">Light</option>
          </select></div>
        <div><label for="edFont">Font size <output id="edFontOut"></output></label>
          <input id="edFont" type="range" min="11" max="24" step="1"></div>
        <div><label for="edTab">Tab size</label>
          <select id="edTab"><option value="2">2 spaces</option><option value="4">4 spaces</option><option value="8">8 spaces</option></select></div>
        <div><label for="edWrap">Word wrap</label>
          <select id="edWrap"><option value="off">Off</option><option value="on">On</option></select></div>
      </div>
      <label class="check"><input type="checkbox" id="edMinimap"> Show minimap</label>
      <label class="check"><input type="checkbox" id="edLigatures"> Font ligatures</label>
      <label class="check"><input type="checkbox" id="edAutosave"> Save my files in this browser automatically</label>
    </section>

    <section id="data" class="set-card">
      <h2>Data &amp; privacy</h2>
      <p class="set-sub">Your files, settings and key live in this browser. The server stores nothing about you.</p>
      <div class="row-actions">
        <button class="btn btn-ghost" id="exportSettings" type="button"><i class="bi bi-download"></i> Export settings</button>
        <label class="btn btn-ghost" for="importSettings"><i class="bi bi-upload"></i> Import settings</label>
        <input id="importSettings" type="file" accept="application/json" hidden>
        <button class="btn btn-ghost danger" id="wipeAll" type="button"><i class="bi bi-trash3"></i> Delete all my data</button>
      </div>
      <p class="muted small">Exported settings never include your API key.</p>
    </section>
  </div>
</main>
<div id="toasts" class="toasts" aria-live="polite"></div>
<script type="module" src="assets/js/pages/settings.js"></script>
<?php require __DIR__ . '/includes/footer.php'; ?>
</body>
</html>
