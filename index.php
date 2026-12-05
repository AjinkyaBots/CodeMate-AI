<?php
require __DIR__ . '/includes/bootstrap.php';

use CodeMate\Stats;

$pageTitle = 'CodeMate AI - Code editor with an AI buddy';
$bodyClass = 'page-landing';
$extraCss = ['landing'];
$tools = array_filter(app('tools'), fn($t) => empty($t['hidden']));
$providers = app('providers');
$runs = Stats::total();

require __DIR__ . '/includes/head.php';
$active = '';
require __DIR__ . '/includes/nav.php';
?>
<main>
  <!-- HERO -->
  <section class="hero">
    <div class="wrap hero-grid">
      <div class="hero-copy">
        <span class="sticker st-mint"><i class="bi bi-stars"></i> Free to use, bring your own AI key</span>
        <h1>Paste your code.<br>Your <span class="scribble">mate</span> finds what is broken.</h1>
        <p class="lead">CodeMate AI is a real code editor in your browser. Check syntax, debug, scan for security holes, optimize, repair and score your code, and every issue is explained in words you can follow.</p>
        <div class="hero-cta">
          <a class="btn btn-primary btn-lg" href="editor.php"><i class="bi bi-code-slash"></i> Open the editor</a>
          <a class="btn btn-ghost btn-lg" href="settings.php"><i class="bi bi-key"></i> Connect your AI</a>
        </div>
        <ul class="hero-points">
          <li><i class="bi bi-check2-circle"></i> Gemini, ChatGPT and Claude</li>
          <li><i class="bi bi-check2-circle"></i> 70+ languages</li>
          <li><i class="bi bi-check2-circle"></i> Nothing stored on our server</li>
        </ul>
      </div>
      <div class="hero-art">
        <img class="mascot" src="assets/img/mascot.svg" alt="CodeMate mascot wearing headphones" width="320" height="320">
        <div class="float-card fc-1"><i class="bi bi-bug-fill"></i> 3 bugs found</div>
        <div class="float-card fc-2"><i class="bi bi-shield-check"></i> Secure</div>
        <div class="float-card fc-3"><span class="mini-score">86</span> Code score</div>
      </div>
    </div>
  </section>

  <!-- LANGUAGE MARQUEE -->
  <section class="marquee" aria-label="Supported languages">
    <div class="marquee-track">
      <?php $langs = ['JavaScript','TypeScript','Python','PHP','Java','C','C++','C#','Go','Rust','Ruby','Swift','Kotlin','SQL','HTML','CSS','SCSS','Bash','Dart','R','Lua','YAML','JSON','Markdown','Perl','Scala','Dockerfile','GraphQL'];
      for ($n = 0; $n < 2; $n++): foreach ($langs as $l): ?>
        <span><?= e($l) ?></span>
      <?php endforeach; endfor; ?>
    </div>
  </section>

  <!-- EDITOR PREVIEW -->
  <section class="preview-sec">
    <div class="wrap">
      <div class="app-mock" aria-hidden="true">
        <div class="mock-bar"><i></i><i></i><i></i><span>CodeMate AI &mdash; login.php</span></div>
        <div class="mock-ribbon">
          <b class="on">Home</b><b>Analyze</b><b>Improve</b><b>AI Tools</b><b>View</b>
        </div>
        <div class="mock-body">
          <pre class="mock-code"><span class="c">// login.php</span>
<span class="k">$id</span> = <span class="k">$_GET</span>[<span class="s">'id'</span>];
<span class="bad"><span class="k">$q</span> = <span class="s">"SELECT * FROM users WHERE id = $id"</span>;</span>
<span class="k">$res</span> = mysqli_query(<span class="k">$db</span>, <span class="k">$q</span>);
<span class="f">while</span> (<span class="k">$row</span> = mysqli_fetch_assoc(<span class="k">$res</span>)) {
    <span class="f">echo</span> <span class="k">$row</span>[<span class="s">'name'</span>];
}</pre>
          <div class="mock-panel">
            <div class="mock-score"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15" fill="none" stroke="#2d2b42" stroke-width="4"/><circle cx="18" cy="18" r="15" fill="none" stroke="#ffb020" stroke-width="4" stroke-linecap="round" stroke-dasharray="58 94" transform="rotate(-90 18 18)"/></svg><b>62</b></div>
            <div class="mock-issue"><em>Critical</em> SQL injection<small>Line 3 &middot; User input goes straight into the query.</small></div>
            <div class="mock-issue"><em class="m">Medium</em> Output not escaped<small>Line 6 &middot; Names could run scripts in the page.</small></div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- FEATURES -->
  <section class="sec" id="features">
    <div class="wrap">
      <h2 class="sec-title">An editor first. AI tools built right in.</h2>
      <p class="sec-sub">Not another paste-and-wait website. You get a proper editor with tabs, syntax highlighting and a ribbon of tools, like the apps you already know.</p>
      <div class="grid g3">
        <article class="card c-lav"><i class="bi bi-window-sidebar"></i><h3>Real code editor</h3><p>Dark theme, line numbers, folding, search, minimap and highlighting for every language you throw at it.</p></article>
        <article class="card c-pink"><i class="bi bi-highlighter"></i><h3>Problems highlighted in place</h3><p>Each issue is marked on the exact lines, with squiggles and a hover message. Click a card to jump straight to it.</p></article>
        <article class="card c-mint"><i class="bi bi-chat-heart"></i><h3>Explained simply</h3><p>Pick Beginner, Intermediate or Expert and get explanations at your level. No walls of jargon.</p></article>
        <article class="card c-sky"><i class="bi bi-magic"></i><h3>One-click fixes</h3><p>Apply a single fix to a single issue, or review a whole rewrite side by side before you accept it.</p></article>
        <article class="card c-peach"><i class="bi bi-speedometer"></i><h3>Quality score</h3><p>An overall score plus correctness, security, performance, readability and maintainability.</p></article>
        <article class="card c-lemon"><i class="bi bi-stars"></i><h3>CodeMate AI box</h3><p>Type what you want in plain words, like "add error handling", and watch it edit your code.</p></article>
      </div>
    </div>
  </section>

  <!-- TOOLS -->
  <section class="sec sec-tint" id="tools">
    <div class="wrap">
      <h2 class="sec-title">Every tool is one click away</h2>
      <p class="sec-sub">They live in the editor ribbon, grouped by what you want to do.</p>
      <div class="tool-grid">
        <?php foreach ($tools as $id => $t): ?>
          <a class="tool-tile" href="editor.php?tool=<?= e($id) ?>">
            <span class="tool-ico t-<?= e($t['group']) ?>"><i class="bi <?= e($t['icon']) ?>"></i></span>
            <span><strong><?= e($t['label']) ?></strong><small><?= e($t['desc']) ?></small></span>
          </a>
        <?php endforeach; ?>
      </div>
    </div>
  </section>

  <!-- HOW IT WORKS -->
  <section class="sec" id="how">
    <div class="wrap">
      <h2 class="sec-title">Up and running in three steps</h2>
      <ol class="steps">
        <li><span class="step-n">1</span><div><h3>Connect an AI</h3><p>Open Settings, choose Gemini, ChatGPT or Claude and paste your API key. It is saved in your browser only.</p></div></li>
        <li><span class="step-n">2</span><div><h3>Add your code</h3><p>Paste it, drop a file onto the editor or upload one. The language is detected for you.</p></div></li>
        <li><span class="step-n">3</span><div><h3>Run a tool</h3><p>Pick a tool from the ribbon. Read the report, apply fixes, watch your score go up.</p></div></li>
      </ol>
    </div>
  </section>

  <!-- MODELS -->
  <section class="sec sec-tint">
    <div class="wrap">
      <h2 class="sec-title">Bring your own AI</h2>
      <p class="sec-sub">You stay in control of the model, the cost and the key.</p>
      <div class="grid g3">
        <?php foreach ($providers as $id => $p): ?>
          <article class="provider-card">
            <img src="<?= e($p['logo']) ?>" alt="" width="52" height="52">
            <h3><?= e($p['label']) ?></h3>
            <p><?= e($p['blurb']) ?></p>
            <a class="link" href="<?= e($p['key_url']) ?>" target="_blank" rel="noopener">Get a key <i class="bi bi-box-arrow-up-right"></i></a>
          </article>
        <?php endforeach; ?>
      </div>
      <div class="privacy-strip">
        <i class="bi bi-shield-lock-fill"></i>
        <p><strong>Your key never lives on our server.</strong> It is stored in your own browser and sent over HTTPS with each request, only to relay it to the AI provider you picked. We do not store your code, prompts or keys.</p>
      </div>
    </div>
  </section>

  <!-- FAQ -->
  <section class="sec" id="faq">
    <div class="wrap narrow">
      <h2 class="sec-title">Questions people ask</h2>
      <details class="faq"><summary>Does it cost anything?</summary><p>CodeMate AI is free. You pay your AI provider directly for what you use. Gemini has a free tier, which is a good way to start.</p></details>
      <details class="faq"><summary>Where is my code saved?</summary><p>Only in your browser (local storage). Clearing site data removes it. Nothing is stored on the server.</p></details>
      <details class="faq"><summary>Which languages work?</summary><p>The editor highlights more than 70 languages. The AI works with anything it understands, which covers all the popular ones.</p></details>
      <details class="faq"><summary>Is the AI always right?</summary><p>No. Treat suggestions as a helpful review, read them, and test your code. That is why fixes are shown as a side-by-side comparison before they are applied.</p></details>
    </div>
  </section>

  <!-- CTA -->
  <section class="cta-sec">
    <div class="wrap cta-box">
      <h2>Ready to meet your code buddy?</h2>
      <p><?= $runs > 0 ? number_format($runs) . ' analyses run so far. ' : '' ?>Open the editor and try the sample code.</p>
      <a class="btn btn-primary btn-lg" href="editor.php"><i class="bi bi-code-slash"></i> Open the editor</a>
    </div>
  </section>
</main>
<?php require __DIR__ . '/includes/footer.php'; ?>
</body>
</html>
