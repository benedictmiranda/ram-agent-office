// Runs the page: gets the live picture of the office, draws it, and sends what the owner presses.
import { PAGES } from './pages.js';
import { panel } from './panel.js';
import { $, esc, paint, paintList, say, send, tagHTML, when } from './ui.js';

const ui = { page: 'office', who: null, asking: new Set(), onBattery: false };
let view = null, office = null;
const main = $('main'), aside = $('aside'), whole = $('#whole');
aside.innerHTML = '<div class="who"></div><div class="scroll"></div><form class="give" data-do="job.add"></form>';
main.innerHTML = '<header></header><div id="cards"></div>';

// ---------- drawing ----------
const bar = (name, w) => `<span>${name}</span>${w?.pct != null ? `<u class="${w.pct >= 100 ? 'full' : ''}" style="--v:${Math.min(100, w.pct)}%"></u><b>${w.pct}%</b>` : `<u style="--v:0%"></u><span>${w?.cleared ? 'cleared' : 'not read yet'}</span>`}`;

function side() {
  const { count, usage, lastJobs, today } = view, saving = Object.values(view.agents).find((a) => a.state === 'saving');
  $('#need').textContent = count ? `${count} thing${count > 1 ? 's need' : ' needs'} your answer` : 'Nothing needs you right now';
  $('#need').classList.toggle('ok', !count);
  const badge = $('#side nav em'); badge.hidden = !count; badge.textContent = count;
  document.title = `${count ? `(${count}) ` : ''}RAM Agent Office`;
  paint($('#low'), `${ui.onBattery ? '<p class="battery">On battery. Plug in the laptop so night work can run.</p>' : ''}<h2>Claude plan used</h2><div class="use">${bar('5 hours', usage.five)}${bar('Week', usage.week)}</div>${saving ? `<p>${esc(saving.text.replace('Waiting', 'Jobs wait'))}, to leave the rest for you.</p>` : usage.readAt ? `<p>Read ${/M$/.test(when(usage.readAt, today)) ? 'at' : 'on'} ${when(usage.readAt, today)}</p>` : ''}
    ${lastJobs.length ? `<h2>Last jobs</h2><ul class="jobs">${lastJobs.map((j) => `<li class="${j.state === 'done' ? '' : 'bad'}" title="${esc(j.error ?? j.label)}"><span><b>${esc(j.label)}</b></span><small>${j.state === 'retrying' ? 'trying again' : j.state === 'stuck' ? 'stuck' : when(j.at, today)}</small></li>`).join('')}</ul>` : ''}`);
  document.querySelectorAll('#side [data-go]').forEach((b) => { if (b.dataset.go === ui.page) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
}

function draw() {
  if (!view) return;
  side();
  main.hidden = ui.page === 'office';
  if (!main.hidden) { const { head, cards } = PAGES[ui.page](view, ui); paint($('header', main), head); main.dataset.page = ui.page; paintList($('#cards'), cards); }
  if (ui.who) {
    const p = panel(ui.who, view, ui), foot = $('.give', aside);
    aside.setAttribute('aria-label', view.agents[ui.who]?.name ?? 'Empty desk');
    paint($('.who', aside), p.head); paintList($('.scroll', aside), p.body); foot.dataset.agent = ui.who; foot.hidden = !p.foot; paint(foot, p.foot);
  }
  if (office) office.update(view.agents, view.now); else paint($('#plain'), Object.values(view.agents).map((a) => `<button class="tag ${a.state}" data-who="${a.id}">${tagHTML(a)}</button>`).join(''));
}

// ---------- moving around ----------
export function go(page) {
  ui.page = page; ui.asking.clear();
  if (page !== 'office') { openPanel(null); main.scrollTop = 0; }
  office?.setActive(page === 'office');
  history.replaceState(null, '', page === 'office' ? '/' : `#${page}`);
  draw();
  if (page !== 'office') main.focus({ preventScroll: true });
}
export function openPanel(id) {
  if (id && ui.page !== 'office') { ui.who = id; go('office'); }
  if (ui.who !== id) $('.scroll', aside).scrollTop = 0;
  ui.who = id; ui.asking.clear();
  aside.classList.toggle('shut', !id); whole.hidden = !id;
  office?.open(id);
  draw();
  const report = view?.reports.at(-1);
  if (id === 'manager' && report && !report.opened) send('report.open', { id: report.id });
}

// ---------- pressing things ----------
const input = (el) => { const { id, by, agent, on, same } = el.dataset; return { ...(id && { id }), ...(by && { by: Number(by) }), ...(agent && { agent }), ...(on && { on: on === 'true' }), ...(same && { same: same === 'true' }) }; };
const field = (key) => document.querySelector(`[data-key="${CSS.escape(key)}"]`);

const ACTS = {
  close: () => openPanel(null),
  more: (b) => step(b, 1), less: (b) => step(b, -1),
  async savefacts() { if (await send('facts.save', { text: field('facts.save:text').value })) say('Saved.'); },
  async approve() { if (await send('facts.save', { text: field('facts.save:text').value }) && await send('facts.approve')) { go('foryou'); say('Good. Night work starts tonight at 1:00 AM, if the laptop is on.'); } },
};
function step(b, by) {
  const key = b.dataset.set, { settings: s } = view;
  send('settings.set', { [key]: key === 'nightly' ? s.nightly + by : s.limits[key] + by * 10 });
}

document.addEventListener('click', async (e) => {
  const t = e.target.closest('[data-who],[data-go],[data-act],[data-ask],[data-copy],button[data-do]');
  if (!t) return;
  const d = t.dataset;
  if (d.who) return openPanel(d.who);
  if (d.go) return go(d.go);
  if (d.act) return ACTS[d.act]?.(t);
  if (d.ask) {
    if (ui.asking.has(d.ask)) ui.asking.delete(d.ask); else ui.asking.add(d.ask);
    const home = t.closest('section'); draw(); $('form.ask [data-key]', home)?.focus(); return;
  }
  if (d.copy) {
    const draft = view.drafts.find((x) => x.id === d.copy);
    try { await navigator.clipboard.writeText(draft.text); say('Copied. Now paste it on your Facebook page.'); } catch { say('Copying did not work. Select the text and press Ctrl+C.'); }
    return;
  }
  t.disabled = true; await send(d.do, input(t)); t.disabled = false;
});

document.addEventListener('submit', async (e) => {
  const form = e.target; e.preventDefault();
  if (!form.dataset.do) return;
  const keys = [...form.querySelectorAll('[data-key]')].map((f) => f.dataset.key), button = $('button', form);
  button.disabled = true;
  const ok = await send(form.dataset.do, { ...input(form), ...Object.fromEntries(new FormData(form)) });
  button.disabled = false;
  if (!ok) return;
  for (const key of keys) { const f = field(key); if (f) f.value = f.defaultValue; }
  ui.asking.clear(); draw();
  if (form.dataset.said) say(form.dataset.said);
});

whole.addEventListener('click', () => { openPanel(null); office?.whole(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && ui.who) openPanel(null); });

// ---------- the 3D office ----------
// The page works without it: until it's ready, or if this laptop can't draw it, the agents are a plain list.
import('./office/office.js').then(({ createOffice }) => {
  office = createOffice($('#stage'), { onOpen: openPanel, onMove() { whole.hidden = false; } });
  paint($('#plain'), ''); $('#plain').hidden = true;
  office.setActive(ui.page === 'office'); if (ui.who) office.open(ui.who);
  draw();
}).catch((e) => { office = null; console.info('No 3D office on this laptop:', e.message); });

// ---------- battery ----------
// Only some browsers can tell. The others never show the notice.
navigator.getBattery?.().then((battery) => {
  const look = () => { ui.onBattery = !battery.charging; if (view) side(); };
  battery.addEventListener('chargingchange', look); look();
}).catch(() => {});

// ---------- live ----------
// Only a tab you can see stays connected. Browsers allow six connections to one address, so a few forgotten tabs
// would block the one in front. A hidden tab looks once a minute, for the number in its title.
let live = null, lost = null, later = null;
const rest = () => { live?.close(); live = null; clearTimeout(later); later = setTimeout(listen, 60e3); };
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (view) rest(); } else if (!live) listen(); });

function listen() {
  clearTimeout(later); live?.close();
  live = new EventSource('/api/live');
  live.onmessage = (e) => {
    clearTimeout(lost); lost = null; $('#closed').hidden = true;
    const first = !view; view = JSON.parse(e.data);
    if (first && PAGES[location.hash.slice(1)]) go(location.hash.slice(1)); else draw();
    document.body.dataset.ready = '1';
    if (document.hidden) rest();
  };
  live.onerror = () => {
    lost ??= setTimeout(() => { $('#closed').hidden = false; }, 1500);
    if (live?.readyState === EventSource.CLOSED) later = setTimeout(listen, 3000); // the browser gave up, so keep asking
  };
}
listen();
