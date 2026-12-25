// Runs inside the prototype page: performs the steps in the address, then writes every visible element's box and style.
const capture = async () => {
  const job = JSON.parse(decodeURIComponent(location.hash.slice(1))), log = [], w = (ms) => new Promise((r) => setTimeout(r, ms));
  const all = (s) => [...document.querySelectorAll(s)].filter((e) => e.getClientRects().length && !e.closest('x-dc'));
  const named = (l, t) => l.find((b) => b.getAttribute('aria-label') === t || b.textContent.trim() === t) || l.find((b) => b.textContent.trim().startsWith(t));
  const until = async (f) => { for (let i = 0; i < 60; i++) { const v = f(); if (v) return v; await w(50); } return null; };
  await until(() => all('nav button').length > 10);
  for (const s of job.steps || []) {
    const [kind, ...r] = s.split(':'), v = r.join(':');
    if (kind === 'wait') await w(Number(v));
    else if (kind === 'key') { const p = v.split('+'); (document.activeElement === document.body ? all('nav button')[0] : document.activeElement).dispatchEvent(new KeyboardEvent('keydown', { key: p[p.length - 1], ctrlKey: p.includes('Ctrl'), altKey: p.includes('Alt'), bubbles: true, cancelable: true })); }
    else if (kind === 'type') { const [l, x] = v.split('='), el = await until(() => l === 'textarea' ? all('textarea')[0] : all('input').find((e) => e.getAttribute('aria-label') === l)); if (!el) { log.push('missing ' + s); continue; } el.focus(); Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set.call(el, x); if (el.type !== 'range') el.setSelectionRange(x.length, x.length); el.dispatchEvent(new InputEvent('input', { bubbles: true })); }
    else { const el = await until(() => named(all(kind === 'nav' ? 'nav[aria-label="Workflow"] button' : kind === 'main' ? 'main button' : 'button,label'), v)); if (!el) { log.push('missing ' + s); continue; } if (kind === 'hover') el.dispatchEvent(new MouseEvent('mouseover', { bubbles: true })); else el.click(); }
    await w(250);
  }
  if (document.activeElement && !(job.steps || []).some((s) => /^(type|key)/.test(s))) document.activeElement.blur();
  await document.fonts.ready; await w(300); document.querySelectorAll('html,body').forEach((e) => { e.scrollTop = 0; });
  const none = (v) => !v || v === 'none' || v === 'rgba(0, 0, 0, 0)' || v === '0px', rows = [];
  all('body *').forEach((e) => {
    if (e.closest('svg') && e.tagName !== 'svg') return;
    const c = getComputedStyle(e), b = e.getBoundingClientRect(), text = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).filter(Boolean).join(' ') || e.value || '';
    const edge = ['Top', 'Right', 'Bottom', 'Left'].map((k) => (none(c['border' + k + 'Width']) || none(c['border' + k + 'Color']) ? 0 : c['border' + k + 'Width'] + ' ' + c['border' + k + 'Color'])), o = { el: e.tagName.toLowerCase(), box: [b.x, b.y, b.width, b.height].map((n) => Math.round(n * 10) / 10) };
    if (c.visibility === 'hidden' || b.width < 1 || b.height < 1) return;
    if (!(text || e.tagName === 'svg' || /BUTTON|INPUT|TEXTAREA/.test(e.tagName) || !none(c.backgroundColor) || !none(c.backgroundImage) || edge.some(Boolean))) return;
    if (e.getAttribute('aria-label')) o.name = e.getAttribute('aria-label'); if (text) Object.assign(o, { text: String(text).slice(0, 160), font: c.fontSize + '/' + c.lineHeight + ' ' + c.fontWeight + ' ' + c.fontFamily.split(',')[0].replace(/"/g, ''), color: c.color });
    if (e.tagName === 'svg') { o.color = c.stroke; o.path = (e.querySelector('path') || { getAttribute: () => '' }).getAttribute('d'); }
    if (!none(c.backgroundColor)) o.bg = c.backgroundColor; if (!none(c.backgroundImage)) o.bgImage = c.backgroundImage; if (edge.some(Boolean)) o.border = edge.every((x) => x === edge[0]) ? edge[0] : edge; if (!none(c.borderRadius)) o.radius = c.borderRadius; if (!none(c.boxShadow)) o.shadow = c.boxShadow; if (!none(c.padding)) o.pad = c.padding; if (c.opacity !== '1') o.opacity = c.opacity;
    rows.push(JSON.stringify(o));
  });
  const p = document.createElement('script'); p.type = 'text/plain'; p.id = 'out'; p.textContent = JSON.stringify({ log, rows }).replace(/</g, '\\u003c'); document.body.appendChild(p);
};
capture();
