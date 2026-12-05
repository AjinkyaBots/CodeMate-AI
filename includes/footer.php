<footer class="site-footer">
  <div class="wrap foot-inner">
    <div>
      <a class="brand" href="index.php"><img src="assets/img/favicon.svg" alt="" width="30" height="30"><span>CodeMate <b>AI</b></span></a>
      <p class="muted">A code editor with an AI buddy built in. Your keys and code stay in your browser.</p>
    </div>
    <div class="foot-links">
      <a href="editor.php">Editor</a>
      <a href="settings.php">Settings</a>
      <a href="docs.php">Guide</a>
      <a href="<?= e(app('app.repo')) ?>" target="_blank" rel="noopener"><i class="bi bi-github"></i> GitHub</a>
    </div>
  </div>
  <div class="wrap foot-bottom">v<?= e(app('app.version')) ?> &middot; Made for the hackathon with care</div>
</footer>
<script type="module" src="assets/js/pages/site.js"></script>
