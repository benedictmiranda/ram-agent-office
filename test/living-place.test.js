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

// Sir Robert's 3D plan (land plano.stl): his middle house is the right one. In his plan x is ours, and our z (south) is 11.2 minus his y.
test('the second house is the one in Sir Robert\'s plan: one slope roof, a roof deck with a railing and stair, and a porch with steps', async (t) => {
  const page = await open(t);
  const r = await page.eval(`(async () => {
    // the house on its own, before the lot joins all the meshes together, so its parts can still be told apart
    const THREE = await import('/vendor/three.module.min.js'), { site } = w, G = -0.36, ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), lot = new THREE.Group();
    const { buildSecondHouse } = await import('/js/office/second-house.js'); buildSecondHouse(lot, G, () => {});
    lot.updateMatrixWorld(true);
    const named = (n) => lot.getObjectByName(n), box = (n) => { const o = named(n); return o && new THREE.Box3().setFromObject(o); };
    // the height above the ground of the first surface of one part, straight down at a point on the lot
    const top = (n, x, z) => { const o = named(n); if (!o) return null; ray.set(new THREE.Vector3(x, 20, z), down); const h = ray.intersectObject(o, true)[0]; return h && h.point.y - G; };
    const b = (n) => { const q = box(n); return q && { x0: q.min.x, x1: q.max.x, z0: q.min.z, z1: q.max.z, y1: q.max.y - G }; };
    const inside = (x, z) => site.solid.some((s) => x > s[0] && x < s[2] && z > s[1] && z < s[3]);
    site.night(true); const lit = site.group.userData.windows.emissiveIntensity; site.night(false);
    return {
      house: b('second-house'), roofHigh: top('second-roof', 19.7, 0), roofLow: top('second-roof', 23.4, 0), deck: top('second-deck', 17.4, 0.4), porchRoof: top('second-porch-roof', 17.5, 5.7),
      step1: top('second-steps', 17.5, 7.0), platform: top('second-porch-floor', 17.5, 5.3), rail: b('second-rail'), treads: named('second-stair')?.children.length ?? 0, stair: b('second-stair'),
      blockedFront: inside(19.8, 6.6), blockedBack: inside(19.8, -5.0), lit, dark: site.group.userData.windows.emissiveIntensity,
    };
  })()`);
  const near = (v, want, tol, what) => assert.ok(v !== null && Math.abs(v - want) <= tol, what + ': ' + v + ' should be about ' + want);
  assert.ok(r.house, 'the house is one named part');
  near(r.house.x0, 15.7, 0.3, 'west edge of the roof over the porch'); near(r.house.x1, 23.95, 0.3, 'east edge of the big roof'); near(r.house.z0, -5.8, 0.4, 'back of the house'); near(r.house.z1, 7.3, 0.4, 'front of the porch'); near(r.house.y1, 4.75, 0.35, 'the highest edge of the roof');
  near(r.roofHigh, 4.45, 0.2, 'the roof, west side, is the high side'); near(r.roofLow, 3.4, 0.25, 'the roof, east side, is the low side');
  near(r.deck, 3.0, 0.2, 'the roof deck on the west half'); near(r.porchRoof, 2.75, 0.2, 'the porch roof'); near(r.platform, 0.45, 0.1, 'the porch floor'); assert.ok(r.step1 >= 0.1 && r.step1 <= 0.35, 'a lower step in front: ' + r.step1);
  near(r.rail.y1, 4.0, 0.2, 'the top of the deck railing'); assert.ok(r.treads >= 9, 'the stair has real treads: ' + r.treads); assert.ok(r.stair.y1 > 2.6 && r.stair.y1 < 3.3, 'the stair reaches the deck: ' + r.stair.y1);
  assert.ok(r.blockedFront && r.blockedBack, 'nobody can walk through the house, front or back');
  assert.ok(r.lit > 0.5 && r.dark === 0, 'the windows glow at night and not by day');
});
