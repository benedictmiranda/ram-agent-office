// The little people. One body each, with joints that move, so they can walk, sit, lie down and use things.
import * as THREE from '/vendor/three.module.min.js';
import { DARK, M, add, ball, box, cyl, soft } from './kit.js';

import { SKIN } from '../ui.js';
export function person(parent, { skin = 0, hair = '#241b18', shirt = '#2d4688', style = 'short', id }) {
  const g = new THREE.Group(); g.userData.alive = true;
  const body = new THREE.Group(); g.add(body);
  const sk = M(SKIN[skin]), hr = M(hair, { roughness: 0.9 }), sh = M(shirt), pants = M('#2e3647'), by = 0.43;
  add(body, new THREE.CapsuleGeometry(0.115, 0.13, 6, 18), sh, 0, by, 0);
  const head = new THREE.Group(); head.position.set(0, by + 0.35, 0.01); body.add(head);
  const skull = ball(head, 0.2, sk, 0, 0, 0); skull.scale.set(1, 0.95, 0.96);
  const cap = add(head, new THREE.SphereGeometry(0.214, 26, 18, 0, Math.PI * 2, 0, Math.PI * 0.55), hr, 0, 0.012, -0.018, { rx: -0.42 });
  cap.visible = style !== 'cap';
  if (style === 'long') soft(head, 0.36, 0.3, 0.14, hr, 0, -0.1, -0.13);
  if (style === 'cap') { add(head, new THREE.SphereGeometry(0.222, 26, 14, 0, Math.PI * 2, 0, Math.PI * 0.42), sh, 0, 0.015, -0.005, { rx: -0.1 }); box(head, 0.24, 0.02, 0.16, shirt, 0, 0.085, 0.22, { rx: 0.1 }); }
  if (style === 'phones') { add(head, new THREE.TorusGeometry(0.215, 0.018, 8, 28, Math.PI), M(DARK), 0, 0.02, 0); for (const s of [-1, 1]) cyl(head, 0.06, 0.06, 0.05, '#e9574a', s * 0.212, 0, 0, { rz: Math.PI / 2 }); }
  const eyes = [], arms = [], legs = [];
  for (const s of [-1, 1]) { const e = ball(head, 0.024, DARK, s * 0.07, -0.005, 0.178); e.scale.set(0.85, 1.25, 0.5); eyes.push(e); }
  const mouth = ball(head, 0.02, '#8c3b32', 0, -0.075, 0.172); mouth.scale.set(1.2, 0.2, 0.4);
  const ears = [-1, 1].map((s) => { const e = ball(head, 0.045, sk, s * 0.195, -0.015, 0); e.scale.set(0.45, 1, 0.8); return e; });
  const nose = ball(head, 0.026, sk, 0, -0.035, 0.192); nose.scale.set(0.8, 1, 0.9);
  const brows = [-1, 1].map((s) => { const b = box(head, 0.075, 0.014, 0.014, hair, s * 0.07, 0.065, 0.178, { rz: -s * 0.14, shadow: false }); b.userData.y = 0.065; return b; });
  if (style === 'short') soft(head, 0.2, 0.05, 0.06, hair, 0.01, 0.15, 0.13, { rx: 0.5 }); // a fringe
  const neck = cyl(body, 0.055, 0.062, 0.09, sk, 0, by + 0.2, 0.005);
  const collar = add(body, new THREE.TorusGeometry(0.082, 0.02, 8, 18), M('#f4f5f7'), 0, by + 0.178, 0.008, { rx: Math.PI / 2 });
  add(body, new THREE.TorusGeometry(0.117, 0.012, 6, 20), M('#3a2d25'), 0, by - 0.085, 0, { rx: Math.PI / 2 }); box(body, 0.04, 0.03, 0.012, '#c9a23a', 0, by - 0.085, 0.118); // belt and buckle
  box(body, 0.012, 0.15, 0.01, '#2d4688', 0, by + 0.1, 0.112, { rx: -0.1 }); const card = box(body, 0.055, 0.075, 0.008, '#ffffff', 0, by + 0.03, 0.118); box(card, 0.055, 0.02, 0.01, '#e9574a', 0, 0.027, 0); // the badge on its strap
  box(body, 0.05, 0.045, 0.008, new THREE.Color(shirt).offsetHSL(0, 0, 0.1), -0.065, by + 0.07, 0.115); // a pocket
  for (const s of [-1, 1]) {
    const a = new THREE.Group(); a.position.set(s * 0.135, by + 0.08, 0);
    add(a, new THREE.CapsuleGeometry(0.036, 0.13, 4, 10), sh, 0, -0.08, 0); ball(a, 0.04, sk, 0, -0.18, 0); body.add(a); arms.push(a);
    add(a, new THREE.TorusGeometry(0.038, 0.01, 6, 12), M('#f4f5f7'), 0, -0.145, 0, { rx: Math.PI / 2 }); ball(a, 0.016, sk, s * -0.025, -0.175, 0.032); // a cuff and a thumb
    const l = new THREE.Group(); l.position.set(s * 0.06, 0.29, 0);
    add(l, new THREE.CapsuleGeometry(0.05, 0.14, 4, 10), pants, 0, -0.1, 0); soft(l, 0.09, 0.06, 0.14, '#f2f2f2', 0, -0.25, 0.025); box(l, 0.095, 0.014, 0.15, '#3a3f4d', 0, -0.285, 0.025); ball(l, 0.036, '#e4e6ea', 0, -0.255, 0.085); body.add(l); legs.push(l); // a shoe with a sole and a toe cap
  }
  const held = {}, hold = (name, build) => { const h = new THREE.Group(); h.position.set(0, -0.19, 0.03); build(h); h.visible = false; arms[1].add(h); held[name] = h; };
  hold('mug', (h) => { cyl(h, 0.034, 0.03, 0.07, '#ffffff', 0, 0, 0.03, { rx: Math.PI / 2 }); });
  hold('phone', (h) => { box(h, 0.07, 0.015, 0.12, DARK, 0, 0, 0.03); box(h, 0.058, 0.005, 0.1, M('#9fd0ff', { emissive: '#6db3ff', emissiveIntensity: 0.7 }), 0, 0.011, 0.03); });
  hold('can', (h) => { cyl(h, 0.06, 0.07, 0.11, '#37a26b', 0, 0, 0.06, { rx: Math.PI / 2 }); cyl(h, 0.012, 0.018, 0.16, '#37a26b', 0, 0.07, 0.12, { rx: 0.4 }); });
  hold('cloth', (h) => { box(h, 0.1, 0.02, 0.08, '#ffffff', 0, 0, 0.02); });
  hold('book', (h) => { box(h, 0.16, 0.02, 0.12, '#e9574a', -0.1, 0, 0.04); box(h, 0.15, 0.012, 0.11, '#ffffff', -0.1, 0.014, 0.04); });
  hold('tool', (h) => { cyl(h, 0.014, 0.014, 0.08, '#e9574a', 0, 0, 0.03, { rx: Math.PI / 2 }); cyl(h, 0.006, 0.006, 0.07, '#aab2c0', 0, 0, 0.1, { rx: Math.PI / 2 }); });
  hold('ladle', (h) => { cyl(h, 0.01, 0.01, 0.2, '#aab2c0', 0, 0, 0.1, { rx: Math.PI / 2 }); ball(h, 0.032, '#aab2c0', 0, 0, 0.21); });
  hold('spoon', (h) => { cyl(h, 0.007, 0.007, 0.11, '#aab2c0', 0, 0, 0.06, { rx: Math.PI / 2 }); ball(h, 0.018, '#aab2c0', 0, 0, 0.12); });
  hold('feed', (h) => { soft(h, 0.09, 0.1, 0.07, '#c8a165', 0, 0, 0.03); });
  parent.add(g);
  return { id, g, body, head, arms, legs, eyes, mouth, ears, nose, brows, neck, collar, card, held, phase: Math.random() * 9 };
}

const HOLDS = { cook: 'ladle', eat: 'spoon', feed: 'feed', coffee: 'mug', phone: 'phone', water: 'can', wipe: 'cloth', read: 'book', tinker: 'tool' };
/** Moves every joint a little towards what the person is doing, so one thing flows into the next. */
export function animate(a, t, dt) {
  const p = a.p, k = t + p.phase, sit = a.sitting, talking = a.saying && !a.saying.self, doing = a.asleep ? 'sleep' : a.moving ? 'walk' : a.doing;
  let legL = sit ? -0.95 : 0, legR = legL, ax = [0.04, 0.04], az = [0.1, -0.1], hx = 0.02 + Math.sin(k * 0.8) * 0.03, hy = Math.sin(k * 0.55) * 0.3, up = Math.sin(k * 1.9) * 0.004, lean = 0;
  if (sit) ax = [-0.8, -0.8];
  if (doing === 'walk') { const w = a.stride * 5.2; legL = Math.sin(w) * 0.75; legR = -legL; ax = [-Math.sin(w) * 0.6, Math.sin(w) * 0.6]; up = Math.abs(Math.cos(w)) * 0.03; lean = 0.06; hy *= 0.5; }
  if (doing === 'type') { ax = [-1.15 + Math.sin(k * 11) * 0.06, -1.15 + Math.cos(k * 12) * 0.06]; hx = 0.08; }
  if (doing === 'build') { ax = [-0.9 + Math.sin(k * 3) * 0.25, -0.9 + Math.cos(k * 2.6) * 0.25]; hx = 0.2; }
  if (doing === 'tinker') { ax = [-0.85 + Math.sin(k * 2.2) * 0.14, -1 + Math.sin(k * 5) * 0.12]; hx = 0.24; hy *= 0.6; }
  if (doing === 'phone') { ax = [-0.95, -1.25]; az = [0.1, 0.22]; hx = 0.3; hy = 0.06 * Math.sin(k); }
  if (doing === 'read') { ax = [-1.15, -1.15]; az = [0.16, -0.02]; hx = 0.28; hy = Math.sin(k * 0.9) * 0.12; }
  if (doing === 'coffee') { const sip = Math.max(0, Math.sin(k * 0.9) - 0.7) / 0.3; ax = [sit ? -0.8 : 0.04, -1.05 - sip * 1.1]; az = [0.1, 0.12 + sip * 0.12]; hx = -0.1 * sip; }
  if (doing === 'cook') { ax = [-0.45, -1.05 + Math.sin(k * 3) * 0.14]; az = [0.1, Math.cos(k * 3) * 0.22]; hx = 0.24; hy *= 0.35; }
  if (doing === 'eat') { const bite = Math.max(0, Math.sin(k * 1.7) - 0.4) / 0.6; ax = [-0.85, -1 - bite * 1.05]; az = [0.1, 0.1 + bite * 0.24]; hx = 0.18 - bite * 0.16; hy *= 0.6; }
  if (doing === 'feed') { const toss = Math.max(0, Math.sin(k * 1.8)); ax = [-0.7, -0.5 - toss * 1.2]; az = [0.15, -0.1 - toss * 0.15]; hx = 0.24; }
  if (doing === 'water') { ax = [0.04, -1.05 + Math.sin(k * 1.6) * 0.12]; hx = 0.2; hy = Math.sin(k * 0.8) * 0.25; }
  if (doing === 'wipe') { ax = [-0.2, -1.1 + Math.sin(k * 5) * 0.2]; az = [0.1, Math.cos(k * 5) * 0.28]; hx = 0.22; lean = 0.14; hy *= 0.4; }
  if (doing === 'look') { ax = [0.55, 0.55]; az = [-0.3, 0.3]; hy = Math.sin(k * 0.4) * 0.6; hx = -0.05; }
  if (doing === 'think') { ax = [0.04, -2.1]; az = [0.1, 0.45]; hx = -0.06 + Math.sin(k * 0.7) * 0.05; hy = 0.12 + Math.sin(k * 0.5) * 0.2; }
  if (doing === 'stretch') { const s = 0.5 - 0.5 * Math.cos(Math.min(1, (a.since ?? 0) / 3.4) * Math.PI * 2); ax = [-2.95 * s, -2.95 * s]; az = [0.2, -0.2]; hx = -0.25 * s; up = 0.02 * s; }
  if (a.waving > 0) { ax[1] = -2.6; az[1] = 0.35 + Math.sin(t * 13) * 0.3; }
  if (talking && doing !== 'walk') { hx = 0.03 + Math.sin(k * 6) * 0.06; hy = 0; if (!HOLDS[doing]) { ax[0] = (sit ? -0.8 : -0.25) + Math.sin(k * 3.1) * 0.35; ax[1] = (sit ? -0.9 : -0.6) + Math.sin(k * 2.3 + 1) * 0.45; az = [0.2, -0.2]; } else ax[0] = -0.6 + Math.sin(k * 3.1) * 0.35; }
  if (a.lookAt) { let d = Math.atan2(a.lookAt.x - a.x, a.lookAt.z - a.z) - a.rot; d = Math.atan2(Math.sin(d), Math.cos(d)); hy = Math.max(-1.1, Math.min(1.1, d)); if (!talking) hx = 0.02 + Math.max(0, Math.sin(k * 2.2) - 0.75) * 0.5; }
  const e = 1 - Math.exp(-dt * 11), to = (o, key, v) => { o[key] += (v - o[key]) * e; };
  to(p.legs[0].rotation, 'x', legL); to(p.legs[1].rotation, 'x', legR);
  p.arms.forEach((arm, i) => { to(arm.rotation, 'x', a.asleep ? 0 : ax[i]); to(arm.rotation, 'z', a.asleep ? 0 : az[i]); });
  to(p.head.rotation, 'x', a.asleep ? 0 : hx); to(p.head.rotation, 'y', a.asleep ? 0 : hy);
  to(p.body.rotation, 'x', a.asleep ? -Math.PI / 2 : lean); to(p.body.position, 'y', a.asleep ? 0.36 : up); to(p.body.position, 'z', a.asleep ? 0.42 : 0);
  for (const [name, h] of Object.entries(p.held)) h.visible = !a.moving && !a.asleep && HOLDS[doing] === name;
  const lids = a.asleep ? 0.12 : (k % 4) < 0.12 ? 0.15 : 1.25; for (const eye of p.eyes) eye.scale.y = lids;
  p.mouth.scale.y = a.saying && !a.asleep ? 0.35 + Math.abs(Math.sin(k * 9)) * 0.9 : 0.2;
  const lift = a.saying && !a.asleep ? 0.012 + Math.abs(Math.sin(k * 5)) * 0.006 : 0; for (const b of p.brows) b.position.y = b.userData.y + lift; // the brows rise when they talk
  p.g.position.set(a.x, a.y, a.z); p.g.rotation.y = a.rot;
}

// ---------- the dog ----------
export function dog(parent) {
  const g = new THREE.Group(); g.userData.alive = true;
  const coat = M('#c58a4b', { roughness: 0.95 }), light = M('#efd9b4', { roughness: 0.95 }), dark = M('#3a2a20');
  const torso = new THREE.Group(); torso.position.set(0, 0.23, -0.12); g.add(torso);
  add(torso, new THREE.CapsuleGeometry(0.1, 0.2, 6, 16), coat, 0, 0, 0.12, { rx: Math.PI / 2 });
  ball(torso, 0.075, light, 0, -0.03, 0.24);
  const head = new THREE.Group(); head.position.set(0, 0.14, 0.28); torso.add(head);
  ball(head, 0.105, coat, 0, 0, 0); soft(head, 0.09, 0.07, 0.11, light, 0, -0.03, 0.1); ball(head, 0.024, dark, 0, -0.012, 0.16);
  const eyes = [-1, 1].map((s) => ball(head, 0.017, dark, s * 0.045, 0.025, 0.093));
  const ears = [-1, 1].map((s) => { const e = soft(head, 0.045, 0.11, 0.06, '#8a5a30', s * 0.098, 0.015, -0.01, { rz: s * 0.35 }); e.userData.rz = s * 0.35; return e; });
  const tongue = soft(head, 0.035, 0.012, 0.06, '#e58c9c', 0, -0.075, 0.175); tongue.visible = false;
  soft(head, 0.05, 0.05, 0.12, coat, 0, 0.02, 0.1); for (const s of [-1, 1]) { ball(head, 0.045, light, s * 0.07, -0.04, 0.06); ball(head, 0.015, '#8a5a30', s * 0.045, 0.062, 0.09); } // a muzzle, cheeks and brow spots
  soft(torso, 0.18, 0.05, 0.2, '#a86f38', 0, 0.09, 0.1); // a darker saddle patch
  add(torso, new THREE.TorusGeometry(0.082, 0.015, 8, 20), M('#d6392b'), 0, 0.07, 0.23, { rx: Math.PI / 2.6 }); ball(torso, 0.022, '#f2c230', 0, -0.015, 0.31);
  const tail = new THREE.Group(); tail.position.set(0, 0.05, -0.08); torso.add(tail);
  add(tail, new THREE.CapsuleGeometry(0.028, 0.16, 4, 10), coat, 0, 0.07, -0.07, { rx: -0.8 }); ball(tail, 0.03, light, 0, 0.14, -0.15); // a pale tip
  const legs = [];
  for (const [x, z] of [[-0.065, 0.13], [0.065, 0.13], [-0.07, -0.13], [0.07, -0.13]]) {
    const l = new THREE.Group(); l.position.set(x, 0.19, z); g.add(l);
    add(l, new THREE.CapsuleGeometry(0.033, 0.11, 4, 10), coat, 0, -0.085, 0); soft(l, 0.07, 0.04, 0.09, light, 0, -0.165, 0.015); ball(l, 0.018, dark, 0, -0.185, 0.04); legs.push(l); // and a dark toe pad
  }
  g.scale.setScalar(1.12); parent.add(g);
  return { g, torso, head, tail, legs, eyes, ears, tongue, phase: 2 };
}
/** Trot, sit, lie down, sniff and wag. */
export function animateDog(d, t, dt) {
  const p = d.p, w = d.stride * 11, sit = d.doing === 'sit', low = d.doing === 'lie' || d.doing === 'sleep';
  const swing = d.moving ? Math.sin(w) * (d.run ? 0.85 : 0.55) : 0;
  const legs = low ? [-1.45, -1.45, -1.45, -1.45] : sit ? [0, 0, -1.35, -1.35] : [swing, -swing, -swing, swing];
  const e = 1 - Math.exp(-dt * 10), to = (o, key, v) => { o[key] += (v - o[key]) * e; };
  p.legs.forEach((l, i) => { to(l.rotation, 'x', legs[i]); to(l.position, 'y', low ? 0.06 : sit && i > 1 ? 0.07 : 0.19); });
  to(p.torso.rotation, 'x', sit ? -0.62 : 0); to(p.torso.position, 'y', low ? 0.1 : sit ? 0.15 : 0.23 + (d.moving ? Math.abs(Math.cos(w)) * 0.025 : 0));
  to(p.head.rotation, 'x', d.doing === 'sniff' ? 0.95 + Math.sin(t * 8) * 0.08 : d.doing === 'sleep' ? 0.5 : sit ? 0.45 : 0);
  to(p.head.rotation, 'y', d.moving || d.doing === 'sleep' ? 0 : Math.sin(t * 0.7) * 0.5);
  p.tail.rotation.y = d.doing === 'sleep' ? 0 : Math.sin(t * (sit || d.moving ? 13 : 6)) * (low ? 0.3 : 0.6);
  for (const eye of p.eyes) eye.scale.y = d.doing === 'sleep' || (t % 3.6) < 0.1 ? 0.15 : 1;
  p.ears.forEach((ear, i) => to(ear.rotation, 'z', ear.userData.rz + (d.moving ? Math.sin(w * 2 + i * 1.5) * (d.run ? 0.5 : 0.22) : 0))); // the ears flop when it moves
  p.tongue.visible = !!d.run && d.doing !== 'sleep'; if (p.tongue.visible) p.tongue.scale.z = 1 + Math.sin(t * 14) * 0.2; // and the tongue is out when it runs
  p.g.position.set(d.x, d.y, d.z); p.g.rotation.y = d.rot;
}
