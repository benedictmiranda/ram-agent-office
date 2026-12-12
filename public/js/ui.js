// Small shared pieces: safe text, painting without losing what the owner is typing, times, faces.
const SAFE = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (text) => String(text ?? '').replace(/[&<>"']/g, (c) => SAFE[c]);
export const $ = (css, root = document) => root.querySelector(css);

// ---------- painting ----------
const painted = new WeakMap();
const fields = (el) => [...el.querySelectorAll('[data-key]')];

/** Shows new HTML. Does nothing if it's the same; otherwise typed text, cursor and focus stay. */
export function paint(el, html) {
  if (painted.get(el) === html) return;
  const typed = fields(el).filter((f) => f.value !== f.defaultValue || f === document.activeElement)
    .map((f) => ({ key: f.dataset.key, value: f.value, changed: f.value !== f.defaultValue, focus: f === document.activeElement, range: f.type !== 'date' && f.selectionStart != null ? [f.selectionStart, f.selectionEnd] : null, top: f.scrollTop }));
  el.innerHTML = html;
  painted.set(el, html);
  for (const was of typed) {
    const f = fields(el).find((x) => x.dataset.key === was.key);
    if (!f) continue;
    if (was.changed) f.value = was.value;
    if (was.focus) { f.focus({ preventScroll: true }); if (was.range) f.setSelectionRange(...was.range); f.scrollTop = was.top; }
  }
}

/** Paints a list of [key, html] pieces, each on its own, so a change in one doesn't reload the others. */
export function paintList(el, items) {
  const old = new Map([...el.children].map((c) => [c.dataset.piece, c]));
  let at = el.firstElementChild;
  for (const [key, html] of items) {
    let piece = old.get(key);
    if (piece) old.delete(key); else { piece = document.createElement('section'); piece.dataset.piece = key; }
    paint(piece, html);
    if (piece === at) at = at.nextElementSibling; else el.insertBefore(piece, at);
  }
  for (const gone of old.values()) gone.remove();
}

// ---------- times ----------
const date = (day) => { const [y, m, d] = day.split('-').map(Number); return new Date(y, m - 1, d); };
const part = (d, options) => d.toLocaleDateString('en-US', options);
export const clock = (t) => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
export const shortDay = (day) => { const d = date(day); return `${part(d, { weekday: 'short' })} ${d.getDate()} ${part(d, { month: 'short' })}`; };
export const longDay = (day) => { const d = date(day); return `${part(d, { weekday: 'long' })}, ${d.getDate()} ${part(d, { month: 'long' })}`; };
export const when = (t, today) => { const d = new Date(t), two = (n) => String(n).padStart(2, '0'), day = `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; return day === today ? clock(t) : `${d.getDate()} ${part(d, { month: 'short' })}`; };
export const n = (v) => Number(v).toLocaleString('en');

// ---------- talking to the office ----------
let hide;
export function say(text) { const el = $('#say'); el.textContent = text; el.hidden = false; clearTimeout(hide); hide = setTimeout(() => { el.hidden = true; }, 5000); }

export async function send(name, input = {}) {
  try {
    const r = await fetch('/api/do', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, input }) });
    const out = await r.json();
    if (!out.ok) say(out.say ?? 'That did not work.');
    return !!out.ok;
  } catch { say("The office didn't answer. Is it open?"); return false; }
}

// ---------- people ----------
export const LOOKS = {
  manager: { skin: 3, hair: '#2a1d18', shirt: '#2d4688', style: 'short' },
  marketing: { skin: 0, hair: '#4a2b1d', shirt: '#e9574a', style: 'long' },
  prototypes: { skin: 1, hair: '#17131a', shirt: '#f2b632', style: 'phones' },
};
export const SKIN = ['#f2c9a5', '#dba276', '#b87b52', '#e8b48c'];
export const EMPTY = {
  shop: ['Shop', 'Would draft your Shopee and eBay listings and compare prices.'],
  scout: ['Scout', 'Would look for possible clients and parts suppliers.'],
  stock: ['Stock keeper', 'Would check the drawers and crates for parts that are running low.'],
  tester: ['Tester', 'Would check your public websites for broken or slow pages.'],
};
export const face = (id) => {
  const l = LOOKS[id]; if (!l) return '';
  return `<svg class="face" viewBox="0 0 42 42" aria-hidden="true"><rect width="42" height="42" fill="${l.shirt}" opacity=".22"/><ellipse cx="21" cy="43" rx="13" ry="10" fill="${l.shirt}"/><circle cx="21" cy="21" r="11.5" fill="${SKIN[l.skin]}"/><path d="M9 21a12 12 0 0 1 24 0c-3-5-6-6.500-12-6.500S12 16 9 21z" fill="${l.hair}"/><circle cx="17" cy="22.500" r="1.500" fill="#262c3a"/><circle cx="25" cy="22.500" r="1.500" fill="#262c3a"/></svg>`;
};
export const tagHTML = (a) => `<i>${a.state === 'needs' ? '!' : ''}</i>${esc(a.name)}<span>${esc(a.text)}</span>`;

// ---------- forms ----------
/** One text box with a button. What's typed goes to the office as `field`. */
export function ask({ act, id = '', field, label, button = 'Send', rows = 0, said = '', kind = '', value = '', extra = '' }) {
  const common = `name="${field}" data-key="${act}:${esc(id || 'new')}" aria-label="${esc(label)}" ${extra}`;
  return `<form class="ask ${kind}" data-do="${act}" data-id="${esc(id)}" data-said="${esc(said)}">${rows ? `<textarea ${common} rows="${rows}" placeholder="${esc(label)}">${esc(value)}</textarea>` : `<input ${common} value="${esc(value)}" placeholder="${esc(label)}" autocomplete="off">`}<button class="b go">${button}</button></form>`;
}
export const toggle = (on, act, agent, label) => `<button class="sw" role="switch" aria-checked="${!!on}" aria-label="${esc(label)}" data-do="${act}" data-agent="${agent}" data-on="${!on}"></button>`;
