import { $, $$, esc } from '../core/ui.js';

/** Builds the tool buttons from config and wires ribbon tabs + clicks. */
export function initRibbon({ config, onAction, onTool }) {
  const tools = Object.entries(config.tools).filter(([, t]) => !t.hidden);
  $$('[data-tools]').forEach((host) => {
    const group = host.dataset.tools;
    host.innerHTML = tools.filter(([, t]) => t.group === group).map(([id, t]) => `
      <button class="rb-btn big" data-tool="${esc(id)}" title="${esc(t.desc)}">
        <i class="bi ${esc(t.icon)}"></i><span>${esc(t.label)}</span>
      </button>`).join('');
  });

  const showPane = (name) => {
    $$('.rb-tab').forEach((t) => t.classList.toggle('on', t.dataset.pane === name));
    $$('.rb-pane').forEach((p) => p.classList.toggle('on', p.dataset.pane === name));
  };
  $$('.rb-tab').forEach((t) => t.addEventListener('click', () => showPane(t.dataset.pane)));

  document.addEventListener('click', (e) => {
    const toolBtn = e.target.closest('[data-tool]');
    if (toolBtn) { onTool(toolBtn.dataset.tool); return; }
    const actBtn = e.target.closest('[data-action]');
    if (actBtn) onAction(actBtn.dataset.action, actBtn);
  });

  return {
    focusTool(id) {
      const t = config.tools[id];
      if (!t || t.hidden) return;
      showPane(['analyze', 'improve', 'ai'].includes(t.group) ? t.group : 'home');
      const btn = $(`[data-tools] [data-tool="${id}"]`);
      btn?.classList.add('pulse');
      setTimeout(() => btn?.classList.remove('pulse'), 4000);
    },
  };
}
