import { esc, markdown, downloadText, toast } from '../core/ui.js';

const SEVERITY = {
  critical: { label: 'Critical', icon: 'bi-x-octagon-fill' },
  high: { label: 'High', icon: 'bi-exclamation-octagon-fill' },
  medium: { label: 'Medium', icon: 'bi-exclamation-triangle-fill' },
  low: { label: 'Low', icon: 'bi-info-circle-fill' },
  info: { label: 'Tip', icon: 'bi-lightbulb-fill' },
};
const CATEGORY = { syntax: 'bi-braces', bug: 'bi-bug', security: 'bi-shield-lock', performance: 'bi-speedometer2', style: 'bi-brush', 'best-practice': 'bi-patch-check' };
const SCORE_ROWS = [
  ['correctness', 'Correctness', 'bi-check2-circle'],
  ['security', 'Security', 'bi-shield-check'],
  ['performance', 'Performance', 'bi-speedometer2'],
  ['readability', 'Readability', 'bi-eye'],
  ['maintainability', 'Maintainability', 'bi-tools'],
];

export function grade(score) {
  if (score >= 90) return { letter: 'A', text: 'Excellent', tone: 'ok' };
  if (score >= 75) return { letter: 'B', text: 'Good', tone: 'ok' };
  if (score >= 60) return { letter: 'C', text: 'Fair', tone: 'warn' };
  if (score >= 40) return { letter: 'D', text: 'Needs work', tone: 'bad' };
  return { letter: 'F', text: 'Critical', tone: 'bad' };
}

const tone = (n) => (n >= 75 ? 'ok' : n >= 55 ? 'warn' : 'bad');

/** Renders AI results (reports, change logs, explanations) into the side panel. */
export class ReportPanel {
  constructor({ root, emptyEl, onReveal, onApplyFix }) {
    this.root = root;
    this.emptyEl = emptyEl;
    this.onReveal = onReveal;
    this.onApplyFix = onApplyFix;
    this.entry = null;
    this.filter = 'all';
    this.applied = new Set();
    root.addEventListener('click', (e) => this.#click(e));
  }

  show(entry) {
    this.entry = entry;
    this.filter = 'all';
    this.applied = new Set(entry.applied || []);
    this.emptyEl.hidden = true;
    this.#draw();
  }

  clear() {
    this.entry = null;
    this.root.innerHTML = '';
    this.emptyEl.hidden = false;
  }

  #draw() {
    const { entry } = this;
    const body = entry.kind === 'report' ? this.#report(entry) : entry.kind === 'code' ? this.#code(entry) : this.#answer(entry);
    const meta = entry.meta ? `${esc(entry.meta.model)} &middot; ${(entry.meta.ms / 1000).toFixed(1)}s` : '';
    this.root.innerHTML = `
      <div class="rep-head">
        <div><strong>${esc(entry.toolLabel)}</strong><small>${esc(entry.fileName)} &middot; ${meta}</small></div>
        <div class="rep-actions">
          <button class="icon-btn sm" data-export title="Export as Markdown"><i class="bi bi-file-earmark-arrow-down"></i></button>
          <button class="icon-btn sm" data-clear title="Close report"><i class="bi bi-x-lg"></i></button>
        </div>
      </div>${body}`;
  }

  #report({ data }) {
    const o = data.scores.overall;
    const g = grade(o);
    const C = 2 * Math.PI * 42;
    const rows = SCORE_ROWS.filter(([k]) => data.scores[k] !== null).map(([k, label, icon]) => `
      <div class="bar-row"><span><i class="bi ${icon}"></i> ${label}</span>
        <div class="bar"><i class="${tone(data.scores[k])}" style="width:${data.scores[k]}%"></i></div><b>${data.scores[k]}</b></div>`).join('');

    const counts = {};
    data.issues.forEach((i) => { counts[i.severity] = (counts[i.severity] || 0) + 1; });
    const filters = [`<button class="fchip ${this.filter === 'all' ? 'on' : ''}" data-filter="all">All ${data.issues.length}</button>`]
      .concat(Object.keys(SEVERITY).filter((s) => counts[s]).map((s) =>
        `<button class="fchip sev-${s} ${this.filter === s ? 'on' : ''}" data-filter="${s}">${SEVERITY[s].label} ${counts[s]}</button>`)).join('');

    const visible = data.issues.filter((i) => this.filter === 'all' || i.severity === this.filter);
    const cards = visible.map((i) => this.#issue(i)).join('');
    const none = data.issues.length === 0
      ? `<div class="all-good"><i class="bi bi-emoji-sunglasses"></i><p>No problems found. Nice work!</p></div>` : '';

    return `
      <div class="score-card">
        <div class="ring ${g.tone}">
          <svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" class="trk"/><circle cx="50" cy="50" r="42" class="val" stroke-dasharray="${(o / 100) * C} ${C}" transform="rotate(-90 50 50)"/></svg>
          <div class="ring-n"><b>${o}</b><small>/ 100</small></div>
        </div>
        <div class="score-txt"><div class="grade ${g.tone}">Grade ${g.letter} &middot; ${g.text}</div><p>${esc(data.summary)}</p></div>
      </div>
      <div class="bars">${rows}</div>
      ${data.issues.length ? `<div class="filters">${filters}</div>` : ''}
      <div class="issues">${cards}${none}</div>
      ${data.positives.length ? `<div class="positives"><h4><i class="bi bi-hand-thumbs-up-fill"></i> Done well</h4><ul>${data.positives.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></div>` : ''}`;
  }

  #issue(i) {
    const sev = SEVERITY[i.severity];
    const done = this.applied.has(i.id);
    const lines = i.end_line > i.line ? `Lines ${i.line}-${i.end_line}` : `Line ${i.line}`;
    return `
      <article class="issue sev-${i.severity} ${done ? 'done' : ''}" data-id="${esc(i.id)}">
        <header>
          <span class="pill sev-${i.severity}"><i class="bi ${sev.icon}"></i> ${sev.label}</span>
          <span class="cat"><i class="bi ${CATEGORY[i.category] || 'bi-dot'}"></i> ${esc(i.category)}</span>
          <button class="link-btn" data-reveal="${esc(i.id)}">${lines}</button>
        </header>
        <h5>${esc(i.title)}</h5>
        ${i.explanation ? `<p>${esc(i.explanation)}</p>` : ''}
        ${i.suggestion ? `<p class="how"><i class="bi bi-lightbulb"></i> ${esc(i.suggestion)}</p>` : ''}
        ${i.fixed_snippet ? `<pre class="snippet"><code>${esc(i.fixed_snippet)}</code></pre>` : ''}
        <footer>
          <button class="btn btn-ghost btn-xs" data-reveal="${esc(i.id)}"><i class="bi bi-crosshair"></i> Go to line</button>
          ${i.fixed_snippet ? `<button class="btn btn-primary btn-xs" data-apply="${esc(i.id)}" ${done ? 'disabled' : ''}><i class="bi ${done ? 'bi-check2' : 'bi-magic'}"></i> ${done ? 'Fixed' : 'Apply fix'}</button>
          <button class="btn btn-ghost btn-xs" data-copy="${esc(i.id)}"><i class="bi bi-clipboard"></i> Copy</button>` : ''}
        </footer>
      </article>`;
  }

  #code({ data, output, applied }) {
    const list = data.changes.map((c) => `<li><b>${esc(c.title)}</b>${c.detail ? `<span>${esc(c.detail)}</span>` : ''}</li>`).join('');
    const state = output === 'newfile' ? 'Created as a new file'
      : applied ? 'Applied to your code' : 'Reviewed, not applied';
    return `
      <div class="result-card"><div class="result-state ${applied || output === 'newfile' ? 'ok' : ''}"><i class="bi ${applied || output === 'newfile' ? 'bi-check-circle-fill' : 'bi-dash-circle'}"></i> ${state}</div>
        <p>${esc(data.summary)}</p></div>
      ${list ? `<h4 class="sub">What changed</h4><ul class="change-list">${list}</ul>` : ''}`;
  }

  #answer({ data }) {
    return `<div class="answer">${markdown(data.answer)}</div>`;
  }

  #click(e) {
    const t = e.target.closest('button');
    if (!t || !this.entry) return;
    if (t.dataset.clear !== undefined) return this.clear();
    if (t.dataset.export !== undefined) return this.#export();
    if (t.dataset.filter) { this.filter = t.dataset.filter; return this.#draw(); }
    const issue = (id) => this.entry.data.issues?.find((x) => x.id === id);
    if (t.dataset.reveal) {
      if (!this.onReveal(t.dataset.reveal)) toast('That part of the code has changed or is in another file.', 'info');
    } else if (t.dataset.apply) {
      const i = issue(t.dataset.apply);
      if (i && this.onApplyFix(i)) {
        this.applied.add(i.id);
        this.entry.applied = [...this.applied];
        this.#draw();
        toast('Fix applied. Undo with Ctrl+Z.', 'ok');
      } else toast('Could not apply: the code around it has changed.', 'error');
    } else if (t.dataset.copy) {
      navigator.clipboard?.writeText(issue(t.dataset.copy)?.fixed_snippet || '').then(() => toast('Copied.', 'ok'));
    }
  }

  #export() {
    const { entry } = this;
    const lines = [`# ${entry.toolLabel}: ${entry.fileName}`, '', `_${new Date(entry.time).toLocaleString()} by CodeMate AI (${entry.meta?.model || ''})_`, ''];
    if (entry.kind === 'report') {
      const d = entry.data;
      lines.push(`**Score: ${d.scores.overall}/100 (${grade(d.scores.overall).text})**`, '', d.summary, '');
      SCORE_ROWS.forEach(([k, label]) => d.scores[k] !== null && lines.push(`- ${label}: ${d.scores[k]}`));
      lines.push('', '## Issues', '');
      d.issues.forEach((i) => {
        lines.push(`### [${SEVERITY[i.severity].label}] ${i.title} (line ${i.line}${i.end_line > i.line ? '-' + i.end_line : ''})`, i.explanation, '');
        if (i.suggestion) lines.push(`**Fix:** ${i.suggestion}`, '');
        if (i.fixed_snippet) lines.push('```', i.fixed_snippet, '```', '');
      });
    } else if (entry.kind === 'code') {
      lines.push(entry.data.summary, '', ...entry.data.changes.map((c) => `- **${c.title}** ${c.detail}`));
    } else lines.push(entry.data.answer);
    downloadText(`${entry.toolLabel.toLowerCase().replace(/\s+/g, '-')}-report.md`, lines.join('\n'), 'text/markdown');
  }
}
