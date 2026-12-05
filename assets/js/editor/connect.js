import { modal, esc, toast } from '../core/ui.js';
import { Keys, Settings } from '../core/storage.js';

/** Quick "connect your AI" dialog shown inside the editor. */
export function openConnect({ config, settings, onSaved }) {
  const providers = Object.entries(config.providers);
  let selected = settings.provider;

  const wrap = document.createElement('div');
  wrap.className = 'connect';
  wrap.innerHTML = `
    <p class="muted">Pick an AI and paste your API key. It is stored only in this browser.</p>
    <div class="prov-grid">${providers.map(([id, p]) => `
      <button type="button" class="prov ${id === selected ? 'on' : ''}" data-p="${id}">
        <img src="${esc(p.logo)}" alt="" width="30" height="30"><b>${esc(p.short)}</b>
        <small>${Keys.has(id) ? '<i class="bi bi-check-circle-fill"></i> key saved' : 'no key yet'}</small>
      </button>`).join('')}</div>
    <label class="lbl">API key <a class="link" data-keylink target="_blank" rel="noopener">Get a key</a></label>
    <input type="password" data-key autocomplete="off" spellcheck="false">
    <label class="lbl">Model</label>
    <select data-model></select>
    <label class="check"><input type="checkbox" data-remember> Remember my key on this device</label>`;

  const keyInput = wrap.querySelector('[data-key]');
  const modelSel = wrap.querySelector('[data-model]');
  const remember = wrap.querySelector('[data-remember]');
  remember.checked = settings.rememberKey;

  const refresh = () => {
    const p = config.providers[selected];
    wrap.querySelectorAll('.prov').forEach((b) => b.classList.toggle('on', b.dataset.p === selected));
    wrap.querySelector('[data-keylink]').href = p.key_url;
    keyInput.placeholder = p.key_hint;
    keyInput.value = Keys.get(selected);
    const current = settings.models[selected] || p.default_model;
    const known = p.models.some((m) => m.id === current);
    modelSel.innerHTML = p.models.map((m) => `<option value="${esc(m.id)}">${esc(m.label)}</option>`).join('')
      + (known ? '' : `<option value="${esc(current)}">${esc(current)} (custom)</option>`);
    modelSel.value = current;
  };
  wrap.querySelectorAll('.prov').forEach((b) => b.addEventListener('click', () => { selected = b.dataset.p; refresh(); }));
  refresh();

  const m = modal({
    title: 'Connect your AI',
    body: wrap,
    buttons: [
      { label: 'Cancel', kind: 'ghost' },
      {
        label: 'Save and continue',
        kind: 'primary',
        onClick: (close) => {
          const key = keyInput.value.trim();
          if (!key) { toast('Paste your API key first.', 'error'); keyInput.focus(); return; }
          const next = { ...settings, provider: selected, rememberKey: remember.checked };
          next.models = { ...settings.models, [selected]: modelSel.value === config.providers[selected].default_model ? '' : modelSel.value };
          Keys.set(selected, key, remember.checked);
          Settings.save(next);
          close();
          onSaved(next);
        },
      },
    ],
  });
  setTimeout(() => keyInput.focus(), 50);
  return m;
}
