// The preview page: the place, the people, and a few buttons.
import * as THREE from 'three';
import { OrbitControls } from 'orbit';
import { buildHouse } from 'house';
import { GROUND, buildSite, height } from 'site';
import { animate, animateDog, dog, person } from 'people';
import { createDog } from 'dog';
import { paths } from 'walk';
import { createLife } from 'life';

const stage = document.querySelector('#stage'), LOOK = new THREE.Vector3(0.36, 1.1, 1).normalize(), $ = (q) => document.querySelector(q);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.02;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, 0.5, 260), controls = new OrbitControls(camera, renderer.domElement);
Object.assign(controls, { enableDamping: true, maxPolarAngle: 1.32, minPolarAngle: 0.15, minDistance: 4, maxDistance: 150 }); stage.prepend(renderer.domElement);

const sky = new THREE.HemisphereLight('#ffffff', '#b9bfcc', 1.9), sun = new THREE.DirectionalLight('#fff4e2', 2.3), reach = 27, MID = 15.8;
sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 4; sun.position.set(MID - reach * 0.5, reach * 1.5, reach * 0.75); sun.target.position.set(MID, 0, 0);
Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.1, far: reach * 4 });
const inside = new THREE.Group(); for (const [x, z, n = 9, y = 1.9, far = 8] of [[-2.2, -2], [-2.2, 3], [2.6, -3.6], [2.6, 3.6], [9.6, 1.3, 12, 1.7, 7], [8.4, 9.2, 10, 1.9, 8], [-6.2, -4, 7, 1.4, 8], [24.8, 8.6, 7, 1.5, 7], [-5.4, 9.4, 5, 1.2, 6]]) { const l = new THREE.PointLight('#ffd9a0', n, far, 1.6); l.position.set(x, y, z); l.userData.full = n; inside.add(l); }
scene.add(sky, sun, sun.target, inside);

const house = buildHouse({}), site = buildSite(), solid = [...house.solid, ...site.solid], plan = house.plan; scene.add(site.group, house.group, site.top);
const way = paths(solid, [-8, -10.8, 40, 13.2]), at = (x, z, more) => { const [a, b] = plan(x, z); return { x: a, z: b, y: 0, ...more }; };
const spots = [...site.spots,
  at(3.9, 0.6, { kind: 'books', rot: Math.PI, doing: 'read' }), at(5.05, 0.62, { kind: 'board', rot: Math.PI, doing: 'think' }),
  at(0.78, 4.4, { kind: 'tv', rot: -Math.PI / 2, doing: 'look' }), at(4.95, 4.9, { kind: 'parts', rot: Math.PI, doing: 'tinker' })];
const who = [
  { id: 'manager', name: 'Manager', look: { skin: 3, hair: '#2a1d18', shirt: '#2d4688', style: 'short' }, x: 7.3, z: 3.3, rot: 1.2, pace: 1.12, likes: { table: 2.2, garden: 1.6, steps: 1.4, books: 1.4, fields: 1.2 }, desk: at(1.62, 3.5625, { rot: 0, from: plan(1.62, 3.1), sitting: true, doing: 'type' }), bedX: 4.45 },
  { id: 'marketing', name: 'Marketing', look: { skin: 0, hair: '#4a2b1d', shirt: '#e9574a', style: 'long' }, x: 8.3, z: 4.2, rot: -1.6, pace: 1.22, likes: { pond: 1.8, planter: 1.4, fields: 1.4, table: 1.8, steps: 1.8, road: 1.4, garden: 1.4, bench: 0.4, moto: 0.4 }, desk: at(0.4075, 5.35, { rot: Math.PI / 2, from: plan(0.4, 4.8), sitting: true, doing: 'type' }), bedX: 5.0 },
  { id: 'prototypes', name: 'Prototypes', look: { skin: 1, hair: '#17131a', shirt: '#f2b632', style: 'phones' }, x: -5.6, z: -7.6, rot: 2.8, pace: 1.05, likes: { pond: 1.4, solar: 2.2, bench: 2.2, parts: 1.8, moto: 1.6, board: 1.6, table: 1.4 }, desk: at(4.45, 1.1875, { rot: 0, doing: 'build' }), bedX: 5.55 },
];
const tag = (kind, cls) => { const el = document.createElement(kind); el.className = cls; stage.append(el); return el; };
const agents = who.map((w) => ({ ...w, p: person(scene, { id: w.id, ...w.look }), bed: house.beds[w.id], sleep: at(w.bedX, 4.0, { kind: 'bed', rot: 0, from: plan(w.bedX, 3.45) }), tag: tag('button', 'tag'), bub: tag('div', 'bub') }));
const guard = { id: 'guard', p: person(scene, { id: 'guard', skin: 2, shirt: '#33415e', style: 'cap' }), x: 6.6, z: 10.55, rot: 0, pace: 0.8, beat: [[6.6, 10.55, 0], [10.2, 10.55, 0], [8.4, 9.9, 0]], bub: tag('div', 'bub') };
const life = createLife({ agents, guard, spots, way, height });
const kal = createDog({ way, height, people: life.everyone, area: [-6.9, -9.4, 38.2, 10.5], bed: [-0.3, 6.4], x: 5.8, z: 6.5 });
Object.assign(kal, { p: dog(scene), tag: tag('button', 'tag'), bub: tag('div', 'bub') });

// ---------- camera ----------
const size = new THREE.Vector2(), goal = { t: new THREE.Vector3(), d: 30, dir: LOOK }, cam = { t: new THREE.Vector3(), d: 30, dir: LOOK.clone() };
let follow = null, flying = true, roofOn = false, mode = 'day', moved = false;
const OUTSIDE = new THREE.Vector3(0.3, 0.5, 1).normalize(), TALL = new THREE.Vector3(1, 1.3, 0.14).normalize(); // a tall window looks along the lot
for (const a of [...agents, kal]) a.tag.onclick = () => { follow = a; flying = moved = true; paintButtons(); };
function whole() {
  const tall = size.x / size.y < 0.8, dir = tall ? TALL : roofOn ? OUTSIDE : LOOK, pts = []; for (const x of [-7.6, 39.2]) for (const z of [-10.4, 11.6]) for (const y of [GROUND, 1]) pts.push(new THREE.Vector3(x, y, z));
  const mid = new THREE.Vector3(MID, 0, 0.8), probe = new THREE.PerspectiveCamera(28, size.x / size.y, 0.5, 260); let lo = 5, hi = 120;
  for (let i = 0; i < 26; i++) { const d = (lo + hi) / 2; probe.position.copy(mid).addScaledVector(dir, d); probe.lookAt(mid); probe.updateMatrixWorld(); const s = pts.map((p) => p.clone().project(probe)); if (s.every((p) => Math.abs(p.x) < 0.98 && p.y < (tall ? 0.72 : 0.96) && p.y > -0.86)) hi = d; else lo = d; }
  goal.t.copy(mid); goal.d = roofOn && !tall ? hi * 0.9 : hi; goal.dir = dir; flying = true; moved = false;
}
function place() { camera.position.copy(cam.t).addScaledVector(cam.dir, cam.d); camera.lookAt(cam.t); controls.target.copy(cam.t); camera.updateMatrixWorld(); }
function resize() { size.set(innerWidth, innerHeight); renderer.setSize(size.x, size.y); camera.aspect = size.x / size.y; camera.updateProjectionMatrix(); if (!follow) { whole(); cam.t.copy(goal.t); cam.d = goal.d; place(); } }
addEventListener('resize', resize); controls.addEventListener('start', () => { flying = false; follow = null; moved = true; paintButtons(); });

// ---------- day, evening, night ----------
function light(m) {
  const dark = m !== 'day'; mode = m; inside.visible = dark; site.night(dark); life.setMode(m);
  scene.background = new THREE.Color(m === 'night' ? '#141c2d' : dark ? '#28324c' : '#a5c56a');
  sky.color.set(dark ? '#93a6d8' : '#ffffff'); sky.groundColor.set(dark ? '#3a4560' : '#b9bfcc'); sky.intensity = m === 'night' ? 0.75 : dark ? 1.05 : 1.9;
  sun.color.set(m === 'night' ? '#a9bdf5' : dark ? '#e6bfd6' : '#fff4e2'); sun.intensity = m === 'night' ? 0.55 : dark ? 0.8 : 2.3;
  inside.children.forEach((l, i) => { l.intensity = l.userData.full * (m === 'night' && i < 4 ? 0.22 : 1); }); // lights out, more or less, when everyone sleeps
}
function paintButtons() {
  for (const b of document.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed', b.dataset.mode === mode);
  $('#roof').textContent = roofOn ? 'Take the roof off' : 'Put the roof on'; $('#whole').hidden = !moved; $('#job').disabled = agents.every((a) => a.job);
}
for (const b of document.querySelectorAll('[data-mode]')) b.onclick = () => { light(b.dataset.mode); paintButtons(); };
$('#roof').onclick = () => { roofOn = !roofOn; site.top.visible = roofOn; sun.position.y = reach * (roofOn ? 0.8 : 1.5); follow = null; whole(); paintButtons(); };
$('#job').onclick = () => { const idle = agents.filter((a) => !a.job); if (idle.length) life.job(idle[Math.floor(Math.random() * idle.length)]); paintButtons(); };
$('#whole').onclick = () => { follow = null; whole(); paintButtons(); };

// ---------- drawing ----------
const v = new THREE.Vector3(), onScreen = (p) => { p.project(camera); return { x: (p.x + 1) / 2 * size.x, y: (1 - p.y) / 2 * size.y }; };
function labels() {
  const list = [], heads = [], px = size.y / (2 * Math.tan(Math.PI * 14 / 180) * cam.d) * 0.23;
  for (const a of [...life.everyone, kal]) {
    a.p.head.getWorldPosition(v); { const h = onScreen(v); heads.push({ key: a, x: h.x - px, y: h.y - px, w: px * 2, h: px * 2 }); }
    a.p.head.getWorldPosition(v); v.y += a === kal ? 0.2 : a.asleep ? 0.9 : 0.3; const s = onScreen(v);
    if (a.tag) {
      const text = a === kal ? (kal.doing === 'sleep' ? 'Asleep' : 'Dog') : a.job ? (a.job.started ? 'Pretend job' : 'Going to the desk') : a.asleep ? 'Asleep' : 'Off duty', cls = `tag${a.job?.started ? ' working' : ''}${follow === a ? ' on' : ''}`;
      if (a.told !== text) { a.told = text; a.tag.innerHTML = `<i></i>${a === kal ? 'Kal' : a.name}<span>${text}</span>`; } if (a.tag.className !== cls) a.tag.className = cls;
      list.push({ el: a.tag, key: a, first: 0, x: s.x, y: s.y });
    }
    const talk = s.x > 0 && s.x < size.x && s.y > 0 && s.y < size.y + 40 ? a.saying : null; // no bubbles from people out of view
    if (talk && a.heard !== talk) { a.heard = talk; a.bub.textContent = talk.text; a.bub.className = `bub show${talk.self ? ' self' : ''}`; }
    if (!talk && a.heard) { a.heard = null; a.bub.classList.remove('show'); }
    if (talk) list.push({ el: a.bub, key: a, first: 1, x: s.x, y: s.y, bub: true });
  }
  list.sort((a, b) => a.first - b.first || b.y - a.y);
  for (const a of list) { a.w = a.el.offsetWidth; a.h = a.el.offsetHeight; a.x -= a.w / 2; a.y -= a.h; if (a.bub) { const own = list.find((b) => b.key === a.key && !b.bub); if (own) a.y = own.y - a.h - 8; a.x = Math.max(8, Math.min(size.x - a.w - 8, a.x)); } }
  const hits = (a, b, m) => a.x < b.x + b.w + m && b.x < a.x + a.w + m && a.y < b.y + b.h + m && b.y < a.y + a.h + m;
  for (let i = 0; i < list.length; i++) for (let pass = 0; pass < 4; pass++) { const a = list[i]; for (const b of heads) if (b.key !== a.key && hits(a, b, 0)) a.y = b.y - a.h - 2; for (let j = 0; j < i; j++) if (hits(a, list[j], 4)) a.y = list[j].y - a.h - (a.bub ? 8 : 4); }
  for (const a of list) a.el.style.transform = `translate(${a.x.toFixed(1)}px,${a.y.toFixed(1)}px)`;
}
let last = 0, time = 0, slow = 0;
function frame(ms) {
  requestAnimationFrame(frame); if (ms - last < 30) return; const dt = Math.min(0.08, (ms - last) / 1000); last = ms; time += dt;
  life.step(dt); kal.step(dt, mode); site.animate(time); for (const a of life.everyone) animate(a, time, dt); animateDog(kal, time, dt);
  const k = 1 - Math.exp(-dt * 4.5);
  if (follow) { goal.t.set(follow.x, 0.2, follow.z); goal.d = 11; goal.dir = LOOK; flying = true; }
  if (flying) { cam.t.lerp(goal.t, k); cam.d += (goal.d - cam.d) * k; cam.dir.lerp(goal.dir, k).normalize(); place(); } else { controls.update(); cam.t.copy(controls.target); cam.d = camera.position.distanceTo(cam.t); cam.dir.copy(camera.position).sub(cam.t).normalize(); }
  labels(); renderer.render(scene, camera); if ((slow += dt) > 0.5) { slow = 0; paintButtons(); }
}
light('day'); resize(); paintButtons(); requestAnimationFrame(frame);
window.preview = { kal, life, agents, guard, way, solid, spots, light, height, renderer, look(x, z, d) { follow = null; goal.t.set(x, 0, z); goal.d = d; goal.dir = LOOK; flying = moved = true; }, follow(id) { [...agents, kal].find((a) => a.id === id).tag.click(); } };
