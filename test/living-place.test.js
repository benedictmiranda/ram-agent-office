// The real lot, built in a hidden browser: can everyone reach everything, and do they stay out of the walls?
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { openBrowser } from '../server/browser.js';
import { startOffice } from '../server/main.js';
import { at, tempDir } from './helpers.js';

let browser;
before(async () => { browser = await openBrowser({ graphics: true }); });
after(() => browser.close());

/** Opens a page on a fresh office and builds the house, the lot and the cast inside it, as `w`. */
async function open(t) {
  const dir = tempDir();
  const o = await startOffice({ port: 0, dataDir: path.join(dir, 'data'), workDir: path.join(dir, 'work'), claude: { run: () => new Promise(() => {}), stop() {} }, now: () => at('2026-12-12 10:20'), open() {}, startupDir: path.join(dir, 'startup') });
  mkdirSync(path.join(dir, 'startup'));
  const page = await browser.page({ width: 1280, height: 800 });
  t.after(async () => { await page.close().catch(() => {}); await o.close(); });
  assert.ok(await page.goto(o.url));
  await page.eval(`(async () => {
    const m = {}; for (const n of ['site', 'house', 'cast', 'walk', 'life', 'dog', 'talk']) m[n] = await import('/js/office/' + n + '.js');
    const house = m.house.buildHouse(), site = m.site.buildSite(), solid = [...house.solid, ...site.solid], cast = m.cast.buildCast(house, site);
    window.w = { m, house, site, solid, cast, way: m.walk.paths(solid, cast.bounds), height: m.site.height };
  })()`);
  return page;
}

test('every place people go can be reached on foot', async (t) => {
  const page = await open(t);
  const bad = await page.eval(`(() => { const { way, cast } = w, start = [8.4, 9.5];
    return [...cast.spots, ...cast.agents.flatMap((a) => [a.desk, a.sleep])].filter((s) => { const p = s.from ?? [s.x, s.z]; return !way.open(...p) || !way.find(...start, ...p); }).map((s) => [s.kind ?? 'desk', s.x, s.z]); })()`);
  assert.deepEqual(bad, []);
});

test('every kind of place has something to say', async (t) => {
  const page = await open(t);
  const missing = await page.eval(`(() => { const { m, cast } = w; return [...new Set([...cast.spots.map((s) => s.kind), 'walk', 'phone', 'stretch', 'think', 'guard'])].filter((k) => !m.talk.SOLO[k]); })()`);
  assert.deepEqual(missing, []);
});

test('the four empty desks still have a seat', async (t) => {
  const page = await open(t);
  const ids = await page.eval('w.house.seats.map((s) => s.id)');
  for (const id of ['shop', 'scout', 'stock', 'tester', 'manager', 'marketing', 'prototypes']) assert.ok(ids.includes(id), id);
});

test('twenty minutes of life stays out of the walls and nobody jumps', async (t) => {
  const page = await open(t);
  const out = await page.eval(`(() => {
    const { m, solid, cast, way, height } = w; let s = 99, real = Math.random; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const agents = cast.agents, guard = cast.guard, life = m.life.createLife({ agents, guard, spots: cast.spots, way, height });
    const kal = m.dog.createDog({ way, height, people: life.everyone, area: cast.kal.area, bed: cast.kal.bed, x: cast.kal.x, z: cast.kal.z });
    const inside = (p) => solid.some(([x0, z0, x1, z1]) => p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1), out = { walls: 0, jumps: 0, kalWalls: 0, kalJumps: 0, moved: 0 }, dt = 1 / 30, wants = ['free', 'desk', 'bed'], modes = ['day', 'evening', 'night'];
    for (let i = 0; i < 36000; i++) {
      if (i % 150 === 0) { const a = agents[Math.floor(Math.random() * 3)], want = wants[Math.floor(Math.random() * 3)]; life.set(a, want, want === 'desk' && Math.random() < 0.7); }
      const was = life.everyone.map((a) => [a.x, a.z]), k = [kal.x, kal.z];
      life.step(dt); kal.step(dt, modes[Math.floor(i / 9000) % 3]);
      life.everyone.forEach((a, n) => { const d = Math.hypot(a.x - was[n][0], a.z - was[n][1]); out.moved += d; if (d > 0.12 && !a.sliding) out.jumps++; if (a.moving && !a.sliding && inside(a)) out.walls++; });
      if (Math.hypot(kal.x - k[0], kal.z - k[1]) > 0.12) out.kalJumps++; if (kal.moving && inside(kal)) out.kalWalls++;
    }
    Math.random = real; return out;
  })()`);
  assert.deepEqual({ ...out, moved: out.moved > 100 }, { walls: 0, jumps: 0, kalWalls: 0, kalJumps: 0, moved: true });
});
