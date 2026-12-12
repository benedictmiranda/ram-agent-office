import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { checkPage } from '../server/pagecheck.js';
import { createPreview } from '../server/preview.js';
import { tempDir } from './helpers.js';

function site(files) {
  const dir = tempDir();
  for (const [name, text] of Object.entries(files)) { mkdirSync(path.dirname(path.join(dir, name)), { recursive: true }); writeFileSync(path.join(dir, name), text); }
  return dir;
}
const page = (body) => `<!doctype html><meta charset="utf-8"><title>t</title><body>${body}`;

test('a working page passes', async () => {
  const dir = site({ 'index.html': page('<h1>Mabagal ba ang Wi-Fi mo?</h1><script src="js/app.js"></script>'), 'js/app.js': 'document.querySelector("h1").append(" ₱"); localStorage.x = 1;' });
  assert.deepEqual(await checkPage(dir), { ok: true, problem: null, checked: true });
});

test('a broken script fails, and the problem names the error', async () => {
  const r = await checkPage(site({ 'index.html': page('<h1>Wi-Fi checker page</h1><script>countPoints()</script>') }));
  assert.equal(r.ok, false); assert.match(r.problem, /countPoints is not defined/);
});

test('an empty page fails', async () => {
  const r = await checkPage(site({ 'index.html': page('<div id="app"></div>') }));
  assert.equal(r.ok, false); assert.match(r.problem, /blank/);
});

test('a missing index.html fails', async () => {
  const r = await checkPage(site({ 'other.html': page('hi') }));
  assert.equal(r.ok, false); assert.match(r.problem, /index\.html/);
});

test('a missing file fails, and the problem names it', async () => {
  const r = await checkPage(site({ 'index.html': page('<h1>Wi-Fi checker page</h1><script src="app.js"></script>') }));
  assert.equal(r.ok, false); assert.match(r.problem, /app\.js/);
});

test('a page that needs the internet fails', async () => {
  const r = await checkPage(site({ 'index.html': page('<h1>Wi-Fi checker page</h1><script src="https://cdn.example.com/x.js"></script>') }));
  assert.equal(r.ok, false); assert.match(r.problem, /cdn\.example\.com/);
});

test('a page that freezes fails instead of hanging the office', { timeout: 40000 }, async () => {
  const r = await checkPage(site({ 'index.html': page('<h1>Wi-Fi checker page</h1><script>while (true) {}</script>') }), { patience: 2500 });
  assert.equal(r.ok, false); assert.match(r.problem, /froze|finish loading/);
});

test('previews only serve files inside the prototype', async () => {
  const dir = site({ 'index.html': page('hello'), 'a b.css': 'p{}' });
  writeFileSync(path.join(path.dirname(dir), 'secret-for-test.txt'), 'no');
  const server = createPreview((id) => (id === 'idea-1' ? dir : null)).listen(0, '127.0.0.1');
  await new Promise((r) => server.on('listening', r));
  // http.request sends the path as it is; fetch would tidy the dots away first
  const get = (p) => new Promise((done) => http.get({ port: server.address().port, host: '127.0.0.1', path: p }, (res) => { let text = ''; res.on('data', (d) => { text += d; }); res.on('end', () => done({ status: res.statusCode, headers: res.headers, text })); }));
  try {
    const ok = await get('/idea-1/');
    assert.equal(ok.status, 200); assert.match(ok.text, /hello/);
    assert.match(ok.headers['content-security-policy'], /connect-src 'none'/);
    assert.equal((await get('/idea-1/a%20b.css')).headers['content-type'], 'text/css; charset=utf-8');
    for (const bad of ['/idea-1/../secret-for-test.txt', '/idea-1/..%2fsecret-for-test.txt', '/idea-1/..%5csecret-for-test.txt', '/idea-1/%00', '/idea-1/%', '/idea-2/', '/'])
      assert.equal((await get(bad)).status, 404, bad);
  } finally { server.close(); }
});
