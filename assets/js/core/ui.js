export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function toast(message, type = 'info', ms = 3200) {
  const root = $('#toasts');
  if (!root) return;
  const icons = { info: 'bi-info-circle-fill', ok: 'bi-check-circle-fill', error: 'bi-exclamation-triangle-fill' };
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<i class="bi ${icons[type] || icons.info}"></i><span>${esc(message)}</span>`;
  root.appendChild(el);
  setTimeout(() => {
    el.classList.add('out');
    setTimeout(() => el.remove(), 250);
  }, ms);
}

/**
 * Opens a modal. Returns { el, close }. `body` is an HTML string or Node.
 * buttons: [{ label, kind: 'primary'|'ghost'|'danger', onClick(close) }]
 */
export function modal({ title, body, buttons = [], wide = false, onClose } = {}) {
  const root = $('#modalRoot') || document.body;
  const back = document.createElement('div');
  back.className = 'modal-back';
  back.innerHTML = `
    <div class="modal${wide ? ' wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="modal-head"><h3>${esc(title)}</h3><button class="icon-btn sm" data-x aria-label="Close"><i class="bi bi-x-lg"></i></button></div>
      <div class="modal-body"></div>
      <div class="modal-foot"></div>
    </div>`;
  const bodyEl = $('.modal-body', back);
  if (typeof body === 'string') bodyEl.innerHTML = body; else if (body) bodyEl.appendChild(body);

  const close = () => {
    document.removeEventListener('keydown', onKey);
    back.classList.add('out');
    setTimeout(() => back.remove(), 160);
    onClose?.();
  };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);

  const foot = $('.modal-foot', back);
  if (!buttons.length) foot.remove();
  buttons.forEach((b) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `btn btn-${b.kind || 'ghost'}`;
    btn.textContent = b.label;
    btn.addEventListener('click', () => (b.onClick ? b.onClick(close) : close()));
    foot.appendChild(btn);
  });
  $('[data-x]', back).addEventListener('click', close);
  back.addEventListener('mousedown', (e) => { if (e.target === back) close(); });
  root.appendChild(back);
  return { el: back, close };
}

export function confirmBox(title, message, confirmLabel = 'Confirm', kind = 'danger') {
  return new Promise((resolve) => {
    let settled = false;
    const done = (v, close) => { settled = true; close(); resolve(v); };
    modal({
      title,
      body: `<p>${esc(message)}</p>`,
      buttons: [
        { label: 'Cancel', kind: 'ghost', onClick: (c) => done(false, c) },
        { label: confirmLabel, kind, onClick: (c) => done(true, c) },
      ],
      onClose: () => { if (!settled) resolve(false); },
    });
  });
}

/** Very small, safe markdown renderer for AI answers (escapes first). */
export function markdown(text) {
  const blocks = [];
  let html = esc(text).replace(/```([\w+#-]*)\n([\s\S]*?)```/g, (_, lang, code) => {
    blocks.push(`<pre class="md-code"><code>${code.replace(/\n$/, '')}</code></pre>`);
    return `\u0000${blocks.length - 1}\u0000`;
  });
  html = html
    .replace(/`([^`\n]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
    .replace(/^### (.+)$/gm, '<h5>$1</h5>')
    .replace(/^## (.+)$/gm, '<h4>$1</h4>')
    .replace(/^# (.+)$/gm, '<h4>$1</h4>');
  html = html.replace(/(?:^|\n)((?:[-*] .+(?:\n|$))+)/g, (_, list) =>
    `<ul>${list.trim().split('\n').map((l) => `<li>${l.replace(/^[-*] /, '')}</li>`).join('')}</ul>`);
  html = html.replace(/(?:^|\n)((?:\d+\. .+(?:\n|$))+)/g, (_, list) =>
    `<ol>${list.trim().split('\n').map((l) => `<li>${l.replace(/^\d+\. /, '')}</li>`).join('')}</ol>`);
  html = html.split(/\n{2,}/).map((p) => (/^\s*<(h4|h5|ul|ol|pre)|^\u0000/.test(p) ? p : `<p>${p.replace(/\n/g, '<br>')}</p>`)).join('');
  return html.replace(/\u0000(\d+)\u0000/g, (_, i) => blocks[Number(i)]);
}

export function debounce(fn, ms) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}

export function downloadText(filename, text, type = 'text/plain') {
  const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }));
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function providerBadge(config, id) {
  const p = config.providers[id];
  return `<img src="${esc(p.logo)}" alt="" width="18" height="18"> ${esc(p.short)}`;
}
