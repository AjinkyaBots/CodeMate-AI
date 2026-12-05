import { getConfig, callAI } from '../core/api.js';
import { Settings, Keys, Store, DEFAULT_SETTINGS, activeModel } from '../core/storage.js';
import { $, $$, esc, toast, confirmBox, downloadText } from '../core/ui.js';

const CUSTOM = '__custom__';

async function main() {
  let config;
  try {
    config = await getConfig();
  } catch (err) {
    $('#settingsRoot').innerHTML = `<section class="set-card"><h2>Could not load</h2><p>${esc(err.message)}</p></section>`;
    return;
  }
  let settings = Settings.load();
  const save = (quiet = false) => { Settings.save(settings); if (!quiet) toast('Saved', 'ok', 1500); };

  // ---------- provider cards ----------
  const pick = $('#providerPick');
  pick.innerHTML = Object.entries(config.providers).map(([id, p]) => `
    <button type="button" class="prov-card" role="radio" data-p="${id}" style="--pc:${esc(p.color)}">
      <img src="${esc(p.logo)}" alt="" width="40" height="40">
      <strong>${esc(p.label)}</strong>
      <small>${esc(p.blurb)}</small>
      <span class="key-state" data-state></span>
    </button>`).join('');

  const keyInput = $('#apiKey');
  const modelSel = $('#modelSelect');
  const customWrap = $('#customModelWrap');
  const customInput = $('#customModel');

  function drawProvider() {
    const id = settings.provider;
    const p = config.providers[id];
    $$('.prov-card', pick).forEach((b) => {
      const on = b.dataset.p === id;
      b.classList.toggle('on', on);
      b.setAttribute('aria-checked', on);
      const has = Keys.has(b.dataset.p);
      b.querySelector('[data-state]').innerHTML = has ? '<i class="bi bi-check-circle-fill"></i> Key saved' : 'No key yet';
      b.querySelector('[data-state]').classList.toggle('has', has);
    });
    $('#keyLink').href = p.key_url;
    keyInput.placeholder = p.key_hint;
    keyInput.value = Keys.get(id);
    keyInput.type = 'password';
    $('#toggleKey i').className = 'bi bi-eye';
    $('#rememberKey').checked = settings.rememberKey;

    const current = settings.models[id] || p.default_model;
    const known = p.models.some((m) => m.id === current);
    modelSel.innerHTML = p.models.map((m) => `<option value="${esc(m.id)}">${esc(m.label)}</option>`).join('')
      + `<option value="${CUSTOM}">Custom model ID...</option>`;
    modelSel.value = known ? current : CUSTOM;
    customWrap.hidden = known;
    customInput.value = known ? '' : current;
    $('#testResult').textContent = '';
    $('#testResult').className = 'test-result';
  }

  pick.addEventListener('click', (e) => {
    const b = e.target.closest('.prov-card');
    if (!b) return;
    settings.provider = b.dataset.p;
    save(true);
    drawProvider();
  });
  modelSel.addEventListener('change', () => { customWrap.hidden = modelSel.value !== CUSTOM; if (!customWrap.hidden) customInput.focus(); });
  $('#toggleKey').addEventListener('click', () => {
    const show = keyInput.type === 'password';
    keyInput.type = show ? 'text' : 'password';
    $('#toggleKey i').className = show ? 'bi bi-eye-slash' : 'bi bi-eye';
  });

  const chosenModel = () => {
    const p = config.providers[settings.provider];
    const v = modelSel.value === CUSTOM ? customInput.value.trim() : modelSel.value;
    return v && v !== p.default_model ? v : '';
  };

  function saveAi() {
    const key = keyInput.value.trim();
    settings.rememberKey = $('#rememberKey').checked;
    settings.models[settings.provider] = chosenModel();
    Keys.set(settings.provider, key, settings.rememberKey);
    save();
    drawProvider();
  }
  $('#saveAi').addEventListener('click', saveAi);

  $('#testAi').addEventListener('click', async () => {
    const key = keyInput.value.trim();
    const out = $('#testResult');
    if (!key) { out.textContent = 'Paste a key first.'; out.className = 'test-result bad'; return; }
    saveAi();
    out.textContent = 'Testing...';
    out.className = 'test-result';
    try {
      const model = settings.models[settings.provider] || config.providers[settings.provider].default_model;
      const res = await callAI({ action: 'ping', provider: settings.provider, model, apiKey: key });
      out.innerHTML = `<i class="bi bi-check-circle-fill"></i> Connected to ${esc(res.meta.model)} (${(res.meta.ms / 1000).toFixed(1)}s)`;
      out.className = 'test-result ok';
    } catch (err) {
      out.innerHTML = `<i class="bi bi-x-circle-fill"></i> ${esc(err.message)}`;
      out.className = 'test-result bad';
    }
  });

  $('#removeKey').addEventListener('click', () => {
    Keys.clear(settings.provider);
    drawProvider();
    toast('Key removed from this browser.', 'ok');
  });

  // ---------- explanation level ----------
  const levelPick = $('#levelPick');
  levelPick.innerHTML = Object.entries(config.levels).map(([id, l]) => `
    <button type="button" class="level-card" role="radio" data-l="${id}">
      <i class="bi ${esc(l.icon)}"></i><strong>${esc(l.label)}</strong><small>${esc(l.desc)}</small>
    </button>`).join('');
  const drawLevel = () => $$('.level-card', levelPick).forEach((b) => {
    b.classList.toggle('on', b.dataset.l === settings.level);
    b.setAttribute('aria-checked', b.dataset.l === settings.level);
  });
  levelPick.addEventListener('click', (e) => {
    const b = e.target.closest('.level-card');
    if (b) { settings.level = b.dataset.l; save(); drawLevel(); }
  });

  // ---------- editor prefs ----------
  const ed = settings.editor;
  const bind = (id, key, read) => {
    const el = $(id);
    if (el.type === 'checkbox') el.checked = ed[key]; else el.value = ed[key];
    el.addEventListener('change', () => { ed[key] = read(el); save(); });
    el.addEventListener('input', () => { if (el.type === 'range') $('#edFontOut').textContent = `(${el.value}px)`; });
  };
  bind('#edTheme', 'theme', (e) => e.value);
  bind('#edFont', 'fontSize', (e) => Number(e.value));
  bind('#edTab', 'tabSize', (e) => Number(e.value));
  bind('#edWrap', 'wordWrap', (e) => e.value);
  bind('#edMinimap', 'minimap', (e) => e.checked);
  bind('#edLigatures', 'ligatures', (e) => e.checked);
  bind('#edAutosave', 'autosave', (e) => e.checked);
  $('#edFontOut').textContent = `(${ed.fontSize}px)`;

  // ---------- data ----------
  $('#exportSettings').addEventListener('click', () => {
    downloadText('codemate-settings.json', JSON.stringify(settings, null, 2), 'application/json');
  });
  $('#importSettings').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      settings = { ...DEFAULT_SETTINGS, ...data, models: { ...DEFAULT_SETTINGS.models, ...(data.models || {}) }, editor: { ...DEFAULT_SETTINGS.editor, ...(data.editor || {}) } };
      Settings.save(settings);
      toast('Settings imported.', 'ok');
      setTimeout(() => location.reload(), 600);
    } catch {
      toast('That file is not valid settings JSON.', 'error');
    }
  });
  $('#wipeAll').addEventListener('click', async () => {
    if (await confirmBox('Delete all data?', 'This removes your files, history, settings and API keys from this browser. It cannot be undone.', 'Delete everything')) {
      Store.wipe();
      toast('All data deleted.', 'ok');
      setTimeout(() => location.reload(), 700);
    }
  });

  // ---------- side nav highlight ----------
  const links = $$('#setNav a[href^="#"]');
  const sections = links.map((a) => $(a.getAttribute('href')));
  const onScroll = () => {
    const y = window.scrollY + 140;
    let current = 0;
    sections.forEach((s, i) => { if (s && s.offsetTop <= y) current = i; });
    links.forEach((a, i) => a.classList.toggle('on', i === current));
  };
  window.addEventListener('scroll', onScroll, { passive: true });

  drawProvider();
  drawLevel();
}

main();
