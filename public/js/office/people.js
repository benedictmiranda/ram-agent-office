// The little people: agents, players and the guard.
import * as THREE from '/vendor/three.module.min.js';
import { SKIN } from '../ui.js';
import { DARK, M, add, ball, box, cyl, soft } from './kit.js';

export const people = [];
export function person(parent, { skin = 0, hair = '#241b18', shirt = '#2d4688', style = 'short', pose = 'sit', x, z, rot = 0, y = 0, id }) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rot; g.userData.alive = true;
  const body = new THREE.Group(); g.add(body);
  const sk = M(SKIN[skin]), hr = M(hair, { roughness: 0.9 }), sh = M(shirt), pants = M('#2e3647');
  const sit = pose === 'sit';
  const by = 0.43, hy = by + 0.35;
  add(body, new THREE.CapsuleGeometry(0.115, 0.13, 6, 18), sh, 0, by, 0);
  const head = new THREE.Group(); head.position.set(0, hy, 0.01); body.add(head);
  const skull = ball(head, 0.2, sk, 0, 0, 0); skull.scale.set(1, 0.95, 0.96);
  const cap = add(head, new THREE.SphereGeometry(0.214, 26, 18, 0, Math.PI * 2, 0, Math.PI * 0.55), hr, 0, 0.012, -0.018, { rx: -0.42 });
  cap.scale.set(1, 0.98, 1); cap.visible = style !== 'cap';
  if (style === 'bun') ball(head, 0.085, hr, 0, 0.2, -0.1);
  if (style === 'long') soft(head, 0.36, 0.3, 0.14, hr, 0, -0.1, -0.13);
  if (style === 'curly') for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; ball(head, 0.085, hr, Math.cos(a) * 0.14, 0.15 + (i % 2) * 0.03, Math.sin(a) * 0.12 - 0.04); }
  if (style === 'cap') { add(head, new THREE.SphereGeometry(0.222, 26, 14, 0, Math.PI * 2, 0, Math.PI * 0.42), sh, 0, 0.015, -0.005, { rx: -0.1 }); box(head, 0.24, 0.02, 0.16, shirt, 0, 0.085, 0.22, { rx: 0.1 }); }
  if (style === 'phones') { add(head, new THREE.TorusGeometry(0.215, 0.018, 8, 28, Math.PI), M(DARK), 0, 0.02, 0); for (const s of [-1, 1]) cyl(head, 0.06, 0.06, 0.05, '#e9574a', s * 0.212, 0, 0, { rz: Math.PI / 2 }); }
  const eyes = [];
  for (const s of [-1, 1]) {
    if (pose === 'sleep') box(head, 0.045, 0.01, 0.01, DARK, s * 0.07, -0.01, 0.187);
    else { const e = ball(head, 0.024, DARK, s * 0.07, -0.005, 0.178); e.scale.set(0.85, 1.25, 0.5); eyes.push(e); }
  }
  const arms = [];
  for (const s of [-1, 1]) {
    const a = new THREE.Group(); a.position.set(s * 0.135, by + 0.08, 0);
    add(a, new THREE.CapsuleGeometry(0.036, 0.13, 4, 10), sh, 0, -0.08, 0);
    ball(a, 0.04, sk, 0, -0.18, 0);
    a.rotation.x = sit ? -1.15 : 0; a.rotation.z = sit ? -s * 0.12 : s * 0.1;
    body.add(a); arms.push(a);
  }
  for (const s of [-1, 1]) {
    const l = new THREE.Group(); l.position.set(s * 0.06, 0.29, sit ? 0.04 : 0);
    add(l, new THREE.CapsuleGeometry(0.05, 0.14, 4, 10), pants, 0, -0.1, 0);
    soft(l, 0.09, 0.06, 0.14, '#f2f2f2', 0, -0.25, 0.025);
    if (sit) l.rotation.x = -0.85;
    body.add(l);
  }
  if (pose === 'sleep') { body.rotation.x = -Math.PI / 2; body.position.set(0, 0.36, 0.42); }
  parent.add(g);
  const p = { g, body, head, arms, eyes, pose, id, phase: Math.random() * 9 };
  people.push(p);
  return p;
}
