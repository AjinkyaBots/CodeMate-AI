import { Store } from '../core/store-bridge.js';
import { debounce } from '../core/ui.js';
import { detectLanguage } from './monaco.js';

const MAX_UPLOAD = 1024 * 1024; // 1 MB per file

/** Manages open files, tabs and one Monaco model per file. */
export class FileManager {
  constructor({ monaco, editor, getSettings, onChange }) {
    this.monaco = monaco;
    this.editor = editor;
    this.getSettings = getSettings;
    this.onChange = onChange; // called whenever tabs / active file change
    this.files = []; // { id, name, language }
    this.models = new Map();
    this.activeId = null;
    this.saveSoon = debounce(() => this.persist(), 500);
    this.setSaved(true);
  }

  restore() {
    const saved = Store.get('files', []);
    saved.forEach((f) => this.#add(f));
    const last = Store.get('activeFile');
    if (this.files.length) this.activate(this.files.some((f) => f.id === last) ? last : this.files[0].id);
    return this.files.length > 0;
  }

  #add({ id, name, language, content }) {
    const file = { id: id || 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name, language };
    const model = this.monaco.editor.createModel(content ?? '', language);
    model.onDidChangeContent(() => { this.setSaved(false); this.saveSoon(); });
    this.files.push(file);
    this.models.set(file.id, model);
    return file;
  }

  create(name = 'untitled.txt', content = '', language) {
    const file = this.#add({ name, content, language: language || detectLanguage(this.monaco, name) });
    this.activate(file.id);
    this.persist();
    return file;
  }

  get active() { return this.files.find((f) => f.id === this.activeId) || null; }
  get activeModel() { return this.models.get(this.activeId) || null; }

  activate(id) {
    if (!this.models.has(id)) return;
    this.activeId = id;
    this.editor.setModel(this.models.get(id));
    this.editor.focus();
    Store.set('activeFile', id);
    this.onChange(this);
  }

  close(id) {
    const idx = this.files.findIndex((f) => f.id === id);
    if (idx === -1) return;
    this.models.get(id)?.dispose();
    this.models.delete(id);
    this.files.splice(idx, 1);
    if (!this.files.length) {
      this.activeId = null;
      this.create('untitled.txt', '');
      return;
    }
    if (this.activeId === id) this.activate(this.files[Math.max(0, idx - 1)].id);
    else this.onChange(this);
    this.persist();
  }

  rename(id, name) {
    const file = this.files.find((f) => f.id === id);
    if (!file || !name.trim()) return;
    file.name = name.trim();
    const guess = detectLanguage(this.monaco, file.name);
    if (guess !== 'plaintext') this.setLanguage(id, guess, false);
    this.persist();
    this.onChange(this);
  }

  setLanguage(id, language, notify = true) {
    const file = this.files.find((f) => f.id === id);
    if (!file) return;
    file.language = language;
    this.monaco.editor.setModelLanguage(this.models.get(id), language);
    this.persist();
    if (notify) this.onChange(this);
  }

  async importFiles(fileList) {
    const results = { added: 0, skipped: [] };
    for (const f of fileList) {
      if (f.size > MAX_UPLOAD) { results.skipped.push(`${f.name} (over 1 MB)`); continue; }
      const text = await f.text();
      if (text.includes('\u0000')) { results.skipped.push(`${f.name} (not a text file)`); continue; }
      this.create(f.name, text);
      results.added++;
    }
    return results;
  }

  setSaved(saved) {
    this.saved = saved;
    this.onSaveState?.(saved);
  }

  persist() {
    if (!this.getSettings().editor.autosave) { this.setSaved(true); return; }
    const payload = this.files.map((f) => ({ ...f, content: this.models.get(f.id).getValue() }));
    const ok = Store.set('files', payload);
    this.setSaved(ok);
  }
}
