<?php
require __DIR__ . '/includes/bootstrap.php';

$pageTitle = 'Editor - CodeMate AI';
$bodyClass = 'app theme-dark';
$extraCss = ['editor'];
require __DIR__ . '/includes/head.php';
?>
<div class="desktop-only-msg">
  <img src="assets/img/mascot.svg" alt="" width="140">
  <h2>The editor is made for a bigger screen</h2>
  <p>Open CodeMate AI on a laptop or desktop (at least 1000px wide) for the full editor.</p>
  <a class="btn btn-primary" href="index.php">Back to home</a>
</div>

<div class="shell" id="shell">
  <!-- Title bar -->
  <header class="titlebar">
    <a class="tb-brand" href="index.php" title="Back to home"><img src="assets/img/favicon.svg" alt="" width="24" height="24"><span>CodeMate <b>AI</b></span></a>
    <div class="tb-title" id="tbTitle">untitled</div>
    <div class="tb-right">
      <button class="chip" id="modelChip" type="button" title="Change AI model"><img id="chipLogo" src="assets/img/gemini.svg" alt="" width="16" height="16"><span id="chipText">No AI connected</span><i class="bi bi-chevron-down"></i></button>
      <a class="icon-btn" href="settings.php" title="Settings"><i class="bi bi-gear"></i></a>
      <a class="icon-btn" href="docs.php" target="_blank" title="Guide"><i class="bi bi-question-circle"></i></a>
    </div>
  </header>

  <!-- Ribbon -->
  <nav class="ribbon" id="ribbon">
    <div class="rb-tabs" role="tablist">
      <button class="rb-tab on" data-pane="home" role="tab">Home</button>
      <button class="rb-tab" data-pane="analyze" role="tab">Analyze</button>
      <button class="rb-tab" data-pane="improve" role="tab">Improve</button>
      <button class="rb-tab" data-pane="ai" role="tab">AI Tools</button>
      <button class="rb-tab" data-pane="view" role="tab">View</button>
    </div>

    <div class="rb-body">
      <div class="rb-pane on" data-pane="home">
        <div class="rb-group"><div class="rb-items">
          <button class="rb-btn big" data-action="new"><i class="bi bi-file-earmark-plus"></i><span>New</span></button>
          <button class="rb-btn big" data-action="open"><i class="bi bi-folder2-open"></i><span>Open</span></button>
          <button class="rb-btn big" data-action="download"><i class="bi bi-download"></i><span>Download</span></button>
          <button class="rb-btn big" data-action="sample"><i class="bi bi-bug"></i><span>Sample</span></button>
        </div><div class="rb-name">File</div></div>
        <div class="rb-group"><div class="rb-items col">
          <label class="rb-field"><span>Language</span><select id="langSelect"></select></label>
          <div class="rb-row">
            <button class="rb-btn sm" data-action="undo" title="Undo"><i class="bi bi-arrow-counterclockwise"></i></button>
            <button class="rb-btn sm" data-action="redo" title="Redo"><i class="bi bi-arrow-clockwise"></i></button>
            <button class="rb-btn sm" data-action="find" title="Find"><i class="bi bi-search"></i></button>
            <button class="rb-btn sm" data-action="format" title="Format document"><i class="bi bi-text-indent-left"></i></button>
            <button class="rb-btn sm" data-action="copy" title="Copy all"><i class="bi bi-clipboard"></i></button>
          </div>
        </div><div class="rb-name">Edit</div></div>
        <div class="rb-group"><div class="rb-items">
          <button class="rb-btn big accent" data-tool="rate"><i class="bi bi-star-fill"></i><span>Rate code</span></button>
          <button class="rb-btn big accent" data-tool="repair"><i class="bi bi-tools"></i><span>Quick repair</span></button>
        </div><div class="rb-name">Quick actions</div></div>
      </div>

      <div class="rb-pane" data-pane="analyze"><div class="rb-group grow"><div class="rb-items" data-tools="analyze"></div><div class="rb-name">Find problems</div></div></div>
      <div class="rb-pane" data-pane="improve"><div class="rb-group grow"><div class="rb-items" data-tools="improve"></div><div class="rb-name">Make it better</div></div></div>
      <div class="rb-pane" data-pane="ai"><div class="rb-group grow"><div class="rb-items" data-tools="ai"></div><div class="rb-name">AI helpers</div></div>
        <div class="rb-group"><div class="rb-items"><button class="rb-btn big accent" data-action="ai-box"><i class="bi bi-stars"></i><span>AI box</span></button></div><div class="rb-name">Ctrl+K</div></div></div>

      <div class="rb-pane" data-pane="view">
        <div class="rb-group"><div class="rb-items col">
          <label class="rb-field"><span>Theme</span>
            <select id="themeSelect"><option value="codemate-dark">CodeMate Dark</option><option value="vs-dark">Visual Studio Dark</option><option value="hc-black">High contrast</option><option value="vs">Light</option></select></label>
          <div class="rb-row">
            <button class="rb-btn sm" data-action="font-down" title="Smaller text"><i class="bi bi-zoom-out"></i></button>
            <span class="rb-val" id="fontVal">14</span>
            <button class="rb-btn sm" data-action="font-up" title="Larger text"><i class="bi bi-zoom-in"></i></button>
          </div>
        </div><div class="rb-name">Appearance</div></div>
        <div class="rb-group"><div class="rb-items">
          <button class="rb-btn big" data-action="toggle-minimap"><i class="bi bi-map"></i><span>Minimap</span></button>
          <button class="rb-btn big" data-action="toggle-wrap"><i class="bi bi-text-wrap"></i><span>Word wrap</span></button>
          <button class="rb-btn big" data-action="toggle-sidebar"><i class="bi bi-layout-sidebar"></i><span>Files</span></button>
          <button class="rb-btn big" data-action="toggle-panel"><i class="bi bi-layout-sidebar-reverse"></i><span>Panel</span></button>
        </div><div class="rb-name">Layout</div></div>
      </div>
    </div>
  </nav>

  <!-- Workspace -->
  <div class="workspace" id="workspace">
    <aside class="sidebar" id="sidebar">
      <div class="side-head"><span>Files</span><button class="icon-btn sm" data-action="new" title="New file"><i class="bi bi-plus-lg"></i></button></div>
      <ul class="file-list" id="fileList"></ul>
      <div class="side-foot"><i class="bi bi-cloud-arrow-up"></i> Drop files anywhere on the editor</div>
    </aside>

    <main class="center">
      <div class="file-tabs" id="fileTabs" role="tablist"></div>
      <div class="editor-wrap">
        <div id="editor"></div>
        <div class="boot" id="boot"><div class="spinner"></div><p>Starting the editor...</p></div>
        <div class="busy hidden" id="busy">
          <div class="busy-card"><div class="spinner"></div><strong id="busyTitle">Working...</strong><p id="busyTip">Reading your code</p><button class="btn btn-ghost btn-sm" id="busyCancel" type="button">Cancel</button></div>
        </div>
        <div class="drop-hint hidden" id="dropHint"><i class="bi bi-cloud-arrow-down"></i> Drop to open</div>
      </div>
    </main>

    <aside class="panel" id="panel">
      <div class="panel-tabs" role="tablist">
        <button class="ptab on" data-ptab="report" role="tab"><i class="bi bi-clipboard2-pulse"></i> Report</button>
        <button class="ptab" data-ptab="assistant" role="tab"><i class="bi bi-stars"></i> Assistant</button>
        <button class="ptab" data-ptab="history" role="tab"><i class="bi bi-clock-history"></i> History</button>
      </div>

      <section class="pbody on" id="pb-report">
        <div class="empty" id="reportEmpty">
          <img src="assets/img/mascot.svg" alt="" width="120">
          <h3>No report yet</h3>
          <p>Open the <b>Analyze</b> tab and run a tool. Problems will show up here and be highlighted in your code.</p>
          <button class="btn btn-primary btn-sm" data-tool="rate"><i class="bi bi-star-fill"></i> Rate my code</button>
        </div>
        <div id="reportView"></div>
      </section>

      <section class="pbody" id="pb-assistant">
        <div class="chat" id="chatFeed">
          <div class="msg ai"><div class="bubble">Hi! Tell me what to do with your code. Choose <b>Edit code</b> and I will change it for you (you review first), or <b>Ask</b> if you only have a question.</div></div>
        </div>
        <div class="composer">
          <div class="seg" role="radiogroup" aria-label="Mode">
            <button class="on" data-mode="edit" role="radio"><i class="bi bi-pencil-square"></i> Edit code</button>
            <button data-mode="ask" role="radio"><i class="bi bi-chat-dots"></i> Ask</button>
          </div>
          <div class="chips" id="chipRow"></div>
          <textarea id="promptBox" rows="3" maxlength="2000" placeholder="e.g. Add input validation and handle errors"></textarea>
          <div class="composer-foot"><span class="scope" id="scopeLabel">Whole file</span><button class="btn btn-primary btn-sm" id="sendPrompt" type="button"><i class="bi bi-send"></i> Send <kbd>Ctrl+Enter</kbd></button></div>
        </div>
      </section>

      <section class="pbody" id="pb-history">
        <div class="hist-head"><span>Recent runs</span><button class="link-btn" id="clearHistory" type="button">Clear</button></div>
        <ul class="hist-list" id="historyList"></ul>
      </section>
    </aside>
  </div>

  <!-- Status bar -->
  <footer class="statusbar">
    <span id="sbSave"><i class="bi bi-check2-circle"></i> Saved</span>
    <span class="sb-sp"></span>
    <span id="sbPos">Ln 1, Col 1</span>
    <span id="sbSel"></span>
    <span id="sbLang">Plain Text</span>
    <span>UTF-8</span>
    <a href="settings.php" id="sbModel">No AI</a>
  </footer>
</div>

<input type="file" id="fileInput" multiple hidden>
<div id="modalRoot"></div>
<div id="toasts" class="toasts" aria-live="polite"></div>
<script type="module" src="assets/js/editor/app.js"></script>
</body>
</html>
