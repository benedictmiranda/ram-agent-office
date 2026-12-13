// Everything around the office: the street, the rice field, the neighbours and the basketball court.
import * as THREE from '/vendor/three.module.min.js';
import { DARK, M, STEEL, WOOD, WOOD2, add, at, ball, box, cyl, glass, merge, soft, tex } from './kit.js';
import { person } from './people.js';

export const out = new THREE.Group();
const flat = (w, d, c, x, z, y = 0, o = {}) => add(out, new THREE.PlaneGeometry(w, d), typeof c === 'string' ? M(c, { roughness: 0.95, ...o }) : c, x, y, z, { rx: -Math.PI / 2, shadow: false });
flat(260, 260, '#a8c878', 0, 0, -0.16);
flat(21.4, 15.4, '#dcdad3', -4.2, 0.6, -0.125); // the lot
flat(260, 5, '#626873', 0, 11.3, -0.14); flat(5, 260, '#626873', 9.4, 0, -0.139);
flat(260, 1.1, '#cfcdc6', 0, 14.4, -0.135); 
for (let x = -60; x < 60; x += 2.2) if (x < 5.6 || x > 12.4) flat(1.1, 0.1, '#f2f2ee', x, 11.3, -0.13);
for (let z = -60; z < 60; z += 2.2) if (z < 7.6 || z > 14.6) flat(0.1, 1.1, '#f2f2ee', 9.4, z, -0.129);
for (let i = 0; i < 7; i++) { flat(0.3, 1.0, '#f2f2ee', 7.35 + i * 0.68, 7.9, -0.128); flat(1.0, 0.3, '#f2f2ee', 6.2, 9.15 + i * 0.7, -0.128); }
{ // rice field behind the house
  const t = tex(128, 128, (c, w, h) => { c.fillStyle = '#7fae45'; c.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { c.fillStyle = (i + j) % 2 ? '#9cca56' : '#93c14e'; c.beginPath(); c.ellipse(i * 16 + 8, j * 16 + 8, 5.5, 3.5, 0, 0, 7); c.fill(); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  for (let a = 0; a < 6; a++) for (let b = 0; b < 3; b++) { const tt = t.clone(); tt.repeat.set(4, 4); flat(8.6, 8.6, new THREE.MeshStandardMaterial({ map: tt, roughness: 1 }), 2 - a * 9.2, -12.8 - b * 9.2, -0.14); }
}
function tree(x, z, k = 1) { const g = at(out, x, z); g.scale.setScalar(k); cyl(g, 0.07, 0.1, 0.9, '#7d5536', 0, 0.35, 0); const a = ball(g, 0.62, '#6fae3e', 0, 1.2, 0); a.scale.y = 0.95; ball(g, 0.42, '#86c24d', 0.22, 1.5, 0.16); }
for (const [x, z, k] of [[-13.6, 7.6, 1], [-8.6, 7.7, 1.1], [-5.6, 7.6, 0.9], [5.9, 4.6, 1], [5.9, -1.5, 1.1], [5.9, -6.2, 0.9], [-20.6, -3.5, 1.2], [13.4, 4, 1.1], [13.6, -5, 1], [-3, 15.8, 1.1], [4.6, 15.9, 1]]) tree(x, z, k);
for (const x of [-11, -3.2, 4.4]) { const g = at(out, x, 8.5); cyl(g, 0.03, 0.04, 1.9, '#3c4352', 0, 0.8, 0); box(g, 0.1, 0.06, 0.36, '#3c4352', 0, 1.75, 0.14); }
function car(x, z, rot, c) { const g = at(out, x, z, rot); soft(g, 2.1, 0.42, 0.95, c, 0, 0.24, 0); soft(g, 1.15, 0.4, 0.82, '#29303f', -0.1, 0.58, 0); soft(g, 1.05, 0.06, 0.8, c, -0.1, 0.79, 0); for (const a of [-1, 1]) for (const b of [-1, 1]) cyl(g, 0.19, 0.19, 0.14, '#1d212b', a * 0.65, 0.06, b * 0.42, { rx: Math.PI / 2 }); box(g, 0.03, 0.1, 0.5, '#fff3c4', 1.06, 0.27, 0); }
car(8.2, 2.2, Math.PI / 2, '#c9402f'); car(2.8, 12.5, 0, '#f1f2f4');
{ // a tricycle waiting at the kerb
  const g = at(out, -1.2, 9.8, 0.04);
  for (const x of [-0.55, 0.6]) cyl(g, 0.23, 0.23, 0.09, '#1d212b', x, 0.1, 0, { rx: Math.PI / 2 });
  soft(g, 0.95, 0.2, 0.2, '#c9402f', 0, 0.38, 0); soft(g, 0.5, 0.08, 0.2, '#1d212b', -0.22, 0.52, 0); cyl(g, 0.02, 0.02, 0.5, STEEL, 0.48, 0.5, 0, { rz: 0.35 }); box(g, 0.04, 0.04, 0.5, STEEL, 0.4, 0.74, 0);
  soft(g, 0.95, 0.42, 0.62, '#2d6fd0', 0.05, 0.3, 0.58); for (const a of [-1, 1]) for (const b of [-1, 1]) cyl(g, 0.018, 0.018, 0.6, STEEL, 0.05 + a * 0.43, 0.76, 0.58 + b * 0.27); soft(g, 1.35, 0.07, 1.15, '#f2b632', -0.05, 1.08, 0.36); cyl(g, 0.2, 0.2, 0.09, '#1d212b', 0.05, 0.07, 0.93, { rx: Math.PI / 2 }); box(g, 0.6, 0.06, 0.4, '#e9574a', 0.1, 0.52, 0.56);
}
{ // sari-sari store
  const g = at(out, -17.6, -5.2, 0.25); box(g, 3.2, 1.5, 2.4, '#e8d9b8', 0, 0.6, 0); box(g, 3.6, 0.1, 2.9, '#8a949f', 0, 1.42, 0.1, { rx: 0.06 }); box(g, 2.2, 0.72, 0.06, '#3a2f2a', 0, 0.75, 1.2);
  for (let i = 0; i < 9; i++) box(g, 0.14, 0.26, 0.05, ['#e9574a', '#f2b632', '#37a26b', '#3d7be0'][i % 4], -0.92 + i * 0.23, 0.86, 1.25); for (let i = 0; i < 8; i++) box(g, 0.4, 0.03, 0.75, i % 2 ? '#ffffff' : '#e9574a', -1.4 + i * 0.4, 1.26, 1.55, { rx: 0.32 });
  soft(g, 2.3, 0.08, 0.4, WOOD, 0, 0.36, 1.35); soft(g, 1.2, 0.06, 0.3, WOOD2, 0.4, 0.1, 2.2);
}
// the court
export const CX = -10, HOOP = new THREE.Vector3(CX, 1.62, -4.35);
{
  const t = tex(512, 760, (c, w, h) => { c.fillStyle = '#c9815a'; c.fillRect(0, 0, w, h); c.fillStyle = '#3f8a72'; c.fillRect(w / 2 - 82, 18, 164, 236); c.strokeStyle = '#fff'; c.lineWidth = 6; c.strokeRect(18, 18, w - 36, h - 36); c.strokeRect(w / 2 - 82, 18, 164, 236); c.beginPath(); c.arc(w / 2, 254, 82, 0, 7); c.stroke(); c.beginPath(); c.arc(w / 2, 60, 212, 0.12, Math.PI - 0.12); c.stroke(); c.beginPath(); c.arc(w / 2, h - 18, 82, Math.PI, 0); c.stroke(); });
  flat(7.4, 11, new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 }), CX, 0.6, -0.118);
  cyl(out, 0.06, 0.07, 2, DARK, CX, 0.85, -5.15); box(out, 0.06, 0.06, 0.6, DARK, CX, 1.75, -4.9); soft(out, 1.25, 0.8, 0.05, '#ffffff', CX, 1.9, -4.62); box(out, 0.42, 0.3, 0.01, '#e9574a', CX, 1.78, -4.588); box(out, 0.36, 0.24, 0.012, '#ffffff', CX, 1.78, -4.586);
  add(out, new THREE.TorusGeometry(0.2, 0.018, 8, 28), M('#e4572e'), HOOP.x, HOOP.y, HOOP.z, { rx: Math.PI / 2 }); add(out, new THREE.CylinderGeometry(0.19, 0.12, 0.28, 12, 3, true), M('#ffffff', { wireframe: true }), HOOP.x, HOOP.y - 0.15, HOOP.z, { shadow: false });
  for (let i = 0; i <= 6; i++) cyl(out, 0.025, 0.025, 1.1, DARK, CX - 3.7 + i * 1.233, 0.42, -5.35); box(out, 7.4, 0.04, 0.03, DARK, CX, 0.96, -5.35); box(out, 7.4, 1.0, 0.012, glass('#2b3242', 0.22), CX, 0.44, -5.35);
  soft(out, 0.36, 0.07, 1.6, WOOD, CX - 3.4, 0.2, 2.4); box(out, 0.28, 0.3, 0.08, DARK, CX - 3.4, 0.02, 1.8); box(out, 0.28, 0.3, 0.08, DARK, CX - 3.4, 0.02, 3);
}

// scenery only, never tagged
const basketball = ball(out, 0.11, '#e07a2c', CX, 0.2, 0); basketball.userData.alive = true;
const neighbours = [
  person(out, { skin: 2, hair: '#17131a', shirt: '#3d7be0', pose: 'play', x: CX - 1.9, z: -1.6, rot: 2.5 }),
  person(out, { skin: 1, hair: '#2b1b14', shirt: '#c9402f', pose: 'play', x: CX + 1.7, z: -0.8, rot: -2.6 }),
  person(out, { skin: 3, hair: '#3a261c', shirt: '#37a26b', style: 'curly', pose: 'play', x: CX + 0.2, z: 1.6, rot: 3.1 }),
];
export const guard = (x, z) => person(out, { skin: 2, hair: '#17131a', shirt: '#33415e', style: 'cap', pose: 'guard', x, z });
export const courtSpots = { manager: [CX - 2.7, 2.6, 2.7], marketing: [CX + 2.6, 2.2, -2.7], prototypes: [CX - 0.9, 4.2, 3.0] };

export const lamps = new THREE.Group(); lamps.userData.alive = true; out.add(lamps);
for (const x of [-11, -3.2, 4.4]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), new THREE.MeshBasicMaterial({ color: '#ffe9b0' })); l.position.set(x, 1.7, 8.72); lamps.add(l); }

const toHoop = new THREE.Vector3(), hand = new THREE.Vector3();
export function closeCourt(closed) { basketball.visible = !closed; for (const p of neighbours) p.g.visible = !closed; }

/** Everyone on the court takes turns shooting. Returns whose shot just went in, for "Swish!". */
export function play(t, agents) {
  const all = [...neighbours, ...agents], n = t % 3.6, who = all[Math.floor(t / 3.6) % all.length], from = who.g.position;
  toHoop.set(HOOP.x - from.x, 0, HOOP.z - from.z).normalize();
  for (const p of all) {
    const up = p === who && n > 1.7 && n < 2.5;
    p.arms[0].rotation.x = p.arms[1].rotation.x = up ? -2.7 : p === who ? -0.7 : -0.15;
    p.body.position.y = up ? Math.sin((n - 1.7) / 0.8 * Math.PI) * 0.16 : 0;
  }
  hand.copy(from).addScaledVector(toHoop, 0.28);
  if (n < 1.7) basketball.position.set(hand.x, 0.02 + Math.abs(Math.sin(n * 7)) * 0.38, hand.z);
  else if (n < 2.7) { const k = n - 1.7; basketball.position.lerpVectors(hand.setY(1.05), HOOP, k); basketball.position.y += Math.sin(k * Math.PI) * 1.1; }
  else { const k = (n - 2.7) / 0.9; basketball.position.set(HOOP.x, Math.max(0, HOOP.y * (1 - k * k * 1.6)), HOOP.z + k * 0.4); }
  return n > 2.7 && n < 3.5 ? who : null;
}
merge(out);
