import { $, $$, esc, markdown, toast } from '../core/ui.js';

const CHIPS = {
  edit: ['Add error handling', 'Make it faster', 'Use clearer names', 'Add input validation', 'Use modern syntax'],
  ask: ['What does this code do?', 'Is this safe to use?', 'How do I test this?', 'Where could it break?'],
};
const PLACEHOLDER = {
  edit: 'Describe the change, e.g. "Add input validation and handle errors"',
  ask: 'Ask anything about your code, e.g. "Why is this loop slow?"',
};

/** The CodeMate AI box: edit code with a prompt, or ask questions. */
export class Assistant {
  constructor(app) {
    this.app = app;
    this.mode = 'edit';
    this.feed = $('#chatFeed');
    this.box = $('#promptBox');
    this.sendBtn = $('#sendPrompt');

    $$('.seg button').forEach((b) => b.addEventListener('click', () => this.setMode(b.dataset.mode)));
    this.sendBtn.addEventListener('click', () => this.send());
    this.box.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); this.send(); }
    });
    $('#chipRow').addEventListener('click', (e) => {
      const c = e.target.closest('.chip-s');
      if (c) { this.box.value = c.textContent; this.box.focus(); }
    });
    this.setMode('edit');
  }

  setMode(mode) {
    this.mode = mode;
    $$('.seg button').forEach((b) => { b.classList.toggle('on', b.dataset.mode === mode); b.setAttribute('aria-checked', b.dataset.mode === mode); });
    this.box.placeholder = PLACEHOLDER[mode];
    $('#chipRow').innerHTML = CHIPS[mode].map((c) => `<button type="button" class="chip-s">${esc(c)}</button>`).join('');
  }

  focus() {
    this.app.showPanelTab('assistant');
    this.box.focus();
  }

  updateScope() {
    const sel = this.app.editor.getSelection();
    const label = $('#scopeLabel');
    if (sel && !sel.isEmpty()) {
      const n = sel.endLineNumber - sel.startLineNumber + 1;
      label.textContent = `Selection (${n} line${n > 1 ? 's' : ''})`;
      label.classList.add('sel');
    } else {
      label.textContent = 'Whole file';
      label.classList.remove('sel');
    }
  }

  #bubble(role, html) {
    const el = document.createElement('div');
    el.className = `msg ${role}`;
    el.innerHTML = `<div class="bubble">${html}</div>`;
    this.feed.appendChild(el);
    this.feed.scrollTop = this.feed.scrollHeight;
    return el;
  }

  async send() {
    const text = this.box.value.trim();
    if (!text) { toast('Type what you want first.', 'error'); this.box.focus(); return; }
    if (this.app.runner.busy) return;
    this.box.value = '';
    this.#bubble('user', esc(text));
    const thinking = this.#bubble('ai', '<span class="dots"><i></i><i></i><i></i></span>');
    this.sendBtn.disabled = true;

    const res = await this.app.runner.run(this.mode, { instruction: text });
    this.sendBtn.disabled = false;
    const bubble = thinking.querySelector('.bubble');
    if (!res) { thinking.remove(); return; }

    if (this.mode === 'ask') {
      bubble.innerHTML = markdown(res.data.answer);
    } else {
      const d = res.data;
      bubble.innerHTML = `<p>${esc(d.summary)}</p>${d.changes.length ? `<ul>${d.changes.map((c) => `<li><b>${esc(c.title)}</b></li>`).join('')}</ul>` : ''}
        <small class="muted">${res.applied ? 'Applied to your code. Undo with Ctrl+Z.' : 'You discarded these changes.'}</small>`;
    }
    this.feed.scrollTop = this.feed.scrollHeight;
  }
}
