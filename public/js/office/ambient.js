// Life around the lot that has nothing to do with the records: birds, butterflies, cloud shadows, two field workers and a tricycle on the farm road.
// None of it is real information and none of it costs anything: it only makes the place feel lived in.
import * as THREE from '/vendor/three.module.min.js';
import { LOOKS } from '../ui.js';
import { LOT } from './lot.js';
import { M, STEEL, add, ball, box, cyl, tex } from './kit.js';
import { animate, person } from './people.js';

const MID = [(LOT.w + LOT.e) / 2, (LOT.n + LOT.s) / 2], ROAD = 13.2;

/** @param scene the scene, G the ground height. Call step(dt, mode) every frame, with mode 'day', 'evening' or 'night'. */
export function createAmbient(scene, G) {
  const group = new THREE.Group(); scene.add(group);
  const rnd = (() => { let s = 21; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(), between = (a, b) => a + rnd() * (b - a);

  // ---------- birds: a loose flock wheeling high over the lot ----------
  const birds = Array.from({ length: 6 }, (_, i) => {
    const g = new THREE.Group(), body = ball(g, 0.12, i % 3 ? '#f4f5f7' : '#2b2f3a', 0, 0, 0, { shadow: false }); body.scale.set(0.7, 0.6, 1.6);
    const wings = [-1, 1].map((s) => { const w = new THREE.Group(); g.add(w); box(w, 0.45, 0.02, 0.2, i % 3 ? '#e4e7ec' : '#3a3f4d', s * 0.23, 0, 0, { shadow: false }); return w; });
    group.add(g); return { g, wings, r: between(10, 26), h: between(13, 22), speed: between(0.14, 0.26) * (i % 2 ? 1 : -1), phase: rnd() * 6.28, flap: between(7, 10) };
  });

  // ---------- butterflies: small and fluttery, over the garden beds and the front hedge ----------
  const butterflies = [[12.8, -7.2], [-1, 8.6], [38, 8.2], [28, -2], [-2, -7.5]].map(([x, z], i) => {
    const g = new THREE.Group(), c = ['#f2a5c0', '#f6d55c', '#ffffff', '#8fb8f2', '#f0892f'][i];
    const wings = [-1, 1].map((s) => { const w = new THREE.Group(); g.add(w); box(w, 0.09, 0.005, 0.07, c, s * 0.045, 0, 0, { shadow: false }); return w; });
    group.add(g); return { g, wings, x, z, phase: rnd() * 6.28, speed: between(0.5, 0.9) };
  });

  // ---------- cloud shadows drifting over the ground ----------
  const shade = tex(128, 128, (c, w, h) => { const g = c.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(20,30,50,0.2)'); g.addColorStop(0.6, 'rgba(20,30,50,0.1)'); g.addColorStop(1, 'rgba(20,30,50,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  const clouds = [[-60, -10, 26, 16, 1.5], [10, 18, 30, 18, 1.2], [-20, 30, 22, 14, 1.8]].map(([x, z, w, d, speed]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, G + 0.045, z); m.renderOrder = 1; group.add(m); return { m, speed };
  });

  // ---------- two workers in the rice fields, walking slowly along the rows ----------
  const workers = [{ from: [6, -15.5], to: [24, -15.5], look: { ...LOOKS.manager, style: 'cap', shirt: '#6a8f4a' } }, { from: [-14.5, -4], to: [-14.5, 8], look: { skin: 2, hair: '#17131a', shirt: '#c9a23a', style: 'cap' } }].map((w, i) => (
    { p: person(group, { id: 'worker' + i, ...w.look }), x: w.from[0], y: G - 0.04, z: w.from[1], rot: 0, doing: 'stand', moving: true, stride: 0, wait: 0, since: 0, from: w.from, goal: w.to }));

  // ---------- a tricycle every minute or so, with the farm road to itself ----------
  const trike = new THREE.Group(); group.add(trike);
  box(trike, 0.5, 0.55, 0.9, '#d6392b', 0, 0.55, 0.3); box(trike, 0.58, 0.06, 1.0, '#f4f5f7', 0, 0.9, 0.3); box(trike, 0.5, 0.35, 0.05, '#cfe6f7', 0, 0.62, 0.77); box(trike, 0.14, 0.4, 0.5, '#2b2f3a', 0, 0.4, -0.45);
  for (const [x, z] of [[-0.3, 0.55], [0.3, 0.55], [0, -0.55]]) add(trike, new THREE.TorusGeometry(0.17, 0.05, 8, 16), M('#1d212b'), x, 0.2, z, { ry: Math.PI / 2 });
  cyl(trike, 0.01, 0.01, 0.5, STEEL, 0, 0.75, -0.7, { rz: Math.PI / 2 }); ball(trike, 0.05, '#fff3c4', 0, 0.45, 0.8); trike.scale.setScalar(1.5);
  const vehicle = { x: -80, running: false, dir: 1, wait: 6 }; trike.visible = false;

  const view = { birds: true, butterflies: true, workers: true, clouds: true, vehicle: false };
  let time = 0;
  function step(dt, mode) {
    time += dt; const day = mode === 'day', out = mode !== 'night';
    for (const b of birds) { b.g.visible = out; if (!out) continue; const a = time * b.speed + b.phase; b.g.position.set(MID[0] + Math.cos(a) * b.r, b.h + Math.sin(time * 0.7 + b.phase) * 1.2, MID[1] + Math.sin(a) * b.r * 0.6); b.g.rotation.y = -a + (b.speed > 0 ? 0 : Math.PI); b.wings[0].rotation.z = Math.sin(time * b.flap + b.phase) * 0.7; b.wings[1].rotation.z = -b.wings[0].rotation.z; }
    for (const b of butterflies) { b.g.visible = day; if (!day) continue; const a = time * b.speed + b.phase; b.g.position.set(b.x + Math.sin(a * 1.3) * 1.3, 0.7 + Math.sin(a * 2.1) * 0.3, b.z + Math.cos(a) * 1.1); b.g.rotation.y = a * 1.3; b.wings[0].rotation.z = Math.sin(time * 18 + b.phase) * 0.9; b.wings[1].rotation.z = -b.wings[0].rotation.z; }
    for (const c of clouds) { c.m.visible = day; if (!day) continue; c.m.position.x += c.speed * dt; if (c.m.position.x > 110) c.m.position.x = -90; }
    for (const a of workers) {
      a.p.g.visible = day; if (!day) continue;
      if (a.wait > 0) { a.wait -= dt; a.moving = false; a.doing = 'stretch'; a.since += dt; if (a.wait <= 0) { [a.from, a.goal] = [a.goal, a.from]; a.moving = true; a.doing = 'stand'; a.since = 0; } } else {
        const dx = a.goal[0] - a.x, dz = a.goal[1] - a.z, far = Math.hypot(dx, dz), go = Math.min(far, 0.5 * dt), want = Math.atan2(dx, dz);
        a.moving = true; a.x += dx / far * go; a.z += dz / far * go; a.stride += go; a.rot += Math.atan2(Math.sin(want - a.rot), Math.cos(want - a.rot)) * Math.min(1, dt * 4);
        if (far - go < 0.05) { a.wait = 5; a.since = 0; }
      }
      animate(a, time, dt || 1);
    }
    if (!vehicle.running) { vehicle.wait -= dt; if (vehicle.wait <= 0 && out) { vehicle.running = true; vehicle.dir = -vehicle.dir; vehicle.x = vehicle.dir > 0 ? -70 : 110; } }
    if (vehicle.running) { vehicle.x += vehicle.dir * 6 * dt; if (vehicle.x > 115 || vehicle.x < -75 || !out) { vehicle.running = false; vehicle.wait = 70; } }
    trike.visible = vehicle.running; trike.position.set(vehicle.x, G - 0.03, ROAD + (vehicle.dir > 0 ? 0.55 : -0.55)); trike.rotation.y = vehicle.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    Object.assign(view, { birds: out, butterflies: day, workers: day, clouds: day, vehicle: vehicle.running });
  }
  const round = (p) => [+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2)];
  return { group, step, info: () => ({ birds: birds.map((b) => round(b.g.position)), butterflies: butterflies.map((b) => round(b.g.position)), clouds: clouds.map((c) => round(c.m.position)), workers: workers.map((a) => [+a.x.toFixed(2), 0, +a.z.toFixed(2)]), vehicle: { x: +vehicle.x.toFixed(1), running: vehicle.running }, visible: { ...view } }) };
}
