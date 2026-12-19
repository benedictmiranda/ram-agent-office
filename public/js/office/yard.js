// What Sir Robert's 3D plan (land plano.stl) has in the lot besides the two houses: the pool, the curved shed, the hut,
// the roof along the east wall, the table with the umbrella, and the trees. Every place comes from the plan through lot.js.
import * as THREE from '/vendor/three.module.min.js';
import { X, Z } from './lot.js';
import { DARK, M, STEEL, WOOD, WOOD2, add, at, ball, box, cyl, glass, merge, ribbed, tex, water } from './kit.js';

const STONE = '#e6e2d8', CAP = '#cfc8b8', TREE_K = 0.85; // the plan's trees are 9 m tall: ours are 0.85 of that so they never hide the office
const rect = (x0, y0, x1, y1) => [X(x0), Z(y1), X(x1), Z(y0)]; // a rectangle in the plan [x0, y0, x1, y1] as [x0, z0, x1, z1] in the lot

/**
 * @param out the lot, G the ground height, solid the list people can't walk through, as [x0, z0, x1, z1], ripples the list the water's textures go in, sway the list of crowns that move in the wind
 * @returns {{ landmarks: object, spots: object[] }} landmarks say where each thing stands, for the tests; spots are places people go
 */
export function buildYard(out, G, solid, ripples, sway) {
  const lm = { surfaces: ['lean-to roof', 'hut roof'] }, spots = [], wall = (x0, z0, x1, z1) => solid.push([x0, z0, x1, z1]);
  const slab = (x0, x1, z0, z1, h0, h1, c, o) => box(out, x1 - x0, h1 - h0, z1 - z0, c, (x0 + x1) / 2, G + (h0 + h1) / 2, (z0 + z1) / 2, o);
  const flat = (w, d, c, x, z, y) => add(out, new THREE.PlaneGeometry(w, d), typeof c === 'string' ? M(c, { roughness: 0.95 }) : c, x, y, z, { rx: -Math.PI / 2, shadow: false });
  const leafy = (g, r, c, x, y, z, sx = 1, sy = 1, sz = 1) => { const b = add(g, new THREE.IcosahedronGeometry(r, 1), M(c, { flatShading: true }), x, y, z); b.scale.set(sx, sy, sz); return b; };

  // ---------- the pool between the office and the second house: a raised walled pool with planters, an alcove and four steps ----------
  {
    const [x0, z0, x1, z1] = rect(11.0, 10.3, 15.9, 15.7); lm.pool = [x0, z0, x1, z1];
    const WALL = '#e9e5db', t = 0.3, back = 0.8;
    slab(x0, x1, z1 - t, z1, 0, 2, WALL); slab(x0, x0 + t, z0, z1, 0, 2, WALL); slab(x1 - t, x1, z0, z1, 0, 2, WALL); slab(x0, x1, z0, z0 + back, 0, 2.5, WALL);
    slab(x0 - 0.03, x1 + 0.03, z1 - t - 0.03, z1 + 0.03, 2, 2.06, CAP); slab(x0 - 0.03, x0 + t + 0.03, z0, z1 + 0.03, 2, 2.06, CAP); slab(x1 - t - 0.03, x1 + 0.03, z0, z1 + 0.03, 2, 2.06, CAP); slab(x0 - 0.03, x1 + 0.03, z0 - 0.03, z0 + back + 0.03, 2.5, 2.56, CAP);
    const ix0 = x0 + t, ix1 = x1 - t, iz0 = z0 + back, iz1 = z1 - t;
    slab(ix0, ix1, iz0, iz1, 0, 1.72, '#2c6d74'); lm.poolTiles = true; // the floor is tiled, and the water lies over it
    const tiles = tex(128, 128, (c, s) => { c.fillStyle = '#2f7f8a'; c.fillRect(0, 0, s, s); c.strokeStyle = '#8fd3d8'; c.lineWidth = 4; c.strokeRect(0, 0, s, s); }); tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping; tiles.repeat.set((ix1 - ix0) / 0.4, (iz1 - iz0) / 0.4);
    flat(ix1 - ix0, iz1 - iz0, new THREE.MeshStandardMaterial({ map: tiles, roughness: 0.4 }), (ix0 + ix1) / 2, (iz0 + iz1) / 2, G + 1.725);
    flat(ix1 - ix0, iz1 - iz0, water('#8fd6e0', 0.5, (ix1 - ix0) / 1.6, (iz1 - iz0) / 1.6, ripples, [0.01, -0.006]), (ix0 + ix1) / 2, (iz0 + iz1) / 2, G + 1.75); // the water
    for (const [a, b] of [[ix0, ix0 + 0.4], [ix1 - 0.4, ix1]]) { // the planter strips along both sides
      slab(a, b, iz0, iz1, 0, 1.5, '#6b4a33');
      for (let z = iz0 + 0.25, i = 0; z < iz1 - 0.1; z += 0.42, i++) leafy(out, 0.13, i % 2 ? '#4c9a4f' : '#6fb84a', (a + b) / 2, G + 1.68, z, 1, 1.5, 1);
    }
    for (const x of [X(12.2), X(13.9)]) slab(x - 0.06, x + 0.06, iz0, iz0 + 0.5, 0, 2.5, CAP); // the dividers in the alcove
    const sx0 = X(11.8), sx1 = X(14.2); [1.75, 1.5, 1.0, 0.75].forEach((top, i) => slab(sx0, sx1, z1 + i * 0.3, z1 + i * 0.3 + 0.3, 0, top, STONE)); // four steps up to the wall
    wall(x0 - 0.03, z0 - 0.03, x1 + 0.03, z1 + 0.03); wall(sx0, z1, sx1, z1 + 1.2);
    spots.push({ kind: 'pool', x: x1 - 1.3, z: z1 + 0.9, rot: Math.PI, doing: 'look' }, { kind: 'pool', x: x0 + 0.4, z: z1 + 0.9, rot: Math.PI, doing: 'look' });
  }

  // ---------- the curved shed: a tall arch of ribs and clear sheeting, slatted at both ends, with a small gabled hutch inside ----------
  {
    const [x0, z0, x1, z1] = rect(24.1, 7.3, 27.0, 13.2); lm.arch = [x0, z0, x1, z1];
    const cx = (x0 + x1) / 2, r = (x1 - x0) / 2, len = z1 - z0, SLAT = '#8d6140';
    add(out, new THREE.CylinderGeometry(r, r, len, 24, 1, true, Math.PI / 2, Math.PI), glass('#dfe9e4', 0.55), cx, G + r, (z0 + z1) / 2, { rx: Math.PI / 2, shadow: false });
    for (const x of [x0, x1 - 0.05]) slab(x, x + 0.05, z0, z1, 0, r, '#cfd8d3');
    for (let k = 0; k <= 6; k++) add(out, new THREE.TorusGeometry(r, 0.035, 6, 24, Math.PI), M(STEEL), cx, G + r, z0 + k * len / 6);
    for (const z of [z0, z1]) for (let i = -5; i <= 5; i++) {
      const dx = i * 0.26; if (Math.abs(dx) >= r - 0.05 || (z === z1 && Math.abs(dx) < 0.55)) continue; // a doorway in the south end
      const h = r + Math.sqrt(r * r - dx * dx); box(out, 0.04, h, 0.04, SLAT, cx + dx, G + h / 2, z, { shadow: false });
    }
    slab(cx - 0.6, cx + 0.6, z0 + 0.6, z0 + 2.0, 0, 1.0, WOOD2); // the hutch: a box with two roof panels
    for (const s of [-1, 1]) box(out, 0.8, 0.05, 1.5, '#a97848', cx + s * 0.3, G + 1.18, z0 + 1.3, { rz: -s * 0.55 });
    wall(x0 - 0.02, z0, x0 + 0.12, z1); wall(x1 - 0.12, z0, x1 + 0.02, z1); wall(x0, z0 - 0.02, x1, z0 + 0.1); wall(x0, z1 - 0.1, cx - 0.55, z1 + 0.02); wall(cx + 0.55, z1 - 0.1, x1, z1 + 0.02); wall(cx - 0.6, z0 + 0.6, cx + 0.6, z0 + 2.0);
  }

  // ---------- the hut at the back right: four posts, a low rail and a hip roof ----------
  {
    const [x0, z0, x1, z1] = rect(38.7, 14.7, 42.0, 17.6), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0; lm.hut = [cx, cz];
    slab(x0, x1, z0, z1, 0, 0.12, STONE);
    for (const x of [x0 + 0.1, x1 - 0.1]) for (const z of [z0 + 0.1, z1 - 0.1]) slab(x - 0.06, x + 0.06, z - 0.06, z + 0.06, 0.12, 1.7, WOOD2);
    for (const z of [z0 + 0.1, z1 - 0.1]) slab(x0, x1, z - 0.03, z + 0.03, 0.55, 0.65, WOOD);
    for (const x of [x0 + 0.1, x1 - 0.1]) slab(x - 0.03, x + 0.03, z0, z1, 0.55, 0.65, WOOD);
    const roof = new THREE.ConeGeometry(1, 0.7, 4); roof.rotateY(Math.PI / 4);
    const tiles = ribbed('#c9744f', 'v', 1, 2.4, 0.16); tiles.metalness = 0; tiles.roughness = 0.8; // clay tiles, row on row
    const hip = add(out, roof, tiles, cx, G + 1.7 + 0.35, cz); hip.scale.set((w / 2 + 0.3) / Math.SQRT1_2, 1, (d / 2 + 0.3) / Math.SQRT1_2);
    wall(x0, z0, x1, z1);
  }

  // ---------- the sloping corrugated roof along the east wall ----------
  {
    const [x0, z0, x1, z1] = rect(47.0, 5.0, 49.7, 18.5); lm.leanTo = [x0, z0, x1, z1];
    const hi = 3.0, lo = 2.4, run = x1 - x0, tilt = Math.atan2(hi - lo, run), slope = Math.hypot(run, hi - lo), len = z1 - z0, cx = (x0 + x1) / 2, cy = G + (hi + lo) / 2, cz = (z0 + z1) / 2;
    box(out, slope, 0.05, len, ribbed('#b9c4c4', 'v', slope, len, 0.3), cx, cy, cz, { rz: tilt }); // corrugated sheet
    for (let k = 0; k < 5; k++) { const z = z0 + 0.15 + k * (len - 0.3) / 4; cyl(out, 0.05, 0.05, lo, STEEL, x0 + 0.1, G + lo / 2, z); wall(x0 + 0.04, z - 0.06, x0 + 0.16, z + 0.06); }
    box(out, 0.08, 0.08, len, DARK, x0 + 0.1, G + lo - 0.04, cz);
  }

  // ---------- the round table with its umbrella, in front of the second house, and the two paved strips in front of the shed ----------
  {
    const cx = X(22.2), cz = Z(4.6); lm.umbrella = [cx, cz];
    cyl(out, 0.5, 0.5, 0.05, '#ffffff', cx, G + 0.74, cz); cyl(out, 0.04, 0.05, 0.74, DARK, cx, G + 0.37, cz); cyl(out, 0.24, 0.26, 0.04, DARK, cx, G + 0.02, cz);
    cyl(out, 0.025, 0.025, 2.4, STEEL, cx, G + 1.2, cz); const cone = add(out, new THREE.ConeGeometry(1.3, 0.5, 12), M('#e9574a', { roughness: 0.8 }), cx, G + 2.5, cz); cone.scale.y = 0.8;
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4, x = cx + Math.cos(a) * 0.85, z = cz + Math.sin(a) * 0.85; cyl(out, 0.19, 0.19, 0.05, WOOD2, x, G + 0.45, z); cyl(out, 0.025, 0.025, 0.43, DARK, x, G + 0.22, z); }
    wall(cx - 0.5, cz - 0.5, cx + 0.5, cz + 0.5);
    spots.push({ kind: 'table', x: cx - 0.85, z: cz, rot: Math.PI / 2, from: [cx - 0.85, cz + 1.5], y: G, sitting: true, doing: 'coffee' }, { kind: 'table', x: cx + 0.85, z: cz, rot: -Math.PI / 2, from: [cx + 0.85, cz + 1.5], y: G, sitting: true, doing: 'coffee' });
    for (const x of [24.7, 26.1]) flat(1.2, 3.5, '#cfcbc0', X(x), Z(4.75), G + 0.004); // the paved strips
  }

  // ---------- the trees: each a little different, with its crown free to sway ----------
  let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, between = (a, b) => a + rnd() * (b - a);
  const PALETTES = [['#4f9440', '#5da548', '#6cb352'], ['#3f8447', '#55a05a', '#6bb862'], ['#5f9a3a', '#78b348', '#8cc455'], ['#468a52', '#4f9d6a', '#62b27a']];
  const SHAPES = [ // big crowns as [x, y, z, radius]: round, tall and narrow, wide, in layers, lopsided
    [[0, 7, 0, 2.2], [1.4, 5, 0.5, 1.6], [-1.3, 4.6, -0.6, 1.7], [0.2, 8, 0.2, 1.3], [-0.5, 3.5, 1.1, 1.2], [1, 5.8, -1.3, 1.4]],
    [[0, 6.5, 0, 1.8], [0.3, 4.6, 0.2, 1.5], [-0.3, 8.2, 0, 1.2], [0.5, 3.4, -0.4, 1.1], [-0.6, 5.5, 0.4, 1.3]],
    [[0, 5.5, 0, 2.4], [1.8, 4.6, 0.4, 1.7], [-1.7, 4.4, -0.3, 1.7], [0.3, 7, 0, 1.5], [0.2, 3.6, 1.5, 1.2], [-0.5, 3.5, -1.4, 1.2]],
    [[0, 3.8, 0, 1.9], [0, 5.6, 0, 1.6], [0, 7.2, 0, 1.2], [1.3, 4.4, 0.8, 1.2], [-1.2, 4.8, -0.9, 1.3]],
    [[0.8, 6.6, 0.2, 2.1], [-1.2, 5, -0.5, 1.7], [1.9, 4.4, 0.9, 1.4], [-0.2, 8, 0, 1.2], [-1.8, 3.8, 1, 1.1]]];
  const crown = (g, amp, speed) => { merge(g); g.userData.alive = true; sway.push({ g, amp, speed, phase: rnd() * 6.28 }); }; // the crown joins into a few meshes, and stays free to move
  const tree = (x, z, k, trunkH, trunkR, blobs, palette, shape = 0) => { // blobs are [x, y, z, radius, flatten across]
    const g = at(out, x, z); g.position.y = G; g.scale.setScalar(k); g.rotation.y = rnd() * 6.28; cyl(g, trunkR * 0.7, trunkR, trunkH, '#7d5a3d', 0, trunkH / 2, 0);
    const top = new THREE.Group(); g.add(top);
    blobs.forEach(([bx, by, bz, br, f = 1], i) => leafy(top, br * between(0.9, 1.1), PALETTES[palette][i % 3], bx + between(-0.2, 0.2), by, bz + between(-0.2, 0.2), 1, 1, f));
    crown(top, 0.012 + 0.01 / k, between(0.7, 1.1));
    wall(x - trunkR * k - 0.1, z - trunkR * k - 0.1, x + trunkR * k + 0.1, z + trunkR * k + 0.1);
    return { k: +k.toFixed(3), colour: palette, shape };
  };
  const SIZES = [1, 1.14, 1.08, 0.95, 0.88], BIG_AT = [[35.3, 10.9], [46.5, 10.9], [46.5, 6.4], [28.4, 15.7], [12.4, 5.9]];
  lm.treeLooks = BIG_AT.map(([x, y], i) => tree(X(x), Z(y), TREE_K * SIZES[i], 6, 0.3, SHAPES[i], [0, 1, 2, 3, 0][i], i));
  lm.bigTrees = BIG_AT.map(([x, y]) => [X(x), Z(y)]);
  lm.tallTrees = [[34, 16], [45, 16]].map(([x, y], i) => { tree(X(x), Z(y), TREE_K * (i ? 1.05 : 0.95), 7, 0.2, [[0, 7.6, 0, 3.3, 0.3], [0, 9.6, 0, 1.8, 0.3]], i + 1); return [X(x), Z(y)]; }); // flat cut-outs, tall and thin
  lm.smallTrees = [[35.35, 6.45], [38.45, 6.3], [42.6, 6.3]].map(([x, y], i) => { tree(X(x), Z(y), between(0.9, 1.1), 2, 0.12, [[0, 2.7, 0, 1.15, 0.9]], i % 4); return [X(x), Z(y)]; });
  lm.saplings = [[31.1, 6.15], [31.1, 8.25], [31.1, 10.15], [29.1, 6.25], [29.1, 8.25]].map(([x, y], i) => { tree(X(x), Z(y), between(0.9, 1.15), 1.8, 0.05, [[0, 2.3, 0, 0.5]], (i + 1) % 4); return [X(x), Z(y)]; });

  // ---------- palms along the back wall ----------
  lm.palms = [23.4, 25.4, 27.4, 29.4, 31.0, 33.6, 36.0, 38.4, 40.8, 43.2, 45.6].map((px, n) => {
    const x = X(px), z = Z(18.2), g = at(out, x, z, n * 0.9); g.position.y = G; g.scale.setScalar(0.9 + (n % 3) * 0.12); cyl(g, 0.08, 0.13, 2.2, '#a8b56a', 0, 1.1, 0);
    const top = new THREE.Group(); g.add(top);
    for (let i = 0; i < 8; i++) { const h = new THREE.Group(); h.position.y = 2.15; h.rotation.set(0, i * 0.8, 0); top.add(h); const l = ball(h, 0.55, i % 2 ? '#5aa13a' : '#6db33f', 0, 0.1, 0.5); l.scale.set(0.28, 0.05, 1.1); l.rotation.x = -0.5 + (n % 3) * 0.2; }
    crown(top, 0.03, between(0.9, 1.4));
    wall(x - 0.14, z - 0.14, x + 0.14, z + 0.14); return [x, z];
  });

  return { landmarks: lm, spots };
}
