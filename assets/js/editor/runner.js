import { callAI, ApiError } from '../core/api.js';
import { Keys, Store, activeModel } from '../core/storage.js';
import { $, toast, modal, esc } from '../core/ui.js';
import { reviewChanges } from './diff.js';
import { languageList, extensionFor } from './monaco.js';

const TIPS = [
  'Reading your code line by line',
  'Looking for sneaky bugs',
  'Checking for security holes',
  'Writing explanations in plain words',
  'Almost there',
];

/** Runs one tool end to end: collect code, call the AI, show the result. */
export class ToolRunner {
  constructor(app) {
    this.app = app;
    this.busy = false;
    this.abort = null;
    $('#busyCancel').addEventListener('click', () => this.abort?.abort());
  }

  /** Returns the API result, or null when nothing ran / it failed. */
  async run(toolId, extra = {}) {
    const a = this.app;
    const tool = a.config.tools[toolId];
    if (!tool || this.busy) return null;

    const settings = a.getSettings();
    const apiKey = Keys.get(settings.provider);
    if (!apiKey) {
      a.openConnect(() => this.run(toolId, extra));
      return null;
    }

    const file = a.files.active;
    const model = a.files.activeModel;
    if (!file || !model || !model.getValue().trim()) {
      toast('Add some code to the editor first.', 'error');
      return null;
    }

    const sel = a.editor.getSelection();
    const useSelection = Boolean(sel && !sel.isEmpty()) && tool.output !== 'newfile';
    const code = useSelection ? model.getValueInRange(sel) : model.getValue();
    const lineOffset = useSelection ? sel.startLineNumber - 1 : 0;

    const payload = {
      provider: settings.provider,
      model: activeModel(a.config, settings),
      apiKey,
      tool: toolId,
      code,
      language: file.language,
      filename: file.name,
      level: settings.level,
      isSelection: useSelection,
      ...extra,
    };

    if (tool.needs === 'target_language' && !payload.targetLanguage) {
      const target = await this.#pickLanguage(file.language);
      if (!target) return null;
      payload.targetLanguage = target.name;
      extra.targetId = target.id;
    }

    this.#setBusy(true, tool.label);
    this.abort = new AbortController();
    let res;
    try {
      res = await callAI(payload, this.abort.signal);
    } catch (err) {
      this.#setBusy(false);
      if (err.code === 'aborted') toast('Cancelled.', 'info');
      else {
        toast(err.message, 'error', 6000);
        if (['no_key', 'provider_401', 'provider_403'].includes(err.code)) a.openConnect(() => {});
      }
      return null;
    }
    this.#setBusy(false);

    // Build a history entry for visible tools
    const entry = {
      id: Date.now(),
      tool: toolId,
      toolLabel: tool.label,
      kind: res.mode,
      output: res.output,
      fileId: file.id,
      fileName: file.name,
      time: Date.now(),
      meta: res.meta,
      data: res.data,
      applied: false,
    };

    if (res.mode === 'report') {
      res.data.issues.forEach((i) => { i.line += lineOffset; i.end_line += lineOffset; });
      a.markers.set(model, res.data.issues);
    } else if (res.mode === 'code') {
      res.applied = await this.#handleCode({ toolId, tool, res, model, sel: useSelection ? sel : null, original: code, file, extra });
      entry.applied = res.applied;
    }

    if (!tool.hidden) {
      a.showEntry(entry);
      a.addHistory(entry);
    }
    return res;
  }

  async #handleCode({ toolId, tool, res, model, sel, original, file, extra }) {
    const a = this.app;
    const d = res.data;
    if (res.output === 'newfile') {
      const base = file.name.replace(/\.[^.]+$/, '');
      const ext = extra.targetId ? extensionFor(a.monaco, extra.targetId) : (file.name.match(/\.[^.]+$/) || [''])[0];
      const name = d.filename || (toolId === 'tests' ? `${base}.test${ext}` : `${base}${ext}`);
      a.files.create(name, d.code, extra.targetId || file.language);
      toast(`Created ${name}`, 'ok');
      return true;
    }
    const final = await reviewChanges(a.monaco, {
      title: `${tool.label}: review the changes`,
      summary: d.summary,
      changes: d.changes,
      original,
      modified: d.code,
      language: file.language,
      theme: a.getSettings().editor.theme,
    });
    if (final === null) { toast('Changes discarded.', 'info'); return false; }
    const range = sel || model.getFullModelRange();
    model.pushStackElement();
    model.pushEditOperations([], [{ range, text: final }], () => null);
    model.pushStackElement();
    a.markers.clear();
    toast('Changes applied. Undo with Ctrl+Z.', 'ok');
    return true;
  }

  #pickLanguage(current) {
    const langs = languageList(this.app.monaco).filter((l) => l.id !== current && l.id !== 'plaintext');
    return new Promise((resolve) => {
      let done = false;
      const wrap = document.createElement('div');
      wrap.innerHTML = `<p class="muted">Which language should the code be converted to?</p>
        <select class="full" id="convLang">${langs.map((l) => `<option value="${esc(l.id)}">${esc(l.name)}</option>`).join('')}</select>`;
      wrap.querySelector('select').value = current === 'python' ? 'javascript' : 'python';
      modal({
        title: 'Convert to...',
        body: wrap,
        onClose: () => { if (!done) resolve(null); },
        buttons: [
          { label: 'Cancel', kind: 'ghost' },
          { label: 'Convert', kind: 'primary', onClick: (close) => {
            const s = wrap.querySelector('select');
            done = true; close();
            resolve({ id: s.value, name: s.selectedOptions[0].textContent });
          } },
        ],
      });
    });
  }

  #setBusy(on, label = '') {
    this.busy = on;
    $('#busy').classList.toggle('hidden', !on);
    document.body.classList.toggle('is-busy', on);
    clearInterval(this.tipTimer);
    if (!on) return;
    $('#busyTitle').textContent = `${label}...`;
    let i = 0;
    $('#busyTip').textContent = TIPS[0];
    this.tipTimer = setInterval(() => { i = Math.min(i + 1, TIPS.length - 1); $('#busyTip').textContent = TIPS[i]; }, 4000);
  }
}

export { ApiError, Store };
