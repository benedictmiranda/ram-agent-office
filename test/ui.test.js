// Drives the real page in a hidden browser, against a real office with made-up records and no Claude.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { openBrowser } from '../server/browser.js';
import { startOffice } from '../server/main.js';
import { PASTED, fakeFacebook } from './fake-facebook.js';
import { at, draft, tempDir } from './helpers.js';

let browser;
before(async () => { browser = await openBrowser({ graphics: true }); });
after(() => browser.close());

const held = () => { let go; const p = new Promise((_, no) => { go = no; }); p.catch(() => {}); return { claude: { run: () => p, stop() { go(Object.assign(new Error('stopped'), { kind: 'stopped' })); } } }; };
/** Opens the page on a fresh office. `$`-style helpers run in the page. */
async function open(t, change = () => {}, { clock = '2026-12-12 10:20', width = 1440, height = 900, hash = '', three = false, fetch, before = '' } = {}) {
  const dir = tempDir(), time = { now: at(clock) };
  const o = await startOffice({ port: 0, dataDir: path.join(dir, 'data'), workDir: path.join(dir, 'work'), claude: held().claude, now: () => time.now, open() {}, fetch, startupDir: path.join(dir, 'startup') });
  mkdirSync(path.join(dir, 'startup'));
  o.store.update((d) => {
    const stamp = at('2026-12-12 00:00').toISOString(); d.settings.factsApproved = stamp;
    for (const a of ['marketing', 'prototypes', 'manager']) d.routines[a] = at('2026-12-12 09:00').toISOString();
    d.usage = { five: { pct: 99, resetsAt: at('2026-12-12 15:00').toISOString() }, week: { pct: 35, resetsAt: at('2026-12-15 09:00').toISOString() }, readAt: stamp }; // full, so no job starts during a test
    change(d);
  });
  const page = await browser.page({ width, height });
  t.after(async () => { await page.close().catch(() => {}); await o.close(); });
  // Drawing in 3D without a graphics chip is slow, so only the tests about it do.
  if (!three) await page.call('Page.addScriptToEvaluateOnNewDocument', { source: 'HTMLCanvasElement.prototype.getContext = () => null;' });
  if (before) await page.call('Page.addScriptToEvaluateOnNewDocument', { source: before });
  assert.ok(await page.goto(o.url + hash)); await until(page, 'document.body.dataset.ready');
  return {
    ...o, page, time, dir,
    text: (css) => page.eval(`document.querySelector(${JSON.stringify(css)})?.innerText ?? null`),
    click: (css) => page.eval(`(() => { const e = document.querySelector(${JSON.stringify(css)}); if (!e) throw new Error('not there: ' + ${JSON.stringify(css)}); e.click(); })()`),
    until: (js, ms) => until(page, js, ms),
    fill: (css, value) => page.eval(`(() => { const e = document.querySelector(${JSON.stringify(css)}); e.focus(); e.value = ${JSON.stringify(value)}; e.dispatchEvent(new Event('input', { bubbles: true })); })()`),
  };
}
async function until(page, js, ms = 8000) {
  for (let i = 0; i < ms / 50; i++) { if (await page.eval(`!!(${js})`)) return; await new Promise((r) => setTimeout(r, 50)); }
  throw new Error(`Never happened: ${js}\n${await page.eval('document.body.innerText.slice(0, 1500)')}\n${page.errors.join('\n')}`);
}
const has = (css, words) => `document.querySelector(${JSON.stringify(css)})?.innerText.includes(${JSON.stringify(words)})`;
const waiting = (d) => { d.drafts.push(draft({ topicId: d.topics[0].id, title: d.topics[0].title })); };

test('text with tags, quotes, pesos and emoji shows exactly as written', async (t) => {
  const odd = '<b>Para</b> sa "bukid" ni Niño: ₱1,500 🌱 <img src=x onerror="document.body.dataset.hacked=1">';
  const o = await open(t, (d) => { d.topics[0].title = odd; d.drafts.push(draft({ topicId: d.topics[0].id, title: odd, text: odd })); });
  await o.click('[data-go=foryou]'); await o.until(has('main', odd));
  await o.click('[data-go=plan]'); await o.until(has('main', odd));
  assert.equal(await o.page.eval('document.body.dataset.hacked ?? null'), null);
});

test('yes on a draft changes For you, the menu and the Plan', async (t) => {
  const o = await open(t, waiting);
  assert.match(await o.text('#need'), /1 thing needs your answer/);
  await o.click('[data-go=foryou]'); await o.until(has('main', 'Tumataas ang tubig'));
  await o.click('main [data-do="draft.yes"]'); await o.until(has('#need', 'Nothing needs you'));
  await o.until(has('main', 'Ready to post'));
  await o.click('[data-go=plan]'); await o.until(has('main', 'Ready to post'));
});

test('what the owner is typing survives a live update, cursor and all', async (t) => {
  const o = await open(t, (d) => { waiting(d); d.questions.push({ id: 'q1', agent: 'marketing', ref: 'draft-1', text: 'Ilang watts?', answer: null, at: '' }); });
  await o.click('[data-go=foryou]'); await o.until(has('main', 'Ilang watts?'));
  await o.fill('[data-key="question.answer:q1"]', '200 wat'); await o.page.eval(`document.activeElement.setSelectionRange(3, 3)`);
  o.store.update((d) => { d.questions[0].text = 'Ilang watts ang humidifier?'; d.drafts.push(draft({ id: 'draft-2', title: 'New one' })); });
  await o.until(has('main', 'Ilang watts ang humidifier?'));
  assert.deepEqual(await o.page.eval(`[document.activeElement.dataset.key, document.activeElement.value, document.activeElement.selectionStart]`), ['question.answer:q1', '200 wat', 3]);
  await o.page.type('!'); await o.page.eval(`document.activeElement.form.requestSubmit()`);
  await o.until(`!document.querySelector('[data-key="question.answer:q1"]')`);
  assert.equal(o.store.data.questions[0].answer, '200! wat');
});

test('asking for a change needs words, then Marketing has it next', async (t) => {
  const o = await open(t, waiting);
  await o.click('[data-go=foryou]'); await o.until(has('main', 'Ask for a change')); await o.click('main [data-ask="change:draft-1"]');
  await o.until(`document.querySelector('[data-key="draft.change:draft-1"]')`);
  await o.page.eval(`document.querySelector('[data-key="draft.change:draft-1"]').form.requestSubmit()`); await o.until(has('#say', 'Write what should change first'));
  await o.fill('[data-key="draft.change:draft-1"]', 'Mas maikli'); await o.page.eval(`document.activeElement.form.requestSubmit()`);
  await o.until(has('#say', 'Marketing')); assert.equal(o.store.data.jobs[0].text, 'Mas maikli');
});

test('"I posted it" offers today, and Copy gives the text with its line breaks', async (t) => {
  const o = await open(t, (d) => { waiting(d); d.drafts[0].state = 'ready'; });
  await o.page.eval(`navigator.clipboard.writeText = async (x) => { window.copied = x; }`);
  await o.click('[data-go=foryou]'); await o.until(has('main', 'Ready to post'));
  await o.click('main [data-copy="draft-1"]'); await o.until('window.copied'); assert.equal(await o.page.eval('window.copied'), 'Gabi na.\n\nTumataas ang tubig.');
  await o.click('main [data-ask="posted:draft-1"]'); await o.until(`document.querySelector('main input[type=date]')`);
  assert.equal(await o.page.eval(`document.querySelector('main input[type=date]').value`), '2026-12-12');
  await o.page.eval(`document.querySelector('main input[type=date]').form.requestSubmit()`);
  await o.until(`!document.querySelector('main [data-copy]')`); assert.equal(o.store.data.drafts[0].postedOn, '2026-12-12');
});

test('the Plan: add an idea, and see its day', async (t) => {
  const o = await open(t);
  await o.click('[data-go=plan]'); await o.until(has('main', 'Mon 14 Dec'));
  await o.fill('[data-key="topic.add:new"]', 'CCTV sa tindahan'); await o.page.eval(`document.activeElement.form.requestSubmit()`);
  await o.until(has('main', 'CCTV sa tindahan')); await o.until(`document.querySelector('[data-key="topic.add:new"]').value === ''`);
});

test('the fact sheet can be corrected and approved, and night work waits for it', async (t) => {
  const o = await open(t, (d) => { d.settings.factsApproved = null; });
  await o.click('[data-go=foryou]'); await o.until(has('main', 'fact sheet')); await o.click('main [data-go=facts]');
  await o.until(`document.querySelector('[data-key="facts.save:text"]')?.value.includes('Talavera')`);
  await o.fill('[data-key="facts.save:text"]', 'RAM e-Solutions sa Talavera. Presyo: ₱1,500'); await o.click('[data-act=approve]');
  await o.until(has('#need', 'Nothing needs you'));
  assert.equal(o.store.facts(), 'RAM e-Solutions sa Talavera. Presyo: ₱1,500'); assert.ok(o.store.data.settings.factsApproved);
});

test('each agent has a panel: the report, limits, jobs and prototypes', async (t) => {
  const o = await open(t, (d) => {
    d.reports.push({ id: 'r1', day: '2026-12-12', at: at('2026-12-12 06:00').toISOString(), opened: false, summary: 'One post is waiting.', needs: [], done: [{ text: 'Marketing: Drafted a post: AquaLert', at: at('2026-12-12 01:10').toISOString() }], stuck: [], tonight: ['Prototypes: Wi-Fi checker'], tokens: 28000 });
    Object.assign(d.ideas[0], { state: 'current', version: 0, steps: [{ title: 'First screen', done: true, note: 'x' }, { title: 'Count the points', done: false, note: null }, { title: 'Result', done: false, note: null }] });
  });
  await o.click('[data-who=manager]'); await o.until(has('aside', 'One post is waiting.'));
  for (const words of ['Saturday, 12 December', 'Drafted a post: AquaLert', '1:10 AM', '28,000']) assert.ok((await o.text('aside')).includes(words), words);
  await o.until(`true`); assert.equal(o.store.data.reports[0].opened, true);
  await o.click('aside [data-act=more]'); await o.until(`document.querySelector('aside output').textContent === '4'`); assert.equal(o.store.data.settings.nightly, 4);
  await o.click('aside [data-act=close]'); await o.click('[data-who=prototypes]'); await o.until(has('aside', 'Count the points'));
  await o.fill('[data-key="job.add:prototypes"]', 'Gawing asul'); await o.page.eval(`document.activeElement.form.requestSubmit()`);
  await o.until(has('aside', 'Gawing asul')); assert.equal(o.store.data.jobs[0].agent, 'prototypes');
  await o.click('aside [data-act=close]'); await o.click('[data-who=marketing]'); await o.until(`document.querySelector('aside [role=switch]')`);
  await o.click('aside [role=switch]'); await o.until(`document.querySelector('aside [role=switch]').getAttribute('aria-checked') === 'false'`); assert.equal(o.store.data.settings.routines.marketing, false);
});

test('a stuck job says why, and can be tried again', async (t) => {
  const o = await open(t, (d) => { d.jobs.push({ id: 'j1', agent: 'marketing', kind: 'task', title: 'Five hooks', text: 'x', ref: null, state: 'stuck', tries: 2, error: 'Sign in to Claude Code again, then press Try again.', createdAt: '', endedAt: at('2026-12-12 09:00').toISOString() }); });
  await o.click('[data-go=foryou]'); await o.until(has('main', 'Sign in to Claude Code again')); await o.click('main [data-do="job.retry"]');
  await o.until(has('#need', 'Nothing needs you')); assert.equal(o.store.data.jobs[0].state, 'waiting');
});

test('when the office closes, the page says so instead of showing old news', async (t) => {
  const o = await open(t, waiting);
  await o.close(); await o.until(has('#closed', 'The office is closed')); assert.match(await o.text('#closed'), /Start office/);
});

test('the page has no errors, and asks for nothing from outside', async (t) => {
  const o = await open(t, waiting, { three: true });
  for (const p of ['foryou', 'results', 'plan', 'office']) { await o.click(`[data-go=${p}]`); await new Promise((r) => setTimeout(r, 120)); }
  assert.deepEqual(o.page.errors, []);
});

// ---------- Facebook ----------
const posted = (more = {}) => (d) => { d.drafts.push(draft({ id: 'p1', topicId: d.topics[0].id, title: d.topics[0].title, state: 'posted', postedOn: '2026-12-09', ...more })); };

test('connecting Facebook: the guide, the key, "is this your page", and disconnecting', async (t) => {
  const fb = fakeFacebook(), o = await open(t, () => {}, { fetch: fb.fetch, hash: '#connect' });
  for (const p of ['pages_show_list', 'pages_read_engagement', 'read_insights', 'pages_manage_engagement']) assert.match(await o.text('main'), new RegExp(p));
  assert.equal(await o.page.eval(`document.querySelector('[name=key]').type`), 'password');
  await o.fill('[name=key]', 'EAAwrong000000000000000000000000000000000'); await o.click('[data-do="facebook.connect"] button'); await o.until(has('#say', "doesn't accept that key"));
  await o.fill('[name=key]', PASTED); await o.click('[data-do="facebook.connect"] button'); await o.until(has('main', 'is this your page?'));
  assert.ok(!(await o.page.eval('document.documentElement.outerHTML + [...document.querySelectorAll("input")].map((i) => i.value).join()')).includes(PASTED));
  await o.click('[data-go=foryou]'); await o.until(has('main', 'RAM e-Solutions')); await o.click('[data-do="facebook.confirm"]'); await o.until(has('#need', 'Nothing needs you'));
  await o.page.eval(`location.hash = 'connect'; location.reload()`); await o.until(has('main', 'Connected to RAM e-Solutions'));
  await o.click('[data-do="facebook.disconnect"]'); await o.until("document.querySelector('[name=key]')"); assert.equal(o.store.data.facebook.state, 'off');
});

test('an expired key leads back to the guide', async (t) => {
  const o = await open(t, (d) => { Object.assign(d.facebook, { state: 'expired', page: { id: '100', name: 'RAM e-Solutions' }, why: 'The key ran out, or Facebook cancelled it.' }); }, { hash: '#foryou' });
  await o.until(has('main', 'The key ran out')); await o.click('main [data-go=connect]'); await o.until("document.querySelector('[name=key]')");
});

test('an unsure post is settled with one press', async (t) => {
  const o = await open(t, (d) => {
    d.drafts.push(draft({ id: 'p1', title: 'AquaLert', state: 'ready' })); d.facebook.unsure.push({ postId: '9', text: 'Gabi na <b>po</b>', postedOn: '2026-12-11', draftId: 'p1' });
    d.facebook.posts.push({ id: '9', kind: 'reel', text: 'Gabi na <b>po</b>', at: at('2026-12-11 18:00').toISOString(), length: 20, draftId: null, not: [], checked: false });
  }, { hash: '#foryou' });
  await o.until(has('main', 'Gabi na <b>po</b>')); await o.click('[data-do="match.answer"][data-same=true]');
  await o.until("document.querySelector('[data-do=\"match.answer\"]') === null"); assert.deepEqual([o.store.data.drafts[0].state, o.store.data.drafts[0].postId], ['posted', '9']);
});

test('without Facebook, the numbers can be typed in or skipped', async (t) => {
  const o = await open(t, (d) => { posted()(d); posted({ id: 'p2' })(d); }, { hash: '#foryou' });
  await o.until("document.querySelectorAll('form[data-do=\"result.type\"]').length === 2");
  const first = 'form[data-do="result.type"][data-id=p1]';
  await o.fill(`${first} [name=plays]`, '4.3K'); o.store.update((d) => { d.usage.readAt = at('2026-12-12 10:21').toISOString(); }); await new Promise((r) => setTimeout(r, 200));
  await o.fill(`${first} [name=shares]`, '12'); await o.click(`${first} button.go`);
  await o.until("document.querySelectorAll('form[data-do=\"result.type\"]').length === 1");
  assert.deepEqual([o.store.data.results[0].numbers.plays, o.store.data.results[0].numbers.shares, o.store.data.results[0].numbers.follows], [4300, 12, null]);
  await o.click('[data-do="result.skip"]'); await o.until(has('#need', 'Nothing needs you'));
});

test('the Manager has a switch for opening the office with Windows, off until pressed', async (t) => {
  const o = await open(t), files = () => readdirSync(path.join(o.dir, 'startup')), sw = 'aside [data-do="windows.set"]', is = (on) => `document.querySelector('${sw}')?.getAttribute('aria-checked') === '${on}'`;
  await o.click('[data-who=manager]'); await o.until(is(false)); assert.deepEqual(files(), []);
  await o.click(sw); await o.until(is(true)); assert.deepEqual(files(), ['RAM Agent Office.cmd']);
  await o.click(sw); await o.until(is(false)); assert.deepEqual(files(), []);
});

test('on battery the menu says so, and stops saying it when plugged in', async (t) => {
  const o = await open(t, () => {}, { before: "{ const b = new EventTarget(); b.charging = true; window.plug = (v) => { b.charging = v; b.dispatchEvent(new Event('chargingchange')); }; Navigator.prototype.getBattery = async () => b; }" });
  assert.ok(!/battery/i.test(await o.text('#side')));
  await o.page.eval('plug(false)'); await o.until(has('#low', 'On battery')); await o.page.eval('plug(true)'); await o.until(`!(${has('#low', 'On battery')})`);
});

test('a question can be skipped', async (t) => {
  const o = await open(t, (d) => { waiting(d); d.questions.push({ id: 'q1', agent: 'marketing', ref: 'draft-1', text: 'Ilang watts?', answer: null, at: '' }); }, { hash: '#foryou' });
  await o.click('[data-do="question.skip"]'); await o.until(`!document.querySelector('[data-key="question.answer:q1"]')`);
  assert.equal(o.store.data.jobs.length, 0); assert.match(await o.text('#need'), /1 thing needs/);
});

test('many open tabs never block the one in front', async (t) => {
  const o = await open(t), hidden = "Object.defineProperty(Document.prototype, 'hidden', { configurable: true, get: () => !window.front }); HTMLCanvasElement.prototype.getContext = () => null;", tabs = [];
  t.after(() => Promise.all(tabs.map((p) => p.close().catch(() => {}))));
  for (let i = 0; i < 6; i++) { const p = await browser.page(); tabs.push(p); await p.call('Page.addScriptToEvaluateOnNewDocument', { source: hidden }); await p.goto(o.url, 3000); await until(p, 'document.body.dataset.ready'); }
  await o.page.call('Page.bringToFront'); await o.click('[data-go=plan]'); await o.fill('[name=title]', 'Bagong idea'); await o.click('form[data-do="topic.add"] button'); await o.until(has('#cards', 'Bagong idea'));
  const last = tabs[5]; await last.eval("window.front = true; document.dispatchEvent(new Event('visibilitychange')); document.querySelector('[data-go=plan]').click()"); await until(last, has('#cards', 'Bagong idea'));
});

// ---------- Results ----------
const checked = (more = {}) => ({ id: 'r1', draftId: null, postId: '1', title: 'RFID <b>demo</b>', postedOn: '2026-12-07', checkedOn: '2026-12-12', source: 'facebook', note: 'Four in ten left early.', noNumbers: false,
  numbers: { plays: 2140, watch: 9.4, follows: null, shares: 14, comments: 0, curve: [1, 0.8, 0.6, 0.5, 0.41], length: 20 }, ...more });

test('Results: the first reel views show with their date, and nothing pretends to be checked', async (t) => {
  const o = await open(t, () => {}, { hash: '#results' }), text = await o.text('main');
  assert.match(text, /6 December/); assert.match(text, /Smart drying rack app\s+4,300/); assert.match(text, /141 to 359/); assert.match(text, /No post has been checked yet/);
  await o.click('main [data-go=connect]'); await o.until(has('main', 'Connect Facebook'));
});

test('Results: a checked post shows its numbers, its real age, the graph and the note', async (t) => {
  const o = await open(t, (d) => { d.results.push(checked()); }, { hash: '#results' }), text = await o.text('#cards');
  assert.match(text, /RFID <b>demo<\/b>/); assert.match(text, /Checked after 5 days/); assert.match(text, /Views\s+2,140/); assert.match(text, /Average watch\s+9\.4 s/); assert.match(text, /Comments\s+0/);
  assert.match(text, /New followers\s+not available/); assert.match(text, /Four in ten left early/); assert.match(text, /41%/);
  assert.equal(await o.page.eval("document.querySelectorAll('.plot path.line').length"), 1);
  await o.page.eval("document.querySelector('.card details').open = true"); assert.match(await o.text('.card details table'), /0 s\s+100%[\s\S]*10 s\s+60%[\s\S]*20 s\s+41%/);
  await o.page.eval(`(() => { const r = document.querySelector('.plot svg').getBoundingClientRect(); document.querySelector('.plot svg').dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: r.x + r.width / 2, clientY: r.y + 20 })); })()`);
  assert.match(await o.text('#tip'), /still watching/);
});

test('Results: typed numbers and posts without a graph say so plainly', async (t) => {
  const o = await open(t, (d) => {
    posted()(d); d.results.push(checked({ id: 'r2', title: 'Photo post', note: null, numbers: { plays: 310, watch: null, follows: null, shares: 3, comments: 2, curve: null, length: null } }));
  }, { hash: '#foryou' });
  const form = 'form[data-do="result.type"]'; await o.until(`document.querySelector('${form}')`);
  await o.fill(`${form} [name=plays]`, '4.3K'); await o.click(`${form} button.go`); await o.until('!document.querySelector(\'form[data-do="result.type"]\')');
  await o.click('[data-go=results]'); await o.until(has('#cards', 'Photo post'));
  const text = await o.text('#cards'); assert.match(text, /You typed these in after 3 days/); assert.match(text, /4,300/); assert.equal(await o.page.eval("document.querySelectorAll('.plot').length"), 0);
});

test('Results: what is coming up, and where the numbers come from', async (t) => {
  const o = await open(t, (d) => { posted({ postedOn: '2026-12-11', postId: '9' })(d); Object.assign(d.facebook, { state: 'on', page: { id: '100', name: 'RAM e-Solutions' }, checkedAt: at('2026-12-12 10:00').toISOString() }); }, { hash: '#results', fetch: fakeFacebook().fetch });
  const text = await o.text('#cards'); assert.match(text, /Mon 14 Dec\s+AquaLert[\s\S]*3-day check/); assert.match(await o.text('main'), /RAM e-Solutions/);
});

// ---------- the 3D office ----------
const where = (id) => `(() => { const r = document.querySelector('#stage [data-who=${id}]').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`;

test('3D: every agent has a tag with its real state, and scenery has none', async (t) => {
  const o = await open(t, waiting, { three: true }); await o.until(`document.querySelector('#stage canvas')`);
  assert.match(await o.text('#stage [data-who=marketing]'), /Marketing\s*A post needs your yes/); assert.match(await o.text('#stage [data-who=manager]'), /Off duty until 6:00 AM/);
  assert.equal(await o.page.eval(`document.querySelectorAll('#stage .tag:not(.empty):not(.dog)').length`), 3); assert.equal(await o.page.eval(`document.querySelectorAll('#stage .tag.dog').length`), 1, 'Kal has the only other tag'); assert.equal(await o.page.eval(`document.querySelectorAll('#stage .tag.empty').length`), 4);
  o.store.update((d) => { d.drafts[0].state = 'ready'; }); await o.until(has('#stage [data-who=marketing]', 'Off duty'));
  await o.click('#stage [data-who=shop]'); await o.until(has('aside', 'Nobody works here yet'));
});

const there = (o, id) => o.page.eval(`window.__office?.where(${JSON.stringify(id)})`);
const ready = (id) => `window.__office?.where('${id}')`;

test('3D: a person with a job is at the desk when the page opens', async (t) => {
  const o = await open(t, (d) => { waiting(d); d.usage.five.pct = 5; }, { three: true });
  await o.page.eval(`fetch('/api/do', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'job.add', input: { agent: 'prototypes', text: 'Gawing asul' } }) }).then((r) => r.json())`);
  await o.until(has('#stage [data-who=prototypes]', 'Working on'));
  assert.ok(await o.page.goto(o.url)); await o.until(ready('prototypes'), 30000);
  assert.deepEqual([(await there(o, 'prototypes')).at, (await there(o, 'prototypes')).doing], ['desk', 'build']);
  assert.notEqual((await there(o, 'manager')).at, 'desk', 'the others are not made to sit');
});

test('3D: at night they are in bed, even one who needs you, and the light follows the clock', async (t) => {
  const o = await open(t, waiting, { three: true, clock: '2026-12-12 23:30' }); await o.until(ready('manager'), 30000);
  for (const id of ['manager', 'marketing', 'prototypes']) { const p = await there(o, id); assert.deepEqual([p.at, p.asleep], ['bed', true], id); }
  assert.match(await o.text('#stage [data-who=marketing]'), /A post needs your yes/); assert.equal(await o.page.eval(`document.body.classList.contains('night')`), true);
});

test('3D: by day an off-duty person walks about, and clicking them opens the panel and follows them', async (t) => {
  const o = await open(t, waiting, { three: true }); await o.until(ready('manager'), 30000);
  const first = await there(o, 'manager');
  // the picture of a slow laptop moves the day on slowly, so the test moves it on itself: up to ten minutes of office time
  const moved = `Math.hypot(__office.where('manager').x - ${first.x}, __office.where('manager').z - ${first.z}) > 1`;
  for (let i = 0; i < 10 && !(await o.page.eval(moved)); i++) await o.page.eval('__office.fastForward(60)');
  assert.equal(await o.page.eval(moved), true, 'an off-duty person walks somewhere within ten minutes');
  await o.click('#stage [data-who=manager]'); await o.until(has('aside', 'Manager'));
  const inView = `(() => { const r = document.querySelector('#stage [data-who=manager]').getBoundingClientRect(); return r.x > 262 && r.right < innerWidth - 400 && r.y > 0 && r.bottom < innerHeight; })()`;
  await o.until(inView, 20000); await new Promise((r) => setTimeout(r, 4000)); await o.until(inView, 20000);
});

test('3D: Kal has a tag and the roof can go on, and neither opens a panel', async (t) => {
  const o = await open(t, () => {}, { three: true }); await o.until(`document.querySelector('#stage .tag.dog')`, 30000);
  assert.match(await o.text('#stage .tag.dog'), /Kal\s*(Dog|Asleep)/);
  await o.click('#stage .tag.dog'); await o.until(`!document.querySelector('#whole').hidden`); assert.equal(await o.page.eval(`document.querySelector('aside').classList.contains('shut')`), true);
  assert.equal(await o.text('#roof'), 'Put the roof on'); await o.click('#roof'); assert.equal(await o.text('#roof'), 'Take the roof off'); await o.click('#roof'); assert.equal(await o.text('#roof'), 'Put the roof on');
});

for (const [width, height] of [[1440, 900], [1366, 768], [390, 780]]) test(`3D: every name tag is in view at ${width}x${height}`, async (t) => {
  const o = await open(t, waiting, { three: true, width, height }); await o.until(ready('manager'), 30000); await new Promise((r) => setTimeout(r, 2500));
  const out = await o.page.eval(`[...document.querySelectorAll('#stage .tag:not(.empty)')].map((e) => { const r = e.getBoundingClientRect(); return r.x < 0 || r.y < 0 || r.right > innerWidth || r.bottom > innerHeight ? e.dataset.who ?? 'kal' : null; }).filter(Boolean)`);
  assert.deepEqual(out, []);
});

test('3D: it rests while another page is open', async (t) => {
  const o = await open(t, () => {}, { three: true }); await o.until(`document.querySelector('#stage canvas')`);
  await o.page.eval(`window.frames_ = 0; const raf = requestAnimationFrame; window.requestAnimationFrame = (f) => { window.frames_++; return raf(f); }; 0`);
  const moving = async () => { await o.page.eval('window.frames_ = 0'); await o.until('window.frames_ > 1'); };
  await moving(); await o.click('[data-go=plan]');
  await o.page.eval('window.frames_ = 0'); await new Promise((r) => setTimeout(r, 2500)); assert.equal(await o.page.eval('window.frames_'), 0);
  await o.click('[data-go=office]'); await moving();
});

test('3D: opened on another page, the tags are already in their places behind it', async (t) => {
  const o = await open(t, waiting, { three: true, hash: '#plan' }); await o.until(`document.querySelector('#stage canvas')`);
  await o.until(`document.querySelector('#stage [data-who=marketing]').style.transform`);
});

test('3D: a laptop that can not draw it still gets the list of agents', async (t) => {
  const o = await open(t, waiting);
  await o.until(has('#plain', 'A post needs your yes')); await o.click('#plain [data-who=marketing]'); await o.until(has('aside', 'Tumataas ang tubig'));
});

test('Results: a post past its third day says it waits for its numbers', async (t) => {
  const o = await open(t, posted({ postedOn: '2026-12-07' }), { hash: '#results' });
  assert.match(await o.text('#cards'), /Thu 10 Dec\s+AquaLert[\s\S]*Waiting for its numbers/);
});
