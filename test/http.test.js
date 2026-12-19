import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import http from 'node:http';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { startOffice } from '../server/main.js';
import { at, draft, tempDir } from './helpers.js';

const quiet = { run: async () => { throw new Error('no Claude in this test'); }, stop() {} };
async function office(t, more = {}) {
  const dir = tempDir(), opened = [];
  const o = await startOffice({ port: 0, dataDir: path.join(dir, 'data'), workDir: path.join(dir, 'work'), claude: quiet, now: () => at('2026-12-12 10:20'), open: (url) => opened.push(url), ...more });
  t.after(() => o.close());
  return { ...o, opened };
}
function ask(o, path_, { method = 'GET', headers = {}, body } = {}) {
  return new Promise((done, no) => {
    const req = http.request({ host: '127.0.0.1', port: o.port, path: path_, method, headers }, (res) => { let text = ''; res.setEncoding('utf8').on('data', (d) => { text += d; }).on('end', () => done({ status: res.statusCode, headers: res.headers, text })); });
    req.on('error', no); req.end(body);
  });
}
const press = (o, name, input, headers = {}) => ask(o, '/api/do', { method: 'POST', body: typeof name === 'string' ? JSON.stringify({ name, input }) : name.raw, headers: { 'Content-Type': 'application/json', Origin: `http://127.0.0.1:${o.port}`, ...headers } });
/** Reads live updates until one passes the test. */
const live = (o, good = () => true) => new Promise((done, no) => {
  const req = http.get({ host: '127.0.0.1', port: o.port, path: '/api/live', headers: { 'Sec-Fetch-Site': 'same-origin' } }, (res) => {
    let rest = '';
    res.setEncoding('utf8').on('data', (d) => { rest += d; const parts = rest.split('\n\n'); rest = parts.pop(); for (const p of parts) if (p.startsWith('data: ')) { const v = JSON.parse(p.slice(6)); if (good(v)) { req.destroy(); done(v); } } });
  });
  req.on('error', (e) => { if (e.code !== 'ECONNRESET') no(e); });
});

test('the page opens, and nothing outside its folder is served', async (t) => {
  const o = await office(t), page = await ask(o, '/');
  assert.equal(page.status, 200); assert.match(page.headers['content-type'], /text\/html/);
  assert.match(page.headers['content-security-policy'], /default-src 'self'/); assert.match(page.headers['content-security-policy'], /frame-ancestors 'none'/);
  for (const bad of ['/../package.json', '/..%2fpackage.json', '/data/settings.json', '/server/main.js', '/api/other']) assert.equal((await ask(o, bad)).status, 404, bad);
});

test('it listens on this laptop only', async (t) => {
  const o = await office(t); assert.equal(o.address, '127.0.0.1');
});

test('the live picture arrives at once, and again after every change', async (t) => {
  const o = await office(t), title = 'Alarm <script>alert("₱")</script> ñ 🌱';
  const first = await live(o); assert.equal(first.agents.manager.state, 'needs'); assert.match(first.facts, /Talavera/);
  const next = live(o, (v) => v.plan.some((p) => p.title === title));
  const r = await press(o, 'topic.add', { title }); assert.deepEqual(JSON.parse(r.text), { ok: true });
  assert.equal((await next).plan.at(-1).title, title);
});

test('a refused action comes back with a plain reason', async (t) => {
  const o = await office(t); o.store.update((d) => d.drafts.push(draft({ state: 'ready' })));
  const r = await press(o, 'draft.yes', { id: 'draft-1' });
  assert.equal(r.status, 200); assert.deepEqual(JSON.parse(r.text), { ok: false, say: 'You already answered this one.' });
});

test('other websites, other names and odd requests are refused', async (t) => {
  const o = await office(t), before = o.store.data.topics.length, add = ['topic.add', { title: 'sneaky' }];
  assert.equal((await press(o, ...add, { Origin: 'https://evil.example' })).status, 403);
  assert.equal((await press(o, ...add, { Origin: `http://127.0.0.1:${o.previewPort}` })).status, 403, 'not even a prototype');
  assert.equal((await press(o, ...add, { 'Sec-Fetch-Site': 'cross-site' })).status, 403);
  assert.equal((await press(o, ...add, { 'Sec-Fetch-Site': 'same-site' })).status, 403);
  assert.equal((await press(o, ...add, { Host: 'evil.example' })).status, 403);
  assert.equal((await press(o, ...add, { 'Content-Type': 'text/plain' })).status, 415);
  assert.equal((await press(o, { raw: '{"name":' })).status, 400);
  assert.equal((await press(o, { raw: 'null' })).status, 400);
  assert.equal((await press(o, { raw: JSON.stringify({ name: 'topic.add', input: { title: 'x'.repeat(300000) } }) })).status, 413);
  assert.equal((await ask(o, '/api/do', { method: 'POST', body: '{}', headers: { 'Content-Type': 'application/json' } })).status, 403, 'no Origin at all');
  assert.equal((await ask(o, '/api/live', { headers: { 'Sec-Fetch-Site': 'cross-site' } })).status, 403);
  assert.equal((await ask(o, '/', { headers: { Host: 'evil.example' } })).status, 403);
  assert.equal(o.store.data.topics.length, before);
});

test('opening the office twice only opens the page again', async (t) => {
  const o = await office(t); assert.equal(o.opened.length, 1);
  const opened = [], dir = tempDir();
  const second = await startOffice({ port: o.port, dataDir: path.join(dir, 'data'), workDir: path.join(dir, 'work'), claude: quiet, open: (url) => opened.push(url) });
  assert.equal(second.already, true); assert.deepEqual(opened, [`http://127.0.0.1:${o.port}/`]);
  assert.ok(!existsSync(path.join(dir, 'data')), 'the second one touches no records');
});

test('a second "Start office" closes by itself after opening the page', async (t) => {
  const o = await office(t), dir = tempDir();
  const second = spawn(process.execPath, ['server/main.js', '--quiet'], { env: { ...process.env, OFFICE_PORT: String(o.port), OFFICE_HOME: dir }, windowsHide: true });
  t.after(() => second.kill());
  let said = ''; second.stdout.on('data', (d) => { said += d; });
  const code = await Promise.race([new Promise((r) => second.on('exit', r)), new Promise((r) => setTimeout(r, 25000, 'still open'))]);
  assert.equal(code, 0); assert.match(said, /already open/);
});

test('if another program uses the port, it says so', async (t) => {
  const other = http.createServer((_, res) => res.end('hi')).listen(0, '127.0.0.1'); await new Promise((r) => other.on('listening', r)); t.after(() => other.close());
  const dir = tempDir();
  await assert.rejects(startOffice({ port: other.address().port, dataDir: path.join(dir, 'data'), workDir: dir, claude: quiet, open() {} }), /Another program is using/);
});

test('the office opens even when another program has the port for previews', async (t) => {
  const other = http.createServer((_, res) => res.end('hi')).listen(0, '127.0.0.1'); await new Promise((r) => other.on('listening', r)); t.after(() => other.close());
  const taken = other.address().port, o = await office(t, { port: taken - 1 });
  assert.notEqual(o.previewPort, taken); assert.equal((await live(o)).previews, `http://127.0.0.1:${o.previewPort}`);
});

test('the office opens even when a leftover program still uses a work folder', async (t) => {
  const dir = tempDir(), work = path.join(dir, 'work'), left = path.join(work, 'job-1'); mkdirSync(left, { recursive: true });
  const busy = spawn(process.execPath, ['-e', "console.log('here'); setTimeout(() => {}, 20000)"], { cwd: left, windowsHide: true }); t.after(() => busy.kill());
  await new Promise((r) => busy.stdout.once('data', r));
  const o = await office(t, { workDir: work }); assert.equal((await ask(o, '/')).status, 200);
});

test('when opening fails, nothing is left half open', async () => {
  const dir = tempDir(), notAFolder = path.join(dir, 'data'); writeFileSync(notAFolder, 'x');
  const probe = http.createServer().listen(0, '127.0.0.1'); await new Promise((r) => probe.on('listening', r)); const { port } = probe.address(); await new Promise((r) => probe.close(r));
  await assert.rejects(startOffice({ port, dataDir: notAFolder, workDir: path.join(dir, 'work'), claude: quiet, open() {} }));
  const again = http.createServer(); await new Promise((r, no) => { again.once('error', no); again.listen(port, '127.0.0.1', r); }); await new Promise((r) => again.close(r));
});

test('a page that connects right after a change does not hide it from the others', async (t) => {
  const o = await office(t); await live(o);
  let seen = false; const first = live(o, (v) => v.plan.some((p) => p.title === 'Bago')).then(() => { seen = true; }); await new Promise((r) => setTimeout(r, 200));
  o.store.update((d) => { d.topics.push({ id: 'new', title: 'Bago', line: null, from: 'owner', gone: false }); });
  assert.ok((await live(o)).plan.some((p) => p.title === 'Bago'));
  await Promise.race([first, new Promise((r) => setTimeout(r, 2000))]); assert.ok(seen, 'the first page was told too');
});
