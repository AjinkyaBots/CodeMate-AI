import { getConfig } from '../core/api.js';
import { Settings, Keys, Store, activeModel } from '../core/storage.js';
import { $, $$, esc, toast, modal, downloadText, debounce } from '../core/ui.js';
import { SAMPLES } from '../core/samples.js';
import { loadMonaco, languageList } from './monaco.js';
import { FileManager } from './files.js';
import { IssueMarkers } from './markers.js';
import { ReportPanel } from './report.js';
import { ToolRunner } from './runner.js';
import { Assistant } from './assistant.js';
import { initRibbon } from './ribbon.js';
import { openConnect } from './connect.js';

const HISTORY_MAX = 25;

async function main() {
  let config, monaco;
  try {
    [config, monaco] = await Promise.all([getConfig(), loadMonaco()]);
  } catch (err) {
    $('#boot').innerHTML = `<i class="bi bi-wifi-off big"></i><p>${esc(err.message)}</p><button class="btn btn-primary" onclick="location.reload()">Try again</button>`;
    return;
  }

  let settings = Settings.load();
  const saveSettings = () => Settings.save(settings);
  const ed = () => settings.editor;

  const editor = monaco.editor.create($('#editor'), {
    model: null,
    theme: ed().theme,
    fontSize: ed().fontSize,
    tabSize: ed().tabSize,
    wordWrap: ed().wordWrap,
    fontLigatures: ed().ligatures,
    minimap: { enabled: ed().minimap },
    fontFamily: "'JetBrains Mono', Consolas, 'Courier New', monospace",
    glyphMargin: true,
    automaticLayout: true,
    scrollBeyondLastLine: false,
    smoothScrolling: true,
    cursorSmoothCaretAnimation: 'on',
    bracketPairColorization: { enabled: true },
    renderWhitespace: 'selection',
    padding: { top: 12, bottom: 12 },
    quickSuggestions: false,
  });

  // ---------- app object shared by modules ----------
  const app = {
    config, monaco, editor,
    getSettings: () => settings,
    markers: new IssueMarkers(monaco, editor),
    openConnect: (after) => openConnect({ config, settings, onSaved: (s) => { settings = s; refreshModelChip(); after?.(); } }),
    showPanelTab,
    showEntry(entry) { report.show(entry); showPanelTab('report'); },
    addHistory(entry) {
      history.unshift(entry);
      history = history.slice(0, HISTORY_MAX);
      saveHistory();
      renderHistory();
    },
  };

  // ---------- history ----------
  let history = Store.get('history', []);
  const saveHistory = () => {
    // keep storage small: drop full rewritten code, it is not needed to re-read a result
    Store.set('history', history.map((h) => (h.kind === 'code' ? { ...h, data: { ...h.data, code: '' } } : h)));
  };
  function renderHistory() {
    const list = $('#historyList');
    if (!history.length) {
      list.innerHTML = '<li class="hist-empty">Nothing yet. Run a tool and it will show up here.</li>';
      return;
    }
    list.innerHTML = history.map((h) => {
      const score = h.kind === 'report' ? `<span class="hscore">${h.data.scores.overall}</span>` : '';
      return `<li><button data-h="${h.id}"><i class="bi ${esc(config.tools[h.tool]?.icon || 'bi-dot')}"></i>
        <span><b>${esc(h.toolLabel)}</b><small>${esc(h.fileName)} &middot; ${new Date(h.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small></span>${score}</button></li>`;
    }).join('');
  }
  $('#historyList').addEventListener('click', (e) => {
    const b = e.target.closest('[data-h]');
    if (!b) return;
    const entry = history.find((h) => String(h.id) === b.dataset.h);
    if (entry) app.showEntry(entry);
  });
  $('#clearHistory').addEventListener('click', () => { history = []; saveHistory(); renderHistory(); });
  renderHistory();

  // ---------- report panel ----------
  const report = new ReportPanel({
    root: $('#reportView'),
    emptyEl: $('#reportEmpty'),
    onReveal: (id) => app.markers.reveal(id),
    onApplyFix: (issue) => app.markers.applyFix(issue.id, issue.fixed_snippet),
  });

  // ---------- files ----------
  const files = new FileManager({ monaco, editor, getSettings: () => settings, onChange: () => onFilesChanged() });
  files.onSaveState = (saved) => { $('#sbSave').innerHTML = saved ? '<i class="bi bi-check2-circle"></i> Saved' : '<i class="bi bi-pencil"></i> Editing...'; };
  app.files = files;

  let lastActive = null;
  function onFilesChanged() {
    const f = files.active;
    if (!f) return;
    if (lastActive !== f.id) { app.markers.clear(); lastActive = f.id; }
    $('#tbTitle').textContent = f.name;
    document.title = `${f.name} - CodeMate AI`;
    $('#langSelect').value = f.language;
    $('#sbLang').textContent = langName(f.language);
    renderTabs();
    renderFileList();
  }
  const langs = languageList(monaco);
  const langName = (id) => langs.find((l) => l.id === id)?.name || id;
  $('#langSelect').innerHTML = langs.map((l) => `<option value="${esc(l.id)}">${esc(l.name)}</option>`).join('');
  $('#langSelect').addEventListener('change', (e) => files.active && files.setLanguage(files.activeId, e.target.value));

  function renderTabs() {
    $('#fileTabs').innerHTML = files.files.map((f) => `
      <div class="ftab ${f.id === files.activeId ? 'on' : ''}" data-id="${f.id}" role="tab" title="Double-click to rename">
        <i class="bi bi-file-earmark-code"></i><span>${esc(f.name)}</span>
        <button class="x" data-close="${f.id}" aria-label="Close ${esc(f.name)}"><i class="bi bi-x"></i></button>
      </div>`).join('');
  }
  function renderFileList() {
    $('#fileList').innerHTML = files.files.map((f) => `
      <li class="${f.id === files.activeId ? 'on' : ''}" data-id="${f.id}">
        <i class="bi bi-file-earmark-code"></i><span>${esc(f.name)}</span><em>${esc(langName(f.language))}</em>
        <button class="icon-btn xs" data-rename="${f.id}" title="Rename"><i class="bi bi-pencil"></i></button>
        <button class="icon-btn xs" data-del="${f.id}" title="Close file"><i class="bi bi-x-lg"></i></button>
      </li>`).join('');
  }
  const fileClick = (e) => {
    const close = e.target.closest('[data-close],[data-del]');
    if (close) { e.stopPropagation(); files.close(close.dataset.close || close.dataset.del); return; }
    const ren = e.target.closest('[data-rename]');
    if (ren) { e.stopPropagation(); renameFile(ren.dataset.rename); return; }
    const item = e.target.closest('[data-id]');
    if (item) files.activate(item.dataset.id);
  };
  $('#fileTabs').addEventListener('click', fileClick);
  $('#fileList').addEventListener('click', fileClick);
  $('#fileTabs').addEventListener('dblclick', (e) => { const t = e.target.closest('[data-id]'); if (t) renameFile(t.dataset.id); });
  $('#fileTabs').addEventListener('auxclick', (e) => { const t = e.target.closest('[data-id]'); if (e.button === 1 && t) files.close(t.dataset.id); });

  function askName(title, value = '') {
    return new Promise((resolve) => {
      let done = false;
      const wrap = document.createElement('div');
      wrap.innerHTML = `<input class="full" type="text" spellcheck="false" value="${esc(value)}" placeholder="file name, e.g. app.py">`;
      const input = wrap.querySelector('input');
      const finish = (close, v) => { done = true; close(); resolve(v); };
      const m = modal({
        title, body: wrap,
        onClose: () => { if (!done) resolve(null); },
        buttons: [{ label: 'Cancel', kind: 'ghost' }, { label: 'OK', kind: 'primary', onClick: (c) => finish(c, input.value.trim()) }],
      });
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') finish(m.close, input.value.trim()); });
      setTimeout(() => { input.focus(); input.select(); }, 40);
    });
  }
  async function renameFile(id) {
    const f = files.files.find((x) => x.id === id);
    const name = await askName('Rename file', f.name);
    if (name) files.rename(id, name);
  }

  // ---------- tools, assistant ----------
  app.runner = new ToolRunner(app);
  const assistant = new Assistant(app);
  const runTool = (id) => app.runner.run(id);

  // ---------- panel tabs ----------
  function showPanelTab(name) {
    $('#panel').classList.remove('collapsed');
    $$('.ptab').forEach((t) => t.classList.toggle('on', t.dataset.ptab === name));
    $$('.pbody').forEach((p) => p.classList.toggle('on', p.id === `pb-${name}`));
  }
  $$('.ptab').forEach((t) => t.addEventListener('click', () => showPanelTab(t.dataset.ptab)));

  // ---------- model chip ----------
  function refreshModelChip() {
    const p = config.providers[settings.provider];
    const has = Keys.has(settings.provider);
    $('#chipLogo').src = p.logo;
    $('#chipText').textContent = has ? `${p.short} \u00b7 ${activeModel(config, settings)}` : 'Connect AI';
    $('#modelChip').classList.toggle('needs', !has);
    $('#sbModel').textContent = has ? `${p.short}` : 'No AI connected';
  }
  $('#modelChip').addEventListener('click', () => app.openConnect());
  refreshModelChip();

  // ---------- editor options helpers ----------
  const updateView = (patch) => { editor.updateOptions(patch); saveSettings(); $('#fontVal').textContent = ed().fontSize; };
  $('#themeSelect').value = ed().theme;
  $('#themeSelect').addEventListener('change', (e) => { settings.editor.theme = e.target.value; monaco.editor.setTheme(e.target.value); saveSettings(); });
  $('#fontVal').textContent = ed().fontSize;

  let sampleIdx = 0;
  const actions = {
    new: async () => { const n = await askName('New file', 'untitled.js'); if (n) files.create(n, ''); },
    open: () => $('#fileInput').click(),
    download: () => { const f = files.active; if (f) { downloadText(f.name, files.activeModel.getValue()); toast(`Downloaded ${f.name}`, 'ok'); } },
    sample: () => {
      const keys = Object.keys(SAMPLES);
      const s = SAMPLES[keys[sampleIdx++ % keys.length]];
      files.create(s.name, s.code);
      toast('Sample loaded. Try Analyze > Debug.', 'info');
    },
    undo: () => editor.trigger('ribbon', 'undo', null),
    redo: () => editor.trigger('ribbon', 'redo', null),
    find: () => { editor.focus(); editor.getAction('actions.find')?.run(); },
    format: async () => {
      const a = editor.getAction('editor.action.formatDocument');
      if (a && a.isSupported()) { await a.run(); toast('Formatted.', 'ok'); }
      else toast('No built-in formatter for this language. Try the Restructure tool.', 'info');
    },
    copy: () => navigator.clipboard.writeText(files.activeModel.getValue()).then(() => toast('Copied all code.', 'ok')),
    'font-up': () => { settings.editor.fontSize = Math.min(28, ed().fontSize + 1); updateView({ fontSize: ed().fontSize }); },
    'font-down': () => { settings.editor.fontSize = Math.max(10, ed().fontSize - 1); updateView({ fontSize: ed().fontSize }); },
    'toggle-minimap': () => { settings.editor.minimap = !ed().minimap; updateView({ minimap: { enabled: ed().minimap } }); },
    'toggle-wrap': () => { settings.editor.wordWrap = ed().wordWrap === 'on' ? 'off' : 'on'; updateView({ wordWrap: ed().wordWrap }); },
    'toggle-sidebar': () => $('#sidebar').classList.toggle('collapsed'),
    'toggle-panel': () => $('#panel').classList.toggle('collapsed'),
    'ai-box': () => assistant.focus(),
  };
  const ribbon = initRibbon({
    config,
    onAction: (name) => actions[name]?.(),
    onTool: runTool,
  });

  // ---------- uploads + drag and drop ----------
  const importList = async (list) => {
    const r = await files.importFiles([...list]);
    if (r.added) toast(`Opened ${r.added} file${r.added > 1 ? 's' : ''}`, 'ok');
    if (r.skipped.length) toast(`Skipped: ${r.skipped.join(', ')}`, 'error', 5000);
  };
  $('#fileInput').addEventListener('change', (e) => { importList(e.target.files); e.target.value = ''; });
  const wrap = $('.editor-wrap');
  ['dragenter', 'dragover'].forEach((ev) => wrap.addEventListener(ev, (e) => { e.preventDefault(); $('#dropHint').classList.remove('hidden'); }));
  wrap.addEventListener('dragleave', (e) => { if (!wrap.contains(e.relatedTarget)) $('#dropHint').classList.add('hidden'); });
  wrap.addEventListener('drop', (e) => { e.preventDefault(); $('#dropHint').classList.add('hidden'); if (e.dataTransfer.files.length) importList(e.dataTransfer.files); });

  // ---------- status bar ----------
  editor.onDidChangeCursorPosition((e) => { $('#sbPos').textContent = `Ln ${e.position.lineNumber}, Col ${e.position.column}`; });
  editor.onDidChangeCursorSelection(debounce(() => {
    const sel = editor.getSelection();
    const m = files.activeModel;
    $('#sbSel').textContent = sel && !sel.isEmpty() && m ? `${m.getValueLengthInRange(sel)} selected` : '';
    assistant.updateScope();
  }, 80));

  // ---------- keyboard shortcuts ----------
  const K = monaco.KeyMod, C = monaco.KeyCode;
  editor.addCommand(K.CtrlCmd | C.KeyK, () => assistant.focus());
  editor.addCommand(K.CtrlCmd | C.KeyS, () => actions.download());
  editor.addCommand(K.CtrlCmd | K.Shift | C.KeyR, () => runTool('rate'));
  document.addEventListener('keydown', (e) => {
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === 'k') { e.preventDefault(); assistant.focus(); }
    else if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); actions.download(); }
    else if (mod && e.shiftKey && e.key.toLowerCase() === 'r') { e.preventDefault(); runTool('rate'); }
    else if (e.altKey && e.key.toLowerCase() === 'n') { e.preventDefault(); actions.new(); }
  });

  window.addEventListener('beforeunload', () => files.persist());

  // ---------- first start ----------
  if (!files.restore()) {
    const s = SAMPLES.javascript;
    files.create(s.name, s.code);
  }
  app.showPanelTab('report');
  $('#boot').remove();

  const wanted = new URLSearchParams(location.search).get('tool');
  if (wanted) ribbon.focusTool(wanted);
  if (!Keys.has(settings.provider)) {
    setTimeout(() => toast('Connect an AI (top right) to start running tools.', 'info', 5000), 600);
  }
}

main();
