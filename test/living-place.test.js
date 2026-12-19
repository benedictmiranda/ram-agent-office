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
  const bad = await page.eval(`(() => { const { way, cast } = w, start = [5.8, 8.6];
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

// Sir Robert's 3D plan (land plano.stl): his middle house is the right one. In the lot, x is his x minus 5.68 and z (south) is 10.2 minus his y.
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
      house: b('second-house'), roofHigh: top('second-roof', 14.05, 0), roofLow: top('second-roof', 17.75, 0), deck: top('second-deck', 11.77, -0.6), porchRoof: top('second-porch-roof', 11.82, 4.5),
      step1: top('second-steps', 11.82, 6.0), platform: top('second-porch-floor', 11.82, 4.3), rail: b('second-rail'), treads: named('second-stair')?.children.length ?? 0, stair: b('second-stair'),
      blockedFront: inside(14.1, 6.0), blockedBack: inside(14.1, -6.0), lit, dark: site.group.userData.windows.emissiveIntensity,
    };
  })()`);
  const near = (v, want, tol, what) => assert.ok(v !== null && Math.abs(v - want) <= tol, what + ': ' + v + ' should be about ' + want);
  assert.ok(r.house, 'the house is one named part');
  near(r.house.x0, 10.07, 0.3, 'west edge of the roof over the porch'); near(r.house.x1, 18.32, 0.3, 'east edge of the big roof'); near(r.house.z0, -6.8, 0.4, 'back of the house'); near(r.house.z1, 6.3, 0.4, 'front of the porch'); near(r.house.y1, 4.75, 0.35, 'the highest edge of the roof');
  near(r.roofHigh, 4.45, 0.2, 'the roof, west side, is the high side'); near(r.roofLow, 3.4, 0.25, 'the roof, east side, is the low side');
  near(r.deck, 3.0, 0.2, 'the roof deck on the west half'); near(r.porchRoof, 2.75, 0.2, 'the porch roof'); near(r.platform, 0.45, 0.1, 'the porch floor'); assert.ok(r.step1 >= 0.1 && r.step1 <= 0.35, 'a lower step in front: ' + r.step1);
  near(r.rail.y1, 4.0, 0.2, 'the top of the deck railing'); assert.ok(r.treads >= 9, 'the stair has real treads: ' + r.treads); assert.ok(r.stair.y1 > 2.6 && r.stair.y1 < 3.3, 'the stair reaches the deck: ' + r.stair.y1);
  assert.ok(r.blockedFront && r.blockedBack, 'nobody can walk through the house, front or back');
  assert.ok(r.lit > 0.5 && r.dark === 0, 'the windows glow at night and not by day');
});

// Sir Robert's plan again: his lot, and where everything stands in it. In the lot, x is his x minus 5.68 and z (south) is 10.2 minus his y.
const X = (x) => +(x - 5.68).toFixed(2), Z = (y) => +(10.2 - y).toFixed(2);
const WEST = +(X(0.25) - 2.6).toFixed(2); // the west wall is 2.6 m further out than the plan's, to leave room for the covered walk beside the office

test('the lot is the plan\'s: its walls, its five-metre gate, and the office house inside the west wall', async (t) => {
  const page = await open(t);
  const r = await page.eval(`(() => { const { way, house } = w, open = (x, z) => way.open(x, z), [gx0, gx1] = [${X(9)}, ${X(14)}];
    return { gate: open((gx0 + gx1) / 2, ${Z(0.8)}), gateWide: [gx0 + 0.5, gx1 - 0.5].every((x) => open(x, ${Z(0.8)})), fenceWest: open(${WEST}, 0), fenceEast: open(${X(49.75)}, 0), fenceNorth: open(19, ${Z(18.8)}), fenceSouthLeft: open(${X(5)}, ${Z(0.8)}), fenceSouthRight: open(${X(20)}, ${Z(0.8)}), yard: open(${X(9)}, ${Z(3)}),
      officeWest: house.group.position.x, outside: open(${WEST} - 1, 0) }; })()`);
  assert.equal(r.gate, true, 'the gate is open in the middle'); assert.equal(r.gateWide, true, 'and five metres wide');
  assert.deepEqual([r.fenceWest, r.fenceEast, r.fenceNorth, r.fenceSouthLeft, r.fenceSouthRight], [false, false, false, false, false], 'a wall all round except the gate');
  assert.equal(r.yard, true, 'the yard inside the gate is open');
  assert.ok(r.officeWest > -8.03 + 0.3, 'the office house stands inside the west wall');
});

test('the pool, the curved shed, the trees, the hut, the roof on the east wall and the patio set stand where the plan has them', async (t) => {
  const page = await open(t);
  const lm = await page.eval('w.site.landmarks');
  const near = (a, b, what, tol = 0.2) => assert.ok(a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= tol), what + ': ' + JSON.stringify(a) + ' should be ' + JSON.stringify(b));
  near(lm.pool, [X(11.0), Z(15.7), X(15.9), Z(10.3)], 'the pool');
  near(lm.arch, [X(24.1), Z(13.2), X(27.0), Z(7.3)], 'the curved shed');
  near(lm.hut, [X(40.35), Z(16.15)], 'the hut'); near(lm.umbrella, [X(22.2), Z(4.6)], 'the umbrella'); near(lm.leanTo, [X(47.0), Z(18.5), X(49.7), Z(5.0)], 'the roof on the east wall', 0.4);
  const want = (list) => list.map(([x, y]) => [X(x), Z(y)]);
  for (const [name, list] of [['bigTrees', [[35.3, 10.9], [46.5, 10.9], [46.5, 6.4], [28.4, 15.7], [12.4, 5.9]]], ['tallTrees', [[34, 16], [45, 16]]], ['smallTrees', [[35.35, 6.45], [38.45, 6.3], [42.6, 6.3]]], ['saplings', [[31.1, 6.15], [31.1, 8.25], [31.1, 10.15], [29.1, 6.25], [29.1, 8.25]]]]) {
    assert.equal(lm[name].length, list.length, name + ' count'); want(list).forEach((p, i) => near(lm[name][i], p, name + ' ' + i));
  }
  assert.equal(lm.palms.length, 11, 'eleven palms and bananas along the back wall');
  const blocked = await page.eval(`(() => { const { way } = w, o = (x, z) => way.open(x, z); return { pool: o(${(X(11.0) + X(15.9)) / 2}, ${(Z(15.7) + Z(10.3)) / 2}), trunk: o(${X(35.3)}, ${Z(10.9)}), hut: o(${X(40.35)}, ${Z(16.15)}), shedWall: o(${X(26.95)}, ${Z(10.2)}), shedInside: o(${X(25.5)}, ${Z(10.2)}), table: o(${X(22.2)}, ${Z(4.6)}), oldPond: o(${X(33)}, ${Z(5)}) }; })()`);
  assert.deepEqual([blocked.pool, blocked.trunk, blocked.hut, blocked.shedWall, blocked.table], [false, false, false, false, false], 'nobody walks through these');
  assert.deepEqual([blocked.shedInside], [true], 'the curved shed is open to walk under');
});

test('what was the square pond is trees now, and nothing from the old layout is left outside the walls', async (t) => {
  const page = await open(t);
  const r = await page.eval(`(() => { const { cast } = w, W = ${WEST}, E = ${X(49.75)}, N = ${Z(18.8)}, S = ${Z(0.8)};
    return { out: [...cast.spots, ...cast.agents.flatMap((a) => [a.desk, a.sleep])].filter((s) => s.kind !== 'road' && (s.x < W + 0.3 || s.x > E - 0.3 || s.z < N + 0.3 || s.z > S - 0.2)).map((s) => [s.kind ?? 'desk', s.x, s.z]), oldPondSpots: cast.spots.filter((s) => s.kind === 'pond' && s.x > 5).length }; })()`);
  assert.deepEqual(r.out, [], 'every place people go is inside the walls');
  assert.equal(r.oldPondSpots, 0, 'nobody feeds fish at the old square pond');
});

test('the covered walk is back beside the office, inside the west wall, with its work table', async (t) => {
  const page = await open(t);
  const r = await page.eval(`(() => { const { way, solid, cast } = w, o = (x, z) => way.open(x, z), hit = (x, z) => solid.some(([x0, z0, x1, z1]) => x > x0 && x < x1 && z > z0 && z < z1);
    return { walkOpen: [[-6.15, 4], [-6.15, 0], [-6.15, -6]].every(([x, z]) => o(x, z)), post: hit(-7.3, 0.7), table: hit(-7.02, -2.83), bench: cast.spots.some((s) => s.kind === 'bench' && s.x < -6), inside: -7.3 > ${WEST}, reach: way.find(5.8, 8.6, -6.15, -6) }; })()`);
  assert.equal(r.walkOpen, true, 'the walk is open to walk along'); assert.equal(r.post, true, 'it has its posts'); assert.equal(r.table, true, 'and its work table'); assert.equal(r.bench, true, 'someone can work at it'); assert.equal(r.inside, true, 'all inside the west wall'); assert.ok(r.reach, 'and you can walk to the far end of it from the gate');
});

test('the small L-shaped fish pond sits in the front corner of the lot, against both fences', async (t) => {
  const page = await open(t);
  const [x0, z0, x1, z1] = await page.eval('w.site.landmarks.pondL');
  assert.ok(x0 - WEST < 0.8, 'close to the west fence: ' + (x0 - WEST).toFixed(2)); assert.ok(Z(0.8) - z1 < 0.8, 'close to the front fence: ' + (Z(0.8) - z1).toFixed(2));
  assert.ok(x1 - x0 <= 2.5 && z1 - z0 <= 2.0, 'and small: ' + (x1 - x0).toFixed(2) + ' by ' + (z1 - z0).toFixed(2) + ' m');
});

test('the pond and the pool have rippling water, and the pool has tiles', async (t) => {
  const page = await open(t);
  const r = await page.eval(`(() => { const { site } = w, at = (s) => { site.animate(s); return site.ripples.map((m) => [+m.offset.x.toFixed(3), +m.offset.y.toFixed(3)]); }, a = at(1), b = at(9);
    return { count: site.ripples.length, moved: a.every((o, i) => o[0] !== b[i][0] || o[1] !== b[i][1]), tiles: site.landmarks.poolTiles }; })()`);
  assert.ok(r.count >= 2, 'the L pond and the pool each have water that moves: ' + r.count); assert.equal(r.moved, true, 'the ripples drift with time'); assert.equal(r.tiles, true, 'the pool floor is tiled');
});

test('trees, palms and bananas sway in the wind, and no two big trees are alike', async (t) => {
  const page = await open(t);
  const r = await page.eval(`(() => { const { site } = w, snap = (s) => { site.animate(s); return site.sway.map((o) => +(o.g.rotation.z + o.g.rotation.x).toFixed(4)); }, a = snap(2), b = snap(5), looks = site.landmarks.treeLooks;
    return { count: site.sway.length, moved: a.filter((v, i) => v !== b[i]).length, sizes: new Set(looks.map((l) => l.k)).size, colours: new Set(looks.map((l) => l.colour)).size, shapes: new Set(looks.map((l) => l.shape)).size, still: site.sway.every((o) => !o.g.children.some((c) => c.isGroup)) }; })()`);
  assert.ok(r.count >= 30, 'big trees, small trees, palms and bananas all sway: ' + r.count); assert.ok(r.moved >= r.count * 0.9, 'and they move with time: ' + r.moved);
  assert.ok(r.sizes === 5 && r.colours >= 3 && r.shapes >= 4, 'the five big trees differ in size, colour and shape: ' + JSON.stringify([r.sizes, r.colours, r.shapes]));
});

test('the little people have ears, a nose, brows, a collar, shoes and a badge, and Kal has a tongue and floppy ears', async (t) => {
  const page = await open(t);
  const r = await page.eval(`(async () => { const THREE = await import('/vendor/three.module.min.js'), { person, dog, animate, animateDog } = await import('/js/office/people.js'), root = new THREE.Group();
    const p = person(root, { skin: 1, hair: '#222', shirt: '#2d4688', style: 'short', id: 'x' }), d = dog(root), count = (g) => { let n = 0; g.traverse((o) => o.isMesh && n++); return n; };
    const a = { p, x: 0, y: 0, z: 0, rot: 0, doing: 'stand', stride: 0 }; animate(a, 1, 1); const calm = p.brows.map((b) => b.position.y); animate({ ...a, saying: { text: 'hi' } }, 1, 1); const talking = p.brows.map((b) => b.position.y);
    const k = { p: d, x: 0, y: 0, z: 0, rot: 0, doing: 'stand', stride: 1, moving: false, run: false }; animateDog(k, 1, 1); const idle = [d.tongue.visible, d.ears[0].rotation.z]; animateDog({ ...k, moving: true, run: true }, 2, 1); const running = [d.tongue.visible, d.ears[0].rotation.z];
    return { parts: [p.ears.length, p.brows.length, !!p.nose, !!p.card, !!p.collar, !!p.neck], meshes: count(p.g), lifted: talking[0] > calm[0], dogParts: [d.ears.length, !!d.tongue], dogMeshes: count(d.g), idle, running }; })()`);
  assert.deepEqual(r.parts, [2, 2, true, true, true, true], 'ears, brows, nose, badge, collar, neck'); assert.ok(r.meshes >= 48, 'a person has more detail: ' + r.meshes); assert.equal(r.lifted, true, 'brows rise when they talk');
  assert.deepEqual(r.dogParts, [2, true]); assert.ok(r.dogMeshes >= 30, 'the dog has more detail: ' + r.dogMeshes); assert.equal(r.idle[0], false, 'no tongue when resting'); assert.equal(r.running[0], true, 'tongue out when running'); assert.notEqual(r.idle[1], r.running[1], 'the ears flop when it runs');
});

test('the lawn, the big roofs and the hut roof have a surface, not just a flat colour', async (t) => {
  const page = await open(t);
  const r = await page.eval(`(async () => { const THREE = await import('/vendor/three.module.min.js'), { buildSecondHouse } = await import('/js/office/second-house.js'), lot = new THREE.Group(); buildSecondHouse(lot, -0.36, () => {});
    const roofs = ['second-roof', 'second-porch-roof'].map((n) => { const mats = []; lot.getObjectByName(n).traverse((o) => o.isMesh && o.material.map && mats.push(1)); return mats.length; });
    return { roofs, surfaces: w.site.surfaces }; })()`);
  assert.ok(r.roofs.every((n) => n >= 1), 'the second house roofs have ribs or sheet lines: ' + r.roofs);
  for (const name of ['lawn', 'lean-to roof', 'hut roof']) assert.ok(r.surfaces.includes(name), name + ' has a surface: ' + r.surfaces);
});
