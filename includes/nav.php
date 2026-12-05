<?php $active = $active ?? ''; ?>
<header class="site-nav">
  <div class="wrap nav-inner">
    <a class="brand" href="index.php" aria-label="CodeMate AI home">
      <img src="assets/img/favicon.svg" alt="" width="34" height="34">
      <span>CodeMate <b>AI</b></span>
    </a>
    <button class="nav-toggle" aria-label="Menu" data-nav-toggle><i class="bi bi-list"></i></button>
    <nav class="nav-links" id="navLinks">
      <a href="index.php#features" class="<?= $active === 'features' ? 'on' : '' ?>">Features</a>
      <a href="index.php#tools">Tools</a>
      <a href="docs.php" class="<?= $active === 'docs' ? 'on' : '' ?>">Guide</a>
      <a href="settings.php" class="<?= $active === 'settings' ? 'on' : '' ?>">Settings</a>
      <a class="btn btn-primary btn-sm" href="editor.php"><i class="bi bi-code-slash"></i> Open editor</a>
    </nav>
  </div>
</header>
