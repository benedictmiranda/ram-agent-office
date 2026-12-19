// The lot, from the owner's photos and Sir Robert's 3D plan (see lot.js for how the plan's numbers become the lot's), with the unfinished parts finished.
import * as THREE from '/vendor/three.module.min.js';
import { DARK, M, STEEL, WHITE, WOOD, WOOD2, add, at, ball, box, cyl, glass, grain, logoTex, merge, soft, tex, water } from './kit.js';
import { blueCorners } from './house.js';
import { buildSecondHouse } from './second-house.js';
import { buildYard } from './yard.js';
import { LOT } from './lot.js';

const NAVY = '#24478f', STONE = '#e6e2d8', G = -0.36; // G: the ground is three steps below the floor
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, span = (a, b) => a + rnd() * (b - a);
export const GROUND = G, DOOR = -2.347, BACK = -0.779;

/** How high someone stands at a place: the floor, a step or the ground. */
export function height(x, z) {
  if (Math.abs(x) < 4.9 && Math.abs(z) < 5.66) return 0;
  if (Math.abs(x - DOOR) < 1.05 && z > 0) return z < 6.2 ? 0 : z < 6.55 ? -0.12 : z < 6.9 ? -0.24 : G;
  if (Math.abs(x - BACK) < 0.95 && z < 0) return z > -6.05 ? 0 : z > -6.35 ? -0.12 : z > -6.65 ? -0.24 : G;
  return G;
}

export function buildSite() {
  const sway = [], out = new THREE.Group(), solid = [], glow = new THREE.Group(); glow.userData.alive = true; out.add(glow);
  const block = (x, z, w, d) => solid.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2]);
  const flat = (w, d, mat, x, z, y) => add(out, new THREE.PlaneGeometry(w, d), typeof mat === 'string' ? M(mat, { roughness: 0.95 }) : mat, x, y, z, { rx: -Math.PI / 2, shadow: false });
  const tiled = (w, d, map, per, x, z, y) => { const t = map.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / per, d / per); return flat(w, d, new THREE.MeshStandardMaterial({ map: t, roughness: 0.92 }), x, z, y); };
  const halo = new THREE.SpriteMaterial({ map: tex(64, 64, (c, w, h) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,232,170,0.95)'); g.addColorStop(0.3, 'rgba(255,214,130,0.4)'); g.addColorStop(1, 'rgba(255,200,120,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  const bulb = (x, y, z, r = 0.09) => { // a lamp: the bulb, and at night a soft glow round it
    const b = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffe3a3' })); b.position.set(x, y, z); glow.add(b);
    const h = new THREE.Sprite(halo); h.position.set(x, y, z); h.scale.setScalar(r * 9); glow.add(h);
  };

  // ---------- ground, road and fields ----------
  const pavers = tex(256, 256, (c, w, h) => { c.fillStyle = '#d3cec1'; c.fillRect(0, 0, w, h); const tone = ['#ebe6da', '#e4dfd2', '#efebe1', '#e0dacb']; for (let r = 0; r < 4; r++) for (let i = -1; i < 3; i++) { c.fillStyle = tone[(r * 3 + i + 4) % 4]; c.fillRect(i * 128 + (r % 2) * 64 + 3, r * 64 + 3, 122, 58); } });
  const slab = tex(256, 256, (c, w, h) => { c.fillStyle = '#dcdad4'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c2bfb6'; c.lineWidth = 4; c.strokeRect(0, 0, w, h); });
  const rows = (soil, a, b, n = 8) => tex(256, 256, (c, w, h) => { c.fillStyle = soil; c.fillRect(0, 0, w, h); for (let j = 0; j < n; j++) for (let i = 0; i < 16; i++) { c.fillStyle = (i + j) % 2 ? a : b; c.beginPath(); c.ellipse(i * 16 + 8, (j + 0.5) * h / n, 8.5, h / n * 0.36, 0, 0, 7); c.fill(); } });
  flat(640, 640, '#a5c56a', 0, 0, G - 0.06);
  const deep = rows('#4c8a35', '#5f9f3f', '#57973a', 10), wet = rows('#a9c6bd', '#86bb52', '#7bb049', 7), plots = [rows('#7c9f45', '#a9c95a', '#9fc152', 8), rows('#86a048', '#bccf63', '#b2c75b', 8), rows('#6e9a42', '#93be53', '#89b54c', 8)];
  for (let i = -3; i < 4; i++) for (let j = 0; j < 4; j++) tiled(17.4, 10.6, deep, 3, i * 18 + 4, -18.6 - j * 11.2, G - 0.04);
  for (let i = 0; i < 4; i++) for (let j = -1; j < 2; j++) tiled(12.2, 7.1, wet, 3, -15.1 - i * 12.8, j * 7.6 + 0.4, G - 0.04);
  for (let i = -3; i < 4; i++) for (let j = 0; j < 4; j++) tiled(14.4, 8.6, plots[Math.abs(i * 2 + j) % 3], 3.2, i * 15 + 3, 24 + j * 9.2, G - 0.04);
  for (let i = 0; i < 3; i++) tiled(13, 21, deep, 3, 52 + i * 13.8, 0.5, G - 0.04);
  tiled(640, 3.6, slab, 3.6, 0, 13.2, G - 0.03); // the farm road, concrete from end to end
  flat(LOT.e - LOT.w, LOT.s - LOT.n, grain('#b4d277', LOT.e - LOT.w, LOT.s - LOT.n), (LOT.w + LOT.e) / 2, (LOT.n + LOT.s) / 2, G - 0.02); // lawn, inside the walls
  tiled(5, 5.6, slab, 2.5, (LOT.gate[0] + LOT.gate[1]) / 2, 8.6, G - 0.005); // the drive from the gate to the road
  tiled(10, 2.75, pavers, 1.3, -0.2, -7, G - 0.008); // back patio
  tiled(2.6, 14, pavers, 1.3, -6.2, -1.5, G - 0.008); // covered walk
  tiled(11.2, 1.5, pavers, 1.3, 0.2, 8.1, G - 0.008); tiled(2, 0.5, pavers, 1.3, DOOR, 7.1, G - 0.007); // path to the front door

  // ---------- walls, railing and gate ----------
  function fence(x0, z0, x1, z1, each = 2.42) {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / each)), along = Math.abs(x1 - x0) > 0.1, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const put = (h, t, c, y) => box(out, along ? len : t, h, along ? t : len, c, cx, G + y, cz);
    put(0.5, 0.14, WHITE, 0.25); put(0.12, 0.17, NAVY, 0.06); put(0.04, 0.2, '#d5dae4', 0.52); put(0.03, 0.035, NAVY, 0.98); put(0.03, 0.035, NAVY, 0.62);
    solid.push([Math.min(x0, x1) - 0.08, Math.min(z0, z1) - 0.08, Math.max(x0, x1) + 0.08, Math.max(z0, z1) + 0.08]);
    for (let i = 0; i <= n; i++) {
      const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n;
      box(out, 0.28, 1.12, 0.28, WHITE, x, G + 0.56, z); box(out, 0.36, 0.06, 0.36, NAVY, x, G + 1.15, z); block(x, z, 0.28, 0.28);
      if (i % 2 === 0) { cyl(out, 0.05, 0.06, 0.05, DARK, x, G + 1.2, z); ball(out, 0.085, '#fdf6e0', x, G + 1.29, z); bulb(x, G + 1.29, z, 0.092); }
      if (i < n) for (let b = 1; b < 9; b++) { const k = (i + b / 9) / n; box(out, 0.022, 0.38, 0.022, NAVY, x0 + (x1 - x0) * k, G + 0.8, z0 + (z1 - z0) * k, { shadow: false }); }
    }
  }
  fence(LOT.w, LOT.n, LOT.w, LOT.s); fence(LOT.w, LOT.n, LOT.e, LOT.n); fence(LOT.w, LOT.s, LOT.gate[0], LOT.s); fence(LOT.gate[1], LOT.s, LOT.e, LOT.s); fence(LOT.e, LOT.n, LOT.e, LOT.s);
  { // the sliding gate, open, and the name by the entrance
    const gx = LOT.gate[1] + 1.7, g = at(out, gx, LOT.s - 0.3); box(g, 3.3, 0.06, 0.05, NAVY, 0, G + 0.12, 0); box(g, 3.3, 0.06, 0.05, NAVY, 0, G + 1.02, 0); for (let i = 0; i <= 22; i++) box(g, 0.035, 0.9, 0.035, NAVY, -1.63 + i * 0.148, G + 0.57, 0); block(gx, LOT.s - 0.3, 3.3, 0.1);
    box(out, LOT.gate[1] - LOT.gate[0], 0.02, 0.08, STEEL, (LOT.gate[0] + LOT.gate[1]) / 2, G + 0.005, LOT.s);
    soft(out, 2.05, 0.74, 0.08, '#ffffff', 1.9, G + 0.72, LOT.s + 0.1); add(out, new THREE.PlaneGeometry(1.7, 0.58), new THREE.MeshBasicMaterial({ map: logoTex, transparent: true }), 1.9, G + 0.72, LOT.s + 0.146, { shadow: false });
  }

  // ---------- steps ----------
  for (const [x, w, s, zs] of [[DOOR, 2, 1, [6.2, 6.55, 6.9]], [BACK, 1.8, -1, [6.05, 6.35, 6.65]]]) {
    zs.forEach((z, i) => { const h = 0.36 - i * 0.12, d = z - 5.6; box(out, w, h, d, STONE, x, G + h / 2, s * (5.6 + d / 2)); box(out, w + 0.03, 0.025, 0.05, '#cfc9ba', x, G + h - 0.012, s * (z - 0.02)); });
    for (const e of [-1, 1]) block(x + e * (w / 2 + 0.02), s * 6.25, 0.05, 1.25);
  }
  for (const x of [DOOR - 1.32, DOOR + 1.32]) { // potted plants by the front door
    soft(out, 0.34, 0.36, 0.34, NAVY, x, G + 0.18, 6.0); block(x, 6, 0.34, 0.34);
    for (let i = 0; i < 6; i++) { const a = i * 1.05, l = ball(out, 0.13, i % 2 ? '#4c9a4f' : '#3a8346', x + Math.cos(a) * 0.1, G + 0.5 + (i % 3) * 0.09, 6.0 + Math.sin(a) * 0.1); l.scale.set(0.7, 1.4, 0.7); }
  }

  // ---------- the covered back patio: the steel frame, with its roof finished ----------
  {
    const y = 1.62, frame = M(NAVY, { roughness: 0.5 }), clear = glass('#eaf4ff', 0.09);
    box(out, 9.65, 0.03, 2.65, clear, -0.025, y + 0.05, -6.98, { shadow: false }); // the back patio's roof
    for (const z of [-8.25, -5.75]) box(out, 9.65, 0.05, 0.05, frame, -0.025, y, z);
    for (const x of [-4.9, -2.4, 0.1, 2.6, 4.6]) { box(out, 0.06, 0.06, 2.5, frame, x, y, -7); cyl(out, 0.04, 0.04, y - G, frame, x, (y + G) / 2, -8.25); block(x, -8.25, 0.1, 0.1); }
    for (const x of [-3.6, 1, 3.8]) bulb(x, y - 0.08, -7, 0.06);
    // the covered walk down the west side of the office, joined to the patio
    box(out, 2.6, 0.03, 13.8, clear, -6.15, y + 0.05, -1.7, { shadow: false });
    for (const z of [5.4, 3.06, 0.7, -1.65, -4, -6.35, -8.25]) { box(out, 2.6, 0.06, 0.06, frame, -6.15, y, z); cyl(out, 0.04, 0.04, y - G, frame, -7.3, (y + G) / 2, z); block(-7.3, z, 0.1, 0.1); }
    for (const x of [-7.3, -4.95]) box(out, 0.05, 0.05, 13.65, frame, x, y, -1.7);
    for (const z of [4.2, -0.5, -5.2]) bulb(-6.15, y - 0.08, z, 0.06);
  }
  { // the work table in the covered walk
    const g = at(out, -7.02, -2.83); soft(g, 0.48, 0.05, 1.4, WOOD, 0, G + 0.5, 0); for (const x of [-1, 1]) for (const z of [-1, 1]) box(g, 0.045, 0.48, 0.045, DARK, x * 0.19, G + 0.24, z * 0.62); box(g, 0.4, 0.03, 1.25, DARK, 0, G + 0.16, 0);
    soft(g, 0.3, 0.15, 0.26, '#c9402f', 0, G + 0.6, 0.45); box(g, 0.2, 0.02, 0.03, DARK, 0, G + 0.69, 0.45); cyl(g, 0.05, 0.05, 0.12, '#37a26b', -0.08, G + 0.58, 0.1); cyl(g, 0.045, 0.045, 0.1, '#f2b632', -0.1, G + 0.57, -0.05); box(g, 0.2, 0.03, 0.14, '#1d7a4c', 0.04, G + 0.54, -0.35);
    soft(g, 0.3, 0.2, 0.34, '#2f6fd6', 0, G + 0.28, -0.35); soft(g, 0.3, 0.2, 0.34, '#c9402f', 0, G + 0.28, 0.1); block(-7.02, -2.83, 0.5, 1.4);
  }
  { // the solar panel and its box
    const g = at(out, 6.3, -7.2), face = tex(256, 160, (c, w, h) => { c.fillStyle = '#1c3f86'; c.fillRect(0, 0, w, h); c.strokeStyle = '#dfe9fb'; c.lineWidth = 2; for (let i = 0; i <= 8; i++) { c.beginPath(); c.moveTo(i * 32, 0); c.lineTo(i * 32, h); c.stroke(); } for (let j = 0; j <= 4; j++) { c.beginPath(); c.moveTo(0, j * 40); c.lineTo(w, j * 40); c.stroke(); } });
    cyl(g, 0.34, 0.36, 0.08, STONE, 0, G + 0.04, 0); cyl(g, 0.045, 0.045, 1.5, WHITE, 0, G + 0.78, 0); soft(g, 0.32, 0.42, 0.18, '#ffffff', 0, G + 0.78, 0.1); box(g, 0.02, 0.08, 0.02, DARK, 0.1, G + 0.78, 0.2);
    const p = new THREE.Group(); p.position.set(0, G + 1.56, 0); p.rotation.x = 0.5; g.add(p); box(p, 1.16, 0.05, 0.76, '#e8ecf3', 0, 0, 0); add(p, new THREE.PlaneGeometry(1.08, 0.68), new THREE.MeshStandardMaterial({ map: face, roughness: 0.25 }), 0, 0.028, 0, { rx: -Math.PI / 2, shadow: false }); block(6.3, -7.2, 0.5, 0.5);
  }
  { // a bench at the back, against the north wall
    const w = 1.35, g = at(out, 1.2, -8); for (let i = 0; i < 3; i++) box(g, w, 0.035, 0.11, WOOD, 0, G + 0.26, -0.13 + i * 0.13); for (const y of [0.42, 0.54]) box(g, w, 0.09, 0.03, WOOD, 0, G + y, -0.23);
    for (const s of [-1, 1]) { box(g, 0.05, 0.26, 0.36, NAVY, s * (w / 2 - 0.12), G + 0.13, 0); box(g, 0.05, 0.36, 0.04, NAVY, s * (w / 2 - 0.12), G + 0.42, -0.25); } block(1.2, -8, w, 0.5);
  }

  // ---------- trees, bananas, garden ----------
  function tree(x, z, k = 1, c = ['#5f9f43', '#79b552']) { const g = at(out, x, z); g.position.y = G; g.scale.setScalar(k); cyl(g, 0.06, 0.09, 0.8, '#7d5536', 0, 0.35, 0); const a = ball(g, 0.6, c[0], 0, 1.1, 0); a.scale.y = 0.92; ball(g, 0.4, c[1], 0.2, 1.42, 0.16); }
  function banana(x, z, k = 1, fruit = false) {
    const g = at(out, x, z, span(0, 6)); g.position.y = G; g.scale.setScalar(k); cyl(g, 0.07, 0.11, 1.1, '#a8b56a', 0, 0.55, 0);
    const top = new THREE.Group(); g.add(top);
    for (let i = 0; i < 7; i++) { const h = new THREE.Group(); h.position.y = 1.05; h.rotation.set(0, i * 0.9, 0); top.add(h); const up = 0.5 + (i % 3) * 0.28; const l = ball(h, 0.5, i % 2 ? '#6db33f' : '#5aa13a', 0, 0.1 + Math.sin(up) * 0.4, 0.42); l.scale.set(0.3, 0.05, 1.05); l.rotation.x = -up + 0.35; }
    if (fruit) for (let i = 0; i < 8; i++) { const b = add(top, new THREE.CapsuleGeometry(0.028, 0.09, 3, 8), M('#f0c93a'), 0.14 + Math.cos(i * 1.57) * 0.05, 0.92 - Math.floor(i / 4) * 0.1, Math.sin(i * 1.57) * 0.05); b.rotation.z = 0.5; }
    merge(top); top.userData.alive = true; sway.push({ g: top, amp: 0.035, speed: span(1, 1.6), phase: span(0, 6.28) }); // the leaves move in the wind
    block(x, z, 0.24, 0.24);
  }
  banana(8.1, -7.8, 1.1, true); banana(-9.5, 2.1, 1); banana(-10.1, 3.1, 0.85); banana(-9.4, -3.4, 0.9); // the last three stand outside the west wall
  for (const [x, w] of [[11.4, 2.3], [14.1, 2.3]]) { // raised beds
    box(out, w, 0.2, 1.1, WOOD2, x, G + 0.1, -7.6); box(out, w - 0.1, 0.02, 1, '#6b4a33', x, G + 0.205, -7.6); block(x, -7.6, w, 1.1);
    for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) { const b = ball(out, 0.085, ['#6fb84a', '#4c9a4f', '#8bc85a'][(i + j) % 3], x - w / 2 + 0.22 + i * (w - 0.44) / 6, G + 0.27, -7.92 + j * 0.32); b.scale.y = 0.8; if (x > 12 && (i + j) % 3 === 0) ball(out, 0.035, '#e0442f', b.position.x + 0.05, G + 0.32, b.position.z + 0.05, { shadow: false }); }
  }
  for (let x = -24; x < 52; x += span(1.1, 1.7)) { const k = span(0.55, 0.95); tree(x, -11.8 + span(-0.35, 0.35), k, rnd() > 0.5 ? ['#4b8a3c', '#62a04a'] : ['#568f3a', '#6fae4b']); }
  for (let i = 5; i < 9; i++) { const x = -5 + i * 0.5; const b = ball(out, 0.19, '#5c9c43', x, G + 0.14, 8.95); b.scale.y = 0.85; ball(out, 0.04, i % 2 ? '#f2b632' : '#e9574a', x + 0.06, G + 0.3, 9.02, { shadow: false }); ball(out, 0.04, '#ffffff', x - 0.08, G + 0.28, 9.06, { shadow: false }); }
  tree(-20, 10.6, 1.1); tree(28, 10.6, 1.2);

  // ---------- under the big tree ----------
  { // a round table with three stools, coffee and turon
    const g = at(out, 8.5, 4.5); cyl(g, 0.42, 0.42, 0.05, WOOD, 0, G + 0.46, 0); cyl(g, 0.05, 0.07, 0.44, DARK, 0, G + 0.22, 0); cyl(g, 0.22, 0.24, 0.03, DARK, 0, G + 0.02, 0); cyl(g, 0.035, 0.03, 0.07, '#ffffff', 0.12, G + 0.52, 0.1); cyl(g, 0.1, 0.1, 0.015, '#ffffff', -0.1, G + 0.495, -0.06); for (let i = 0; i < 3; i++) soft(g, 0.1, 0.04, 0.045, '#c98a3c', -0.13 + i * 0.035, G + 0.52 + i * 0.012, -0.08 + i * 0.02);
    for (const [x, z] of [[-0.74, 0], [0.74, 0], [0, -0.74]]) { cyl(g, 0.17, 0.17, 0.045, WOOD2, x, G + 0.25, z); cyl(g, 0.03, 0.03, 0.23, DARK, x, G + 0.12, z); cyl(g, 0.12, 0.13, 0.02, DARK, x, G + 0.01, z); } block(8.5, 4.2, 1.8, 1.45);
  }
  function moto(x, z, rot, c) {
    const g = at(out, x, z, rot); g.position.y = G; for (const s of [-1, 1]) { add(g, new THREE.TorusGeometry(0.16, 0.038, 8, 22), M('#1d212b'), 0, 0.19, s * 0.4, { ry: Math.PI / 2 }); cyl(g, 0.05, 0.05, 0.06, STEEL, 0, 0.19, s * 0.4, { rz: Math.PI / 2 }); }
    soft(g, 0.15, 0.17, 0.32, STEEL, 0, 0.26, 0.02); soft(g, 0.17, 0.14, 0.3, c, 0, 0.44, 0.13); soft(g, 0.16, 0.07, 0.42, '#1d212b', 0, 0.45, -0.2); soft(g, 0.11, 0.06, 0.2, c, 0, 0.4, -0.42); cyl(g, 0.018, 0.018, 0.46, STEEL, 0, 0.4, 0.36, { rx: -0.35 }); cyl(g, 0.013, 0.013, 0.4, DARK, 0, 0.6, 0.27, { rz: Math.PI / 2 }); ball(g, 0.06, '#fff3c4', 0, 0.52, 0.38); cyl(g, 0.025, 0.03, 0.4, STEEL, 0.1, 0.17, -0.22, { rx: Math.PI / 2 }); block(x, z, 0.36, 1.1);
  }
  moto(6.4, 1.9, 0, '#2b2f3a'); moto(7.25, 1.9, 0, '#c9402f'); moto(8.1, 1.9, 0, '#8e97a6'); for (const x of [6, 6.83, 7.68, 8.53]) flat(0.05, 1.5, '#ffffff', x, 1.95, G + 0.002);
  for (let i = 0; i <= 16; i++) { const k = i / 16, x = 6.9 + 3.2 * k, z = 3.4 - 0.3 * k, y = 1.5 + 0.35 * k - Math.sin(k * Math.PI) * 0.5; ball(out, 0.03, '#fdf2cf', x, y, z, { shadow: false }); bulb(x, y, z, 0.045); if (i) { const q = (i - 1) / 16, X = 6.9 + 3.2 * q, Z = 3.4 - 0.3 * q, Y = 1.5 + 0.35 * q - Math.sin(q * Math.PI) * 0.5, w = cyl(out, 0.009, 0.009, Math.hypot(x - X, y - Y, z - Z), DARK, (x + X) / 2, (y + Y) / 2 + 0.02, (z + Z) / 2, { shadow: false }); w.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x - X, y - Y, z - Z).normalize()); } } // string lights

  // ---------- the house next door, as in Sir Robert's 3D plan ----------
  out.userData.windows = buildSecondHouse(out, G, block);
  if (false) {
    const xs = [-34, -14, 13.6, 34], wire = M('#49505f'); for (const x of xs) { cyl(out, 0.05, 0.07, 4.2, '#a9a295', x, G + 2.1, 17.6); box(out, 0.9, 0.06, 0.06, '#8c8577', x, G + 3.9, 17.6); }
    for (let i = 0; i < 3; i++) for (const s of [-0.36, 0.36]) for (let k = 0; k < 10; k++) { const p = (q) => [xs[i] + s + (xs[i + 1] - xs[i]) * q, G + 3.93 - Math.sin(q * Math.PI) * 0.55], [x0, y0] = p(k / 10), [x1, y1] = p((k + 1) / 10), len = Math.hypot(x1 - x0, y1 - y0); cyl(out, 0.008, 0.008, len, wire, (x0 + x1) / 2, (y0 + y1) / 2, 17.6, { rz: Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2, shadow: false }); }
  }
  // ---------- the two fish ponds ----------
  const ripples = [], fish = [], moving = new THREE.Group(); moving.userData.alive = true; out.add(moving);
  // corners go round the water; "areas" are the same shape as rectangles [x0, z0, x1, z1], for the fish and so nobody walks on it
  function pond(corners, areas, edge, bank, count, big, rise = 0) {
    const turn = Math.sign(corners.reduce((n, [x, z], i) => { const [X, Z] = corners[(i + 1) % corners.length]; return n + x * Z - X * z; }, 0));
    const out_ = (i) => { const [x, z] = corners[i], [X, Z] = corners[(i + 1) % corners.length], len = Math.hypot(X - x, Z - z); return [turn * (Z - z) / len, -turn * (X - x) / len]; }; // which way is outwards from side i
    const grown = (d) => corners.map(([x, z], i) => { const a = out_(i), b = out_((i + corners.length - 1) % corners.length); return new THREE.Vector2(x + d * (a[0] + b[0]), -(z + d * (a[1] + b[1]))); });
    const level = (d) => new THREE.ShapeGeometry(new THREE.Shape(grown(d)));
    const ring = (d0, d1, h, color) => { const s = new THREE.Shape(grown(d1)); s.holes.push(new THREE.Path(grown(d0))); add(out, new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }), M(color), 0, G - 0.01, 0, { rx: -Math.PI / 2 }); };
    if (rise) { ring(0, edge, rise, '#e6e2d8'); ring(0, edge + 0.01, 0.09, '#24478f'); const cap = new THREE.Shape(grown(edge + 0.035)); cap.holes.push(new THREE.Path(grown(-0.025))); add(out, new THREE.ExtrudeGeometry(cap, { depth: 0.05, bevelEnabled: false }), M('#c9c3b4'), 0, G - 0.01 + rise, 0, { rx: -Math.PI / 2 }); } // walls with a height
    else { ring(0, edge, 0.14, '#d9d3c4'); ring(edge, bank, 0.07, '#86b350'); } // or a stone edge, then a grass bank
    const surface = rise ? rise - 0.05 : 0.085;
    add(out, level(0.01), M('#2c6d74', { roughness: 0.9 }), 0, G + 0.006, 0, { rx: -Math.PI / 2, shadow: false });
    add(out, level(0.005), water('#7fcfdc', rise ? 0.6 : 0.5, 0.5, 0.5, ripples), 0, G + surface, 0, { rx: -Math.PI / 2, shadow: false });
    const inside = (i, keep) => { const [x0, z0, x1, z1] = areas[i % areas.length]; return [span(x0 + keep, x1 - keep), span(z0 + keep, z1 - keep)]; };
    for (let i = 0; i < (big ? 9 : 5); i++) { const [x, z] = inside(i, 0.3); cyl(out, rise ? 0.1 : 0.14, rise ? 0.1 : 0.14, 0.008, '#4f9d46', x, G + surface + 0.007, z, { shadow: false }); if (i % 3 === 0) ball(out, 0.045, '#f2a5c0', x + 0.02, G + surface + 0.035, z, { shadow: false }); }
    for (let i = 0; i < (rise ? 0 : 34); i++) { // reeds along the sides
      const n = i % corners.length, [x0, z0] = corners[n], [x1, z1] = corners[(n + 1) % corners.length], [ox, oz] = out_(n), k = span(0.08, 0.92), far = (edge + bank) / 2;
      for (let j = 0; j < 4; j++) add(out, new THREE.ConeGeometry(0.022, span(0.14, 0.3), 5), M(j % 2 ? '#5c9c43' : '#71ad4a'), x0 + (x1 - x0) * k + ox * far + span(-0.05, 0.05), G + 0.15, z0 + (z1 - z0) * k + oz * far + span(-0.05, 0.05), { rz: span(-0.3, 0.3), shadow: false });
    }
    for (let i = 0; i < count; i++) {
      const [x0, z0, x1, z1] = areas[i % areas.length], g = new THREE.Group(), c = ['#2f4149', '#f0892f', '#3d525b', '#f4efe2', '#2f4149'][i % 5];
      const body = ball(g, 0.09, c, 0, 0, 0, { shadow: false }); body.scale.set(0.6, 0.3, 1.3);
      add(g, new THREE.ConeGeometry(0.06, 0.1, 4), M(c), 0, 0, -0.155, { rx: Math.PI / 2, shadow: false }).scale.set(0.4, 1, 0.5);
      g.scale.setScalar(span(0.85, 1.25) * (big ? 1.7 : 0.95)); moving.add(g);
      fish.push({ g, y: rise ? surface - 0.035 : 0.048, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, rx: (x1 - x0) / 2 * span(0.3, 0.76), rz: (z1 - z0) / 2 * span(0.3, 0.72), speed: span(0.14, 0.34) * (big ? 0.6 : 0.8) * (i % 3 ? 1 : -1), phase: span(0, 6.28) });
    }
    for (const [x0, z0, x1, z1] of areas) solid.push([x0 - bank, z0 - bank, x1 + bank, z1 + bank]);
  }
  pond([[-7.5, 6.9], [-6.8, 6.9], [-6.8, 8.1], [-5.2, 8.1], [-5.2, 8.8], [-7.5, 8.8]], [[-7.5, 8.1, -5.2, 8.8], [-7.5, 6.9, -6.8, 8.8]], 0.14, 0.14, 8, false, 0.46); // the L in the front corner of the lot, against both fences: small and raised
  const lamp = (x, z) => { cyl(out, 0.03, 0.045, 1.3, DARK, x, G + 0.65, z); ball(out, 0.1, '#fdf6e0', x, G + 1.36, z); bulb(x, G + 1.36, z, 0.11); block(x, z, 0.1, 0.1); };
  lamp(21.9, 7.5); lamp(37.6, 7);
  const yard = buildYard(out, G, solid, ripples, sway);

  // ---------- the plant box, one line from the gate to the corner, with sprinklers ----------
  const heads = [], leaf = new THREE.SphereGeometry(1, 9, 7);
  for (const [x0, z0, x1, z1] of [[LOT.gate[1] + 3.6, LOT.s - 0.36, LOT.e - 0.07, LOT.s - 0.36]]) {
    const along = z0 === z1, len = along ? x1 - x0 : z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const bar = (h, w, c, y) => box(out, along ? len : w, h, along ? w : len, c, cx, G + y, cz);
    bar(0.3, 0.56, '#dcd7ca', 0.15); bar(0.04, 0.6, '#c9c3b4', 0.31); bar(0.02, 0.44, '#6b4a33', 0.335); bar(0.035, 0.035, '#2f6fd6', 0.36); // the last one is the water pipe
    block(cx, cz, along ? len : 0.56, along ? 0.56 : len);
    for (let i = 0, n = Math.floor(len / 0.34); i < n; i++) {
      const k = (i + 0.5) * len / n, side = (i % 2 ? 0.12 : -0.12) + span(-0.02, 0.02), x = along ? x0 + k : cx + side, z = along ? cz + side : z0 + k, l = add(out, leaf, M(['#6fb84a', '#4c9a4f', '#8bc85a'][i % 3]), x, G + 0.42, z), r = span(0.07, 0.11);
      l.scale.set(r, r * span(0.9, 1.5), r); if (i % 9 === 4) add(out, leaf, M('#f2b632'), x, G + 0.56, z, { shadow: false }).scale.setScalar(0.035);
    }
    for (let i = 0, n = Math.max(1, Math.round(len / 2.3)); i < n; i++) { const k = (i + 0.5) * len / n, x = along ? x0 + k : cx, z = along ? cz : z0 + k; cyl(out, 0.018, 0.018, 0.3, '#2f6fd6', x, G + 0.48, z); ball(out, 0.04, DARK, x, G + 0.64, z); heads.push({ x, z, along, phase: heads.length * 0.37 }); }
  }
  for (const x of [15.07, 15.62, 16.17, 16.72]) { box(out, 0.38, 0.34, 0.38, '#f4f5f7', x, G + 0.17, 3.88); for (let i = 0; i < 5; i++) { const l = ball(out, 0.09, i % 2 ? '#4c9a4f' : '#6fb84a', x + Math.cos(i * 1.26) * 0.08, G + 0.42 + (i % 3) * 0.08, 3.88 + Math.sin(i * 1.26) * 0.08); l.scale.set(0.7, 1.5, 0.7); } } // the white planters by the porch
  const DROPS = 16, spray = new THREE.InstancedMesh(new THREE.SphereGeometry(0.024, 5, 4), new THREE.MeshBasicMaterial({ color: '#cdeeff', transparent: true, opacity: 0.85, depthWrite: false }), heads.length * DROPS), drop = new THREE.Matrix4();
  spray.frustumCulled = false; moving.add(spray);
  function animate(t) { // fish swimming, the sprinklers spraying and the water drifting
    for (const m of ripples) m.offset.set(t * m.userData.speed[0], t * m.userData.speed[1]);
    for (const o of sway) { const a = t * o.speed + o.phase; o.g.rotation.z = Math.sin(a) * o.amp; o.g.rotation.x = Math.cos(a * 0.8) * o.amp * 0.7; } // the wind
    for (const f of fish) { const a = t * f.speed + f.phase; f.g.position.set(f.cx + Math.cos(a) * f.rx, G + f.y, f.cz + Math.sin(a) * f.rz); f.g.rotation.y = Math.atan2(-Math.sin(a) * f.rx * f.speed, Math.cos(a) * f.rz * f.speed) + Math.sin(t * 9 + f.phase) * 0.14; }
    heads.forEach((h, n) => {
      for (let i = 0; i < DROPS; i++) {
        const k = (t * 1.1 + i / DROPS + h.phase) % 1, run = (i % 2 ? 1 : -1) * k * (0.75 + (i % 5) * 0.07), across = Math.sin(i * 2.4) * 0.17 * k;
        spray.setMatrixAt(n * DROPS + i, drop.makeTranslation(h.x + (h.along ? run : across), G + 0.64 + 1.5 * k * (1 - k) - 0.28 * k, h.z + (h.along ? across : run)));
      }
    });
    spray.instanceMatrix.needsUpdate = true;
  }
  animate(0);

  merge(out);

  // ---------- the rest of the house, for looking at it from outside ----------
  const top = new THREE.Group(); {
    const w = 4.827, d = 5.608, t = 0.14, y0 = 1.3, hf = 1.65, hb = 1.15;
    const side = (x) => { const s = new THREE.Shape(); s.moveTo(-d, 0); s.lineTo(d, 0); s.lineTo(d, hf); s.lineTo(-d, hb); add(top, new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }), M(WHITE), x, y0, 0, { ry: -Math.PI / 2 }); };
    side(-w + t); side(w); box(top, w * 2, hf, t, WHITE, 0, y0 + hf / 2, d - t / 2); box(top, w * 2, hb, t, WHITE, 0, y0 + hb / 2, -d + t / 2);
    const corners = new THREE.Group(); corners.position.set(-w, 0, -d); top.add(corners); blueCorners(corners, w * 2, d * 2, y0, y0 + hb);
    for (const x of [-1, 1]) { box(top, 0.62, hf - 0.02, 0.03, NAVY, x * (w - 0.295), y0 + hf / 2, d + 0.015); box(top, 0.03, hf - 0.06, 0.62, NAVY, x * (w + 0.015), y0 + hf / 2 - 0.02, d - 0.295); }
    box(top, w * 2 - 1.2, 0.05, 0.03, '#e3e6ec', 0, 1.62, d + 0.015); for (const x of [-3.9, 3.9]) soft(top, 0.26, 0.14, 0.1, '#e8ebf1', x, 2.6, d + 0.07);
    const roof = new THREE.Group(); roof.position.set(0, y0 + (hf + hb) / 2 + 0.1, 0.2); roof.rotation.x = -Math.atan2(hf - hb, d * 2); top.add(roof);
    box(roof, w * 2 + 1.5, 0.12, d * 2 + 1.8, '#eef1f5', 0, 0, 0); box(roof, w * 2 + 1.56, 0.2, 0.06, '#ffffff', 0, -0.03, d + 0.92); for (let i = 0; i <= 24; i++) box(roof, 0.035, 0.03, d * 2 + 1.75, '#d8dde6', -w - 0.7 + i * (w * 2 + 1.4) / 24, 0.07, 0, { shadow: false });
    merge(top); top.visible = false;
  }

  const spots = [...yard.spots,
    { kind: 'table', x: 7.76, z: 4.5, rot: Math.PI / 2, from: [7.3, 4.5], y: G, sitting: true, doing: 'coffee' },
    { kind: 'table', x: 9.24, z: 4.5, rot: -Math.PI / 2, from: [9.8, 4.5], y: G, sitting: true, doing: 'coffee' },
    { kind: 'table', x: 8.5, z: 3.76, rot: 0, from: [8.3, 3.05], y: G, sitting: true, doing: 'coffee' },
    { kind: 'solar', x: 5.45, z: -7, rot: Math.PI / 2, doing: 'look' },
    { kind: 'fields', x: -3.6, z: -7.8, rot: Math.PI, doing: 'look' }, { kind: 'fields', x: 3.6, z: -7.8, rot: Math.PI, doing: 'look' },
    { kind: 'bench', x: -6.45, z: -2.83, rot: -Math.PI / 2, doing: 'tinker' },
    { kind: 'fields', x: -7.1, z: -0.1, rot: -Math.PI / 2, doing: 'look' }, { kind: 'fields', x: -7.1, z: 2.1, rot: -Math.PI / 2, doing: 'look' },
    { kind: 'garden', x: 9.6, z: -7.6, rot: Math.PI / 2, doing: 'water' }, { kind: 'garden', x: 15.9, z: -7.6, rot: -Math.PI / 2, doing: 'water' }, { kind: 'garden', x: 9.1, z: -7, rot: -2.25, doing: 'water' },
    { kind: 'moto', x: 8.75, z: 1.9, rot: -Math.PI / 2, doing: 'wipe' }, { kind: 'moto', x: 7.25, z: 2.75, rot: Math.PI, doing: 'wipe' },
    { kind: 'steps', x: DOOR - 0.62, z: 6.14, rot: 0, from: [DOOR - 0.62, 7.2], y: -0.27, sitting: true, doing: 'phone' },
    { kind: 'rest', x: 0.9, z: -8, rot: 0, from: [0.9, -7.4], y: G, sitting: true, doing: 'stand' }, { kind: 'rest', x: 1.5, z: -8, rot: 0, from: [1.5, -7.4], y: G, sitting: true, doing: 'phone' },
    { kind: 'pond', x: -6, z: 7.4, rot: 0, doing: 'feed' }, { kind: 'pond', x: -4.7, z: 8.45, rot: -Math.PI / 2, doing: 'look' },
    { kind: 'planter', x: 17, z: 8.4, rot: 0, doing: 'look' }, { kind: 'planter', x: 28, z: 8.4, rot: 0, doing: 'look' }, { kind: 'planter', x: 38.5, z: 8.4, rot: 0, doing: 'look' },
    { kind: 'road', x: 5.8, z: 10.7, rot: 0, doing: 'look' },
  ];
  return { group: out, top, solid, spots, glow, ripples, sway, surfaces: ['lawn', ...yard.landmarks.surfaces], landmarks: { ...yard.landmarks, pondL: [-7.5, 6.9, -5.2, 8.8] }, animate, night(on) { glow.visible = on; out.userData.windows.emissiveIntensity = on ? 0.9 : 0; } };
}
