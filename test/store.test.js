import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { newId, openStore } from '../server/store.js';
import { seed } from '../starter/seed.js';
import { tempDir } from './helpers.js';

test('a record is still there after the office is reopened', () => {
  const dir = tempDir();
  openStore(dir, seed).update((d) => { d.topics[0].title = 'Kwento ng ₱500 na sensor 🌱'; });
  assert.equal(openStore(dir, seed).data.topics[0].title, 'Kwento ng ₱500 na sensor 🌱');
});

test('a half-written file is ignored', () => {
  const dir = tempDir();
  openStore(dir, seed).update((d) => { d.settings.nightly = 5; });
  writeFileSync(path.join(dir, 'settings.json.tmp'), '{"nightly":');
  assert.equal(openStore(dir, seed).data.settings.nightly, 5);
});

test('a broken file falls back to the copy before it, and the broken one is kept', () => {
  const dir = tempDir(), store = openStore(dir, seed);
  store.update((d) => { d.settings.nightly = 5; });
  store.update((d) => { d.settings.nightly = 6; });
  writeFileSync(path.join(dir, 'settings.json'), '{"nightly": 6');
  assert.equal(openStore(dir, seed).data.settings.nightly, 5);
  assert.equal(readFileSync(path.join(dir, 'settings.json.broken'), 'utf8'), '{"nightly": 6');
});

test('settings added in a later version get their starting value', () => {
  const dir = tempDir();
  writeFileSync(path.join(dir, 'settings.json'), '{"nightly":7}');
  const { settings } = openStore(dir, seed).data;
  assert.equal(settings.nightly, 7);
  assert.deepEqual(settings.limits, { five: 60, week: 80 });
});

test('an update writes only what changed and tells listeners once', () => {
  const dir = tempDir(), store = openStore(dir, seed);
  const before = statSync(path.join(dir, 'topics.json')).mtimeMs;
  let told = 0; const stop = store.onChange(() => { told++; });
  store.update((d) => { d.settings.nightly = 4; d.settings.limits.five = 50; });
  assert.equal(told, 1);
  assert.equal(statSync(path.join(dir, 'topics.json')).mtimeMs, before);
  store.update(() => {});
  assert.equal(told, 1, 'nothing changed, so nobody is told');
  stop(); store.update((d) => { d.settings.nightly = 3; });
  assert.equal(told, 1);
  assert.ok(!existsSync(path.join(dir, 'settings.json.tmp')));
});

test('ids are never repeated', () => {
  const ids = new Set(Array.from({ length: 2000 }, () => newId('job')));
  assert.equal(ids.size, 2000);
  assert.match([...ids][0], /^job-[a-z0-9-]+$/);
});

test('the fact sheet is a plain file the owner can open, and saving it tells listeners', () => {
  const dir = tempDir(), store = openStore(dir, seed); let told = 0; store.onChange(() => { told++; });
  assert.equal(store.facts(), '');
  store.saveFacts('# RAM e-Solutions\nTalavera ₱');
  assert.equal(store.facts(), '# RAM e-Solutions\nTalavera ₱'); assert.equal(told, 1);
  assert.equal(readFileSync(path.join(dir, 'facts.md'), 'utf8'), '# RAM e-Solutions\nTalavera ₱');
});

test('a file that another program holds for a moment is still saved', async () => {
  const dir = tempDir(), store = openStore(dir, seed), file = path.join(dir, 'settings.json');
  const holder = spawn('powershell.exe', ['-NoProfile', '-Command', `$f = [IO.File]::Open('${file}', 'Open', 'Read', 'Read'); [Console]::Out.WriteLine('held'); Start-Sleep -Milliseconds 700; $f.Close()`], { windowsHide: true, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((r) => holder.stdout.once('data', r));
  store.update((d) => { d.settings.nightly = 7; });
  assert.equal(JSON.parse(readFileSync(file, 'utf8')).nightly, 7);
  await new Promise((r) => (holder.exitCode === null ? holder.once('exit', r) : r()));
});
