// The office building, from the measured floor plan, and its furniture.
import * as THREE from '/vendor/three.module.min.js';
import { DARK, M, STEEL, WHITE, WOOD, WOOD2, add, at, ball, box, cyl, glass, logoTex, merge, soft, tex } from './kit.js';

function chair(g, x, z, c = '#39425a', rot = 0) {
  const k = at(g, x, z, rot);
  soft(k, 0.32, 0.06, 0.32, c, 0, 0.27, 0); soft(k, 0.3, 0.34, 0.05, c, 0, 0.47, -0.16);
  cyl(k, 0.02, 0.02, 0.2, STEEL, 0, 0.15, 0); cyl(k, 0.14, 0.15, 0.03, DARK, 0, 0.03, 0);
}
function desk(g, w = 0.9, { top = WOOD, screen = '#79a7ff', screens = 1 } = {}) {
  soft(g, w, 0.045, 0.44, top, 0, 0.45, 0);
  for (const s of [-1, 1]) box(g, 0.04, 0.43, 0.38, WHITE, s * (w / 2 - 0.05), 0.215, 0);
  for (let i = 0; i < screens; i++) {
    const x = (i - (screens - 1) / 2) * 0.36;
    soft(g, 0.33, 0.2, 0.02, DARK, x, 0.6, 0.12, { rx: 0.06 });
    add(g, new THREE.PlaneGeometry(0.3, 0.17), M(screen, { emissive: screen, emissiveIntensity: 0.5 }), x, 0.6, 0.108, { ry: Math.PI, rx: 0.06, shadow: false });
    cyl(g, 0.015, 0.03, 0.05, STEEL, x, 0.49, 0.13);
  }
  box(g, 0.24, 0.012, 0.08, '#e8ebf1', 0, 0.48, -0.1);
  cyl(g, 0.026, 0.022, 0.06, '#e9574a', w / 2 - 0.1, 0.505, -0.06);
}
function station(root, x, z, rot, { w, who, chairC, ...o } = {}) {
  const g = at(root, x, z, rot);
  desk(g, w, o); chair(g, 0, -0.38, chairC);
  return g;
}
function reception(root, x, z, rot, r, who) {
  const g = at(root, x, z, rot);
  const arc = (r1, r2, h, c, y) => {
    const s = new THREE.Shape(); const a0 = 0.12 * Math.PI, a1 = 0.88 * Math.PI;
    s.absarc(0, 0, r2, a0, a1, false); s.absarc(0, 0, r1, a1, a0, true);
    const geo = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 40 });
    add(g, geo, M(c), 0, y, 0, { rx: Math.PI / 2 });
  };
  arc(r - 0.1, r, 0.5, WOOD2, 0.52); arc(r - 0.3, r + 0.03, 0.045, '#e9cfa9', 0.55); arc(r + 0.001, r + 0.012, 0.05, '#2d4688', 0.3);
  const s = at(g, 0.02, r - 0.17); soft(s, 0.3, 0.17, 0.02, DARK, 0, 0.65, 0);
  chair(g, 0, -0.02);
}
function plant(g, x, z, s = 1) {
  const k = at(g, x, z); k.scale.setScalar(s);
  cyl(k, 0.11, 0.08, 0.18, '#f0ece4', 0, 0.09, 0);
  for (let i = 0; i < 7; i++) { const a = i * 0.9; const l = ball(k, 0.1, i % 2 ? '#3f8f58' : '#2f7a4a', Math.cos(a) * 0.09, 0.32 + (i % 3) * 0.08, Math.sin(a) * 0.09); l.scale.set(0.7, 1.5, 0.7); l.rotation.z = Math.cos(a) * 0.5; }
}
function sofa(g, x, z, rot, c, w = 0.95) {
  const k = at(g, x, z, rot);
  soft(k, w, 0.2, 0.42, c, 0, 0.18, 0); soft(k, w, 0.28, 0.13, c, 0, 0.36, -0.18);
  for (const s of [-1, 1]) soft(k, 0.12, 0.3, 0.42, c, s * (w / 2), 0.24, 0);
}
function shelf(g, x, z, rot, w = 0.8, cols = ['#e9574a', '#f2b632', '#3d7be0', '#37a26b', '#f4f5f7']) {
  const k = at(g, x, z, rot);
  box(k, w, 1.0, 0.03, WOOD, 0, 0.5, -0.1);
  for (let r = 0; r < 4; r++) {
    box(k, w, 0.025, 0.22, WOOD, 0, 0.04 + r * 0.31, 0);
    if (r < 3) for (let i = 0; i < w / 0.1 - 1; i++) box(k, 0.06, 0.15 + ((i * 7 + r * 3) % 4) * 0.025, 0.15, cols[(i * 3 + r) % cols.length], -w / 2 + 0.1 + i * 0.1, 0.15 + r * 0.31, 0);
  }
}
const drawerTex = tex(256, 320, (c, w, h) => {
  c.fillStyle = '#1f4fa8'; c.fillRect(0, 0, w, h);
  const cell = (x, y, cw, ch) => { c.fillStyle = '#cfe0fb'; c.fillRect(x + 2, y + 2, cw - 4, ch - 4); c.fillStyle = '#fff'; c.fillRect(x + cw * .25, y + ch * .6, cw * .5, ch * .22); };
  for (let r = 0; r < 5; r++) for (let i = 0; i < 6; i++) cell(8 + i * 40, 8 + r * 32, 40, 32);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) cell(8 + i * 80, 174 + r * 46, 80, 46);
});
function cabinets(g, x, z, rot, n = 4) {
  const k = at(g, x, z, rot);
  for (let i = 0; i < n; i++) {
    const cx = (i - (n - 1) / 2) * 0.48;
    box(k, 0.45, 0.6, 0.13, '#1f4fa8', cx, 0.78, 0);
    add(k, new THREE.PlaneGeometry(0.43, 0.58), new THREE.MeshStandardMaterial({ map: drawerTex, roughness: 0.5 }), cx, 0.78, 0.067, { shadow: false });
  }
}
function crates(g, x, z, rot, cols = 4, rows = 3) {
  const k = at(g, x, z, rot);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const cx = (c - (cols - 1) / 2) * 0.33, cy = 0.13 + r * 0.265;
    box(k, 0.31, 0.25, 0.36, '#2f6fd6', cx, cy, 0);
    box(k, 0.25, 0.14, 0.02, '#163a78', cx, cy + 0.035, 0.175);
  }
}
/** A bed for one agent: the person and the full blanket show only while they sleep. */
function bed(g, x, z, rot, blanket, who) {
  const k = at(g, x, z, rot);
  soft(k, 0.62, 0.16, 1.2, WOOD, 0, 0.12, 0); soft(k, 0.58, 0.14, 1.14, WHITE, 0, 0.24, 0);
  soft(k, 0.4, 0.09, 0.24, '#ffffff', 0, 0.33, -0.42); soft(k, 0.62, 0.36, 0.06, WOOD2, 0, 0.26, -0.6);
  const full = soft(k, 0.62, 0.22, 0.68, blanket, 0, 0.36, 0.24), flat = soft(k, 0.62, 0.22, 0.68, blanket, 0, 0.36, 0.24); flat.scale.y = 0.5;
  full.userData.alive = flat.userData.alive = true;
  full.visible = false; return { full, flat };
}
function bench(g, x, z, rot, w = 1.1) {
  const k = at(g, x, z, rot);
  soft(k, w, 0.05, 0.42, '#f2b632', 0, 0.45, 0);
  for (const s of [-1, 1]) box(k, 0.05, 0.43, 0.36, DARK, s * (w / 2 - 0.06), 0.215, 0);
  const px = -w / 2 + 0.22; // 3D printer
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(k, 0.025, 0.32, 0.025, DARK, px + a * 0.13, 0.63, b * 0.13);
  box(k, 0.29, 0.03, 0.29, DARK, px, 0.79, 0); box(k, 0.24, 0.02, 0.24, STEEL, px, 0.49, 0);
  cyl(k, 0.03, 0.07, 0.11, '#e9574a', px, 0.555, 0); box(k, 0.06, 0.05, 0.06, STEEL, px, 0.68, 0);
  box(k, 0.17, 0.015, 0.12, '#1d7a4c', 0.08, 0.485, 0.05); box(k, 0.05, 0.02, 0.05, DARK, 0.08, 0.5, 0.05);
  soft(k, 0.12, 0.12, 0.12, '#3d7be0', w / 2 - 0.16, 0.535, -0.06); cyl(k, 0.035, 0.035, 0.12, '#e8ebf1', w / 2 - 0.3, 0.535, 0.08);
}
function board(g, x, z, rot, w = 0.8, logo = false, y = 0.86) {
  const k = at(g, x, z, rot);
  const h = logo ? w * 0.36 : w * 0.55;
  soft(k, w, h, 0.03, logo ? '#ffffff' : '#e8ebf1', 0, y, 0);
  if (logo) { add(k, new THREE.PlaneGeometry(w * 0.86, w * 0.86 * 0.34), new THREE.MeshBasicMaterial({ map: logoTex, transparent: true }), 0, y, 0.02, { shadow: false }); return; }
  box(k, w * 0.92, h * 0.86, 0.005, '#ffffff', 0, y, 0.015);
  ['#e9574a', '#f2b632', '#37a26b', '#3d7be0', '#e9574a', '#f2b632'].forEach((c, i) => box(k, 0.09, 0.09, 0.005, c, -w * 0.32 + (i % 3) * 0.14, y + 0.07 - Math.floor(i / 3) * 0.14, 0.02));
  box(k, w * 0.26, 0.015, 0.005, DARK, w * 0.26, y + 0.08, 0.02); box(k, w * 0.2, 0.015, 0.005, DARK, w * 0.23, y + 0.03, 0.02);
}
function tv(g, x, z, rot, w, colors) {
  const k = at(g, x, z, rot), h = w * 0.56;
  const t = tex(512, 288, (c, W, H) => { const gr = c.createLinearGradient(0, 0, W, H); gr.addColorStop(0, colors[0]); gr.addColorStop(1, colors[1]); c.fillStyle = gr; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(255,255,255,.92)'; for (let i = 0; i < 3; i++) { c.beginPath(); c.roundRect(36 + i * 152, 46, 134, 196, 12); c.fill(); }
    ['#e9574a', '#f2b632', '#2d4688'].forEach((q, i) => { c.fillStyle = q; c.beginPath(); c.roundRect(48 + i * 152, 58, 110, 110, 8); c.fill(); c.fillStyle = '#c3cad8'; c.fillRect(48 + i * 152, 184, 100, 10); c.fillRect(48 + i * 152, 204, 70, 10); }); });
  soft(k, w, h, 0.04, DARK, 0, 0.8, 0);
  add(k, new THREE.PlaneGeometry(w * 0.95, h * 0.91), new THREE.MeshBasicMaterial({ map: t }), 0, 0.8, 0.022, { shadow: false });
}
function rug(g, x, z, w, d, c) { add(g, new THREE.PlaneGeometry(w, d), M(c), x, 0.012, z, { rx: -Math.PI / 2, shadow: false }); }
function toilet(g, x, z, rot) { const k = at(g, x, z, rot); soft(k, 0.26, 0.26, 0.12, WHITE, 0, 0.4, -0.14); cyl(k, 0.13, 0.09, 0.26, WHITE, 0, 0.14, 0.04); cyl(k, 0.14, 0.14, 0.03, '#ffffff', 0, 0.285, 0.04); }
function sink(g, x, z, rot) { const k = at(g, x, z, rot); soft(k, 0.4, 0.4, 0.26, '#7fc3bd', 0, 0.2, 0); soft(k, 0.42, 0.04, 0.28, WHITE, 0, 0.42, 0); cyl(k, 0.012, 0.012, 0.1, STEEL, 0, 0.48, -0.09); }

// ---------- the house, from the measured plan (metres, outer north-west corner = 0,0) ----------
const W0 = 6.034, D0 = 7.01;
const OUT_H = 1.3, IN_H = 1.18;
const ROOMS = { // inner faces
  restroom: [0.15, 0.15, 1.85, 1.36, '#cfe6e4'], room2: [3.184, 0.15, 5.884, 2.25, '#f6e7bf'],
  sleep: [4.034, 2.40, 5.884, 4.35, '#dcd7f3'], inventory: [3.09, 4.50, 5.884, 6.86, '#d3e0f5'],
};
// solid wall and window runs: [from, to, isWindow]
const NORTH = [[0, 2.13], [2.93, W0]];
const SOUTH = [[0, 0.65], [0.65, 1.0, 1], [1.0, 1.1], [2.0, 2.1], [2.1, 2.45, 1], [2.45, 3.92], [3.92, 5.12, 1], [5.12, W0]];
const EAST = [[0, 0.79], [0.79, 1.66, 1], [1.66, 2.78], [2.78, 3.75, 1], [3.75, 4.91], [4.91, 5.79, 1], [5.79, D0]];
const WEST = [[0, 1.6], [1.6, 2.68, 1], [2.68, 4.88], [4.88, 5.96, 1], [5.96, D0]];
// partitions on their centre lines: [x0, z0, x1, z1, colour]
const INNER = [
  [2.94, 4.425, 3.14, 4.425, '#3d7be0'], [3.84, 4.425, 5.96, 4.425, '#3d7be0'], [3.015, 4.425, 3.015, 6.95, '#3d7be0'],
  [3.959, 2.325, 3.959, 2.55, '#7a6bd1'], [3.959, 3.35, 3.959, 4.425, '#7a6bd1'],
  [3.109, 2.325, 3.21, 2.325, '#f2b632'], [3.86, 2.325, 5.96, 2.325, '#f2b632'], [3.109, 0.08, 3.109, 2.325, '#f2b632'],
  [1.925, 1.11, 1.925, 1.435, '#37a7a0'], [1.925, 0.08, 1.925, 0.41, '#37a7a0'], [0.08, 1.435, 1.925, 1.435, '#37a7a0'],
];
const T = 0.14;
function outWall(g, axis, fixed, runs, s) {
  const put = (a, b, h, y, mat, t = T) => {
    const len = (b - a) * s, mid = (a + b) / 2 * s;
    axis === 'x' ? box(g, len, h, t, mat, mid, y, fixed) : box(g, t, h, len, mat, fixed, y, mid);
  };
  for (const [a, b, win] of runs) {
    put(a, b, 0.02, OUT_H + 0.01, '#c9cfda', T + 0.02);
    if (!win) { put(a, b, OUT_H, OUT_H / 2, WHITE); continue; }
    put(a, b, 0.42, 0.21, WHITE); put(a, b, 0.14, OUT_H - 0.07, WHITE);
    put(a, b, OUT_H - 0.56, 0.42 + (OUT_H - 0.56) / 2, glass('#9cc8f0', 0.34), 0.03);
    put((a + b) / 2 - 0.012 / s, (a + b) / 2 + 0.012 / s, OUT_H - 0.56, 0.42 + (OUT_H - 0.56) / 2, WHITE, 0.05);
    if (b - a < 0.5) for (const y of [1, 2, 3]) put(a, b, 0.03, 0.42 + (OUT_H - 0.56) * y / 4, WHITE, 0.05);
  }
}
function partition(g, x0, z0, x1, z1, c, s) {
  x0 *= s; x1 *= s; z0 *= s; z1 *= s;
  const along = Math.abs(x1 - x0) > Math.abs(z1 - z0), len = Math.max(Math.abs(x1 - x0), Math.abs(z1 - z0));
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const put = (h, y, mat, t) => along ? box(g, len, h, t, mat, cx, y, cz) : box(g, t, h, len, mat, cx, y, cz);
  put(0.4, 0.2, c, 0.06); put(IN_H - 0.42, 0.4 + (IN_H - 0.42) / 2, glass(c, 0.24), 0.025); put(0.03, IN_H, DARK, 0.05);
  const n = Math.max(1, Math.round(len / 0.95));
  for (let i = 0; i <= n; i++) { const d = -len / 2 + len * i / n; box(g, 0.035, IN_H - 0.4, 0.035, DARK, cx + (along ? d : 0), 0.4 + (IN_H - 0.4) / 2, cz + (along ? 0 : d)); }
}
function doorLeaf(g, x, z, len, rot, c) { const k = at(g, x, z, rot); box(k, len, 1.02, 0.035, c, len / 2, 0.51, 0); ball(k, 0.025, STEEL, len - 0.07, 0.5, 0.03); }
const floorTex = tex(256, 256, (c, w, h) => { c.fillStyle = '#f1f2f4'; c.fillRect(0, 0, w, h); c.strokeStyle = '#dfe2e8'; c.lineWidth = 3; c.strokeRect(0, 0, w, h); });
floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;

export function blueCorners(g, w, d, y0, y1) { // the blue columns on the four corners
  const h = y1 - y0, y = (y0 + y1) / 2, n = 0.62;
  for (const x of [0, 1]) for (const z of [0, 1]) { box(g, n, h, 0.03, '#24478f', x ? w - n / 2 + 0.015 : n / 2 - 0.015, y, z ? d + 0.015 : -0.015); box(g, 0.03, h, n, '#24478f', x ? w + 0.015 : -0.015, y, z ? d - n / 2 + 0.015 : n / 2 - 0.015); }
}
function house(s) {
  const g = new THREE.Group();
  box(g, W0 * s + 0.06, 0.4, D0 * s + 0.06, '#24478f', W0 * s / 2, -0.201, D0 * s / 2);
  blueCorners(g, W0 * s, D0 * s, 0, OUT_H + 0.021);
  const ft = floorTex.clone(); ft.repeat.set(W0 * s / 0.6, D0 * s / 0.6);
  add(g, new THREE.PlaneGeometry(W0 * s, D0 * s), new THREE.MeshStandardMaterial({ map: ft, roughness: 0.6 }), W0 * s / 2, 0.001, D0 * s / 2, { rx: -Math.PI / 2, shadow: false });
  for (const [x0, z0, x1, z1, c] of Object.values(ROOMS)) add(g, new THREE.PlaneGeometry((x1 - x0) * s, (z1 - z0) * s), M(c), (x0 + x1) / 2 * s, 0.004, (z0 + z1) / 2 * s, { rx: -Math.PI / 2, shadow: false });
  outWall(g, 'x', T / 2, NORTH, s); outWall(g, 'x', D0 * s - T / 2, SOUTH, s);
  outWall(g, 'z', W0 * s - T / 2, EAST, s); outWall(g, 'z', T / 2, WEST, s);
  for (const p of INNER) partition(g, ...p, s);
  // the logo on the front of the building, like a shop sign
  add(g, new THREE.PlaneGeometry(1.3 * s, 1.3 * s * 0.34), new THREE.MeshBasicMaterial({ map: logoTex, transparent: true }), 3.185 * s, 0.68, D0 * s + 0.012, { shadow: false });
  // open doors, hinged as on the plan
  doorLeaf(g, 3.14 * s, 4.5 * s, 0.7 * s, -Math.PI / 2, '#8d4a2c'); doorLeaf(g, 4.03 * s, 2.55 * s, 0.8 * s, 0, '#8d4a2c');
  doorLeaf(g, 3.21 * s, 2.25 * s, 0.65 * s, Math.PI / 2, '#8d4a2c'); doorLeaf(g, 1.85 * s, 0.41 * s, 0.7 * s, Math.PI, '#8d4a2c');
  doorLeaf(g, 2.93 * s, 0.15 * s, 0.8 * s, -Math.PI / 2, '#4b2a20'); doorLeaf(g, 2.0 * s, 6.86 * s, 0.9 * s, Math.PI / 2, '#7a3a1e');
  return g;
}

/** The measured floor plan, 1.6 times bigger, with everyone's desk and bed. */
export function buildHouse(WHO = {}) {
  const s = 1.6, g = house(s), seats = [], p = (x, z) => [x * s, z * s];
  const seat = (id, x, z, y = 0.95) => seats.push({ id, pos: new THREE.Vector3(x, y, z) });
  toilet(g, ...p(0.45, 0.35), 0); sink(g, ...p(1.15, 0.28), 0); plant(g, ...p(0.3, 1.2), 0.8);
  station(g, ...p(0.8, 2.25), Math.PI / 2, { w: 1.05, screens: 1, screen: '#55607a' }); shelf(g, 0.9 * s, 1.435 * s + 0.16, 0, 1.2); seat('scout', 0.8 * s - 0.2, 2.25 * s);
  rug(g, 1.6 * s, 3.75 * s, 2.5, 1.7, '#d7def0'); reception(g, 1.62 * s, 3.55 * s, 0, 0.85, WHO.manager); seat('manager', 1.62 * s, 3.55 * s);
  rug(g, 0.95 * s, 5.4 * s, 2.1, 1.9, '#fbdcd8');
  station(g, ...p(0.62, 5.35), Math.PI / 2, { w: 1.1, who: WHO.marketing, screens: 2, screen: '#ff9d92' }); seat('marketing', 0.62 * s - 0.1, 5.35 * s);
  station(g, ...p(2.2, 5.1), 0, { w: 1.05, screen: '#55607a' }); seat('shop', 2.2 * s, 5.1 * s);
  plant(g, ...p(0.32, 6.55), 1.3); plant(g, ...p(2.72, 6.6), 1.2); plant(g, ...p(2.78, 4.65), 1.1);
  tv(g, 0.15 * s + 0.03, 4.1 * s, Math.PI / 2, 1.25, ['#e9574a', '#f2b632']);
  bench(g, ...p(4.45, 1.45), 0, 1.5); seat('prototypes', 4.45 * s, 1.45 * s - 0.2);
  shelf(g, 3.9 * s, 0.15 * s + 0.14, 0, 1.2); board(g, 5.05 * s, 0.15 * s + 0.05, 0, 1.2); station(g, ...p(5.45, 1.35), -Math.PI / 2, { w: 0.95, screen: '#55607a' }); seat('tester', 5.45 * s, 1.35 * s);
  const beds = { manager: bed(g, 4.45 * s, 4.0 * s, 0, '#7a6bd1'), marketing: bed(g, 5.0 * s, 4.0 * s, 0, '#e58fb1'), prototypes: bed(g, 5.55 * s, 4.0 * s, 0, '#f0c14b') };
  rug(g, 5.0 * s, 3.1 * s, 1.9, 0.8, '#c8c0ee'); plant(g, ...p(5.7, 2.6), 0.9);
  cabinets(g, 4.95 * s, 4.5 * s + 0.03, 0, 4); crates(g, 4.1 * s, 6.6 * s, Math.PI, 6, 3);
  station(g, ...p(4.9, 5.65), 0, { w: 1.1, screen: '#55607a' }); plant(g, ...p(5.65, 6.6), 1.1); seat('stock', 4.9 * s, 5.65 * s);
  g.position.set(-W0 * s / 2, 0, -D0 * s / 2);
  for (const q of seats) q.pos.add(g.position);
  merge(g);
  // what nobody can walk through, as [x0, z0, x1, z1] on the plan
  const solid = [], wall = (axis, at, runs) => { for (const [a, b] of runs) solid.push(axis === 'x' ? [a * s, at - T / 2, b * s, at + T / 2] : [at - T / 2, a * s, at + T / 2, b * s]); };
  wall('x', T / 2, NORTH); wall('x', D0 * s - T / 2, SOUTH); wall('z', W0 * s - T / 2, EAST); wall('z', T / 2, WEST);
  for (const [a, b, c, d] of INNER) solid.push([Math.min(a, c) * s - 0.03, Math.min(b, d) * s - 0.03, Math.max(a, c) * s + 0.03, Math.max(b, d) * s + 0.03]);
  const block = (x, z, w, d) => solid.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2]);
  block(3.14 * s, 4.85 * s, 0.04, 0.7 * s); block(4.43 * s, 2.55 * s, 0.8 * s, 0.04); block(3.21 * s, 1.925 * s, 0.04, 0.65 * s); block(1.5 * s, 0.41 * s, 0.7 * s, 0.04); block(2.93 * s, 0.55 * s, 0.04, 0.8 * s); block(2.0 * s, 6.41 * s, 0.04, 0.9 * s);
  block(0.8 * s, 2.25 * s, 0.44, 1.05); block(0.8 * s - 0.42, 2.25 * s, 0.34, 0.34); block(0.9 * s, 1.435 * s + 0.16, 1.2, 0.24);
  block(1.62 * s, 3.55 * s + 0.42, 1.76, 0.9); block(1.62 * s, 3.55 * s - 0.05, 0.34, 0.36);
  block(0.62 * s, 5.35 * s, 0.44, 1.1); block(0.62 * s - 0.42, 5.35 * s, 0.34, 0.34); block(2.2 * s, 5.1 * s, 1.05, 0.44); block(2.2 * s, 5.1 * s - 0.42, 0.34, 0.34);
  for (const [x, z] of [[0.3, 1.2], [0.32, 6.55], [2.72, 6.6], [2.78, 4.65], [5.7, 2.6], [5.65, 6.6]]) block(x * s, z * s, 0.26, 0.26);
  block(4.45 * s, 1.45 * s, 1.5, 0.42); block(3.9 * s, 0.15 * s + 0.14, 1.2, 0.24); block(5.45 * s, 1.35 * s, 0.44, 0.95); block(5.45 * s + 0.42, 1.35 * s, 0.34, 0.34);
  for (const x of [4.45, 5, 5.55]) block(x * s, 4 * s, 0.62, 1.24);
  block(4.95 * s, 4.5 * s + 0.06, 1.92, 0.14); block(4.1 * s, 6.6 * s, 2, 0.4); block(4.9 * s, 5.65 * s, 1.1, 0.44); block(4.9 * s, 5.65 * s - 0.42, 0.34, 0.34);
  for (const r of solid) { r[0] += g.position.x; r[2] += g.position.x; r[1] += g.position.z; r[3] += g.position.z; }
  return { group: g, seats, beds, solid, width: W0 * s, depth: D0 * s, plan: (x, z) => [x * s + g.position.x, z * s + g.position.z] };
}
