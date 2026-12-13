// The two pictures on Results: views side by side, and who is still watching.
import { esc, n } from './ui.js';

const percent = (v) => `${Math.round(v * 100)}%`;

/** @param items [{ title, plays }] @param range { title, low, high } for a group that only has a lowest and highest */
export function bars(items, range) {
  const most = Math.max(...items.map((i) => i.plays), range?.high ?? 0, 1), part = (v) => (v / most).toFixed(4);
  return `<div class="bars">${items.map((i) => `<span>${esc(i.title)}</span><div class="bx" data-tip="${esc(i.title)}: ${n(i.plays)} views"><i style="--v:${part(i.plays)}"></i><b>${n(i.plays)}</b></div>`).join('')}
    ${range ? `<hr><span>${esc(range.title)}</span><div class="bx r" data-tip="Lowest ${n(range.low)} views, highest ${n(range.high)}"><i style="--from:${part(range.low)};--v:${part(range.high - range.low)}"></i><b>${n(range.low)} to ${n(range.high)} each</b></div>` : ''}</div>`;
}

const W = 560, H = 190, L = 44, R = 46, T = 12, B = 30;
/** @param curve parts of 1, from the start of the video to its end @param length seconds, if known */
export function stillWatching(curve, length, title) {
  const last = curve.length - 1, top = Math.max(1, ...curve), x = (i) => L + i / last * (W - L - R), y = (v) => T + (1 - v / top) * (H - T - B);
  const moment = (i) => (length ? `${Math.round(i / last * length * 10) / 10} s` : `${Math.round(i / last * 100)}% in`);
  const line = curve.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  const every = Math.max(1, Math.ceil(last / 10)), rows = curve.map((v, i) => [moment(i), percent(v), i]).filter(([, , i]) => i % every === 0 || i === last);
  return `<div class="plot"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Still watching ${esc(title)}: ${percent(curve[0])} at the start, ${percent(curve[last])} at the end" data-curve="${curve.join(' ')}" data-moments="${esc(curve.map((_, i) => moment(i)).join('|'))}">
      ${[0, 0.5, 1].map((v) => `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${percent(v)}</text>`).join('')}
      ${[0, 0.5, 1].map((p) => `<text x="${x(p * last)}" y="${H - 8}" text-anchor="${p === 0 ? 'start' : p === 1 ? 'end' : 'middle'}">${length ? `${Math.round(p * length)} s` : ['Start', 'Middle', 'End'][p * 2]}</text>`).join('')}
      <path class="area" d="${line}L${x(last)} ${y(0)}L${x(0)} ${y(0)}Z"/><path class="line" d="${line}"/><line class="hair" y1="${T}" y2="${H - B}" visibility="hidden"/>
      <circle cx="${x(last)}" cy="${y(curve[last])}" r="5"/><text class="t" x="${x(last) + 10}" y="${y(curve[last]) + 4}">${percent(curve[last])}</text></svg>
    <details><summary>Show as a table</summary><table><tr><th>Into the video</th><th>Still watching</th></tr>${rows.map(([when, v]) => `<tr><td>${when}</td><td>${v}</td></tr>`).join('')}</table></details></div>`;
}

// ---------- what shows under the mouse ----------
const tip = document.getElementById('tip');
let hair = null;
document.addEventListener('pointermove', (e) => {
  const svg = e.target.closest?.('.plot svg'), bar = e.target.closest?.('[data-tip]');
  hair?.setAttribute('visibility', 'hidden'); hair = null;
  let text = bar?.dataset.tip;
  if (svg) {
    const curve = svg.dataset.curve.split(' ').map(Number), box = svg.getBoundingClientRect(), last = curve.length - 1;
    const i = Math.max(0, Math.min(last, Math.round(((e.clientX - box.left) / box.width * W - L) / (W - L - R) * last))), x = L + i / last * (W - L - R);
    hair = svg.querySelector('.hair'); for (const side of ['x1', 'x2']) hair.setAttribute(side, x); hair.setAttribute('visibility', 'visible');
    text = `${percent(curve[i])} still watching, ${svg.dataset.moments.split('|')[i]}`;
  }
  tip.hidden = !text; if (!text) return;
  tip.textContent = text;
  tip.style.left = `${Math.max(8, Math.min(innerWidth - tip.offsetWidth - 8, e.clientX + 14))}px`; tip.style.top = `${Math.max(8, e.clientY - 38)}px`;
});
