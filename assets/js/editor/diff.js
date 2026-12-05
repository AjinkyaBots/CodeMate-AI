import { esc } from '../core/ui.js';

/**
 * Shows the AI's rewrite next to the original so the user can review it.
 * Resolves with the final text (the right side is editable) or null if discarded.
 */
export function reviewChanges(monaco, { title, summary, changes = [], original, modified, language, theme, acceptLabel = 'Accept changes' }) {
  return new Promise((resolve) => {
    const root = document.getElementById('modalRoot') || document.body;
    const back = document.createElement('div');
    back.className = 'modal-back';
    back.innerHTML = `
      <div class="modal diff-modal" role="dialog" aria-modal="true" aria-label="${esc(title)}">
        <div class="modal-head"><h3><i class="bi bi-file-diff"></i> ${esc(title)}</h3><button class="icon-btn sm" data-x aria-label="Close"><i class="bi bi-x-lg"></i></button></div>
        <div class="diff-info">
          ${summary ? `<p>${esc(summary)}</p>` : ''}
          ${changes.length ? `<ul class="change-list">${changes.map((c) => `<li><b>${esc(c.title)}</b>${c.detail ? ` <span>${esc(c.detail)}</span>` : ''}</li>`).join('')}</ul>` : ''}
        </div>
        <div class="diff-labels"><span>Your code</span><span>Suggested (you can still edit this side)</span></div>
        <div class="diff-host"></div>
        <div class="modal-foot">
          <button class="btn btn-ghost" data-discard type="button">Discard</button>
          <button class="btn btn-primary" data-accept type="button"><i class="bi bi-check2"></i> ${esc(acceptLabel)}</button>
        </div>
      </div>`;
    root.appendChild(back);

    const origModel = monaco.editor.createModel(original, language);
    const modModel = monaco.editor.createModel(modified, language);
    const diff = monaco.editor.createDiffEditor(back.querySelector('.diff-host'), {
      theme,
      automaticLayout: true,
      renderSideBySide: true,
      originalEditable: false,
      minimap: { enabled: false },
      scrollBeyondLastLine: false,
      fontSize: 13,
    });
    diff.setModel({ original: origModel, modified: modModel });

    const finish = (value) => {
      document.removeEventListener('keydown', onKey);
      diff.dispose();
      origModel.dispose();
      modModel.dispose();
      back.remove();
      resolve(value);
    };
    const onKey = (e) => { if (e.key === 'Escape') finish(null); };
    document.addEventListener('keydown', onKey);
    back.querySelector('[data-accept]').addEventListener('click', () => finish(modModel.getValue()));
    back.querySelector('[data-discard]').addEventListener('click', () => finish(null));
    back.querySelector('[data-x]').addEventListener('click', () => finish(null));
  });
}
