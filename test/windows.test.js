import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startWithWindows } from '../server/windows.js';
import { tempDir } from './helpers.js';

const HOME = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const hello = (port) => new Promise((done) => { http.get({ host: '127.0.0.1', port, path: '/api/hello' }, (res) => { res.resume(); done(res.statusCode === 200); }).on('error', () => done(false)); });

test('starting with Windows is one file, added and removed, and nothing else is touched', () => {
  const folder = tempDir(); writeFileSync(path.join(folder, 'Other program.lnk'), 'x');
  const sw = startWithWindows({ folder, home: 'C:\\RAM 100%\\AGENT OFFICE' });
  assert.equal(sw.on(), false); sw.set(false);
  sw.set(true); sw.set(true); assert.equal(sw.on(), true);
  assert.deepEqual(readdirSync(folder).sort(), ['Other program.lnk', 'RAM Agent Office.cmd']);
  const text = readFileSync(path.join(folder, 'RAM Agent Office.cmd'), 'utf8');
  assert.match(text, /start "RAM Agent Office" \/min cmd \/d \/c ""C:\\RAM 100%%\\AGENT OFFICE\\Start office\.cmd" --quiet"\r\n/);
  sw.set(false); assert.equal(sw.on(), false); assert.deepEqual(readdirSync(folder), ['Other program.lnk']);
});

test('the switch says off when the file points to an old place', () => {
  const folder = tempDir(); startWithWindows({ folder, home: 'C:\\old' }).set(true);
  const sw = startWithWindows({ folder, home: 'C:\\new' }); assert.equal(sw.on(), false); sw.set(true); assert.equal(sw.on(), true);
});

test('"Start office" opens the office, and a second one closes by itself', async (t) => {
  const port = 20000 + Math.floor(Math.random() * 20000), dir = tempDir(), file = path.join(HOME, 'Start office.cmd'); assert.ok(existsSync(file));
  const run = () => {
    const child = spawn('cmd.exe', ['/d', '/s', '/c', `""${file}" --quiet"`], { cwd: tempDir(), env: { ...process.env, OFFICE_PORT: String(port), OFFICE_HOME: dir }, windowsHide: true, windowsVerbatimArguments: true, stdio: ['ignore', 'pipe', 'pipe'] });
    const r = { child, said: '' }; child.stdout.on('data', (d) => { r.said += d; }); child.stderr.on('data', (d) => { r.said += d; });
    r.ended = new Promise((done) => child.on('exit', done)); t.after(() => { if (child.exitCode === null) spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' }); });
    return r;
  };
  const first = run(); for (let i = 0; i < 100 && !(await hello(port)); i++) await wait(100);
  assert.ok(await hello(port), first.said); assert.match(first.said, /Keep this window open/);
  const second = run(), code = await Promise.race([second.ended, wait(25000).then(() => 'still open')]);
  assert.equal(code, 0); assert.match(second.said, /already open/); assert.ok(await hello(port), 'the first one keeps running');
});
