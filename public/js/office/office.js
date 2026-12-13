// The live 3D office. It shows what the records say: who is at a desk, on the court or in bed.
import * as THREE from '/vendor/three.module.min.js';
import { OrbitControls } from '/vendor/OrbitControls.js';
import { EMPTY, LOOKS, tagHTML } from '../ui.js';
import { buildHouse } from './house.js';
import { closeCourt, courtSpots, guard, lamps, out, play } from './outside.js';
import { people, person } from './people.js';

const POSES = { desk: ['sit', 'stand'], court: ['play'], bed: ['sleep'] };
const LOOK = new THREE.Vector3(0.36, 1.1, 1).normalize();
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** @param on {{ onOpen(id), onMove() }} */
export function createOffice(stage, on) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.02;

  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, 0.5, 200), controls = new OrbitControls(camera, renderer.domElement);
  Object.assign(controls, { enableDamping: true, maxPolarAngle: 1.25, minPolarAngle: 0.15, minDistance: 4, maxDistance: 60 });

  // ---------- light ----------
  const sky = new THREE.HemisphereLight('#ffffff', '#b9bfcc', 1.9), sun = new THREE.DirectionalLight('#fff4e2', 2.3), reach = 17;
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 5;
  sun.position.set(reach * 0.5, reach * 1.5, reach * 0.8);
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.1, far: reach * 4 });
  const inside = new THREE.Group(); // the lights indoors, for the night
  for (const [x, z] of [[-2.2, -2], [-2.2, 3], [2.6, -3.6], [2.6, 3.6]]) { const l = new THREE.PointLight('#ffd9a0', 9, 8, 1.6); l.position.set(x, 1.9, z); inside.add(l); }
  scene.add(sky, sun, sun.target, inside);
  let dark = null;
  function light(night) {
    if (night === dark) return;
    dark = night; inside.visible = lamps.visible = night;
    scene.background = new THREE.Color(night ? '#1a2336' : '#a8c878');
    sky.color.set(night ? '#8ea3d6' : '#ffffff'); sky.groundColor.set(night ? '#3a4560' : '#b9bfcc'); sky.intensity = night ? 0.95 : 1.9;
    sun.color.set(night ? '#a9bdf5' : '#fff4e2'); sun.intensity = night ? 0.7 : 2.3;
    document.body.classList.toggle('night', night);
  }

  // ---------- the place and its people ----------
  const who = Object.fromEntries(Object.entries(LOOKS).map(([id, look]) => [id, { id, ...look }]));
  const house = buildHouse(who), { seats, width, depth } = house;
  guard(-width / 2 + house.door, depth / 2 + 0.45);
  for (const [id, [x, z, rot]] of Object.entries(courtSpots)) person(out, { ...who[id], pose: 'play', x, z, rot });
  scene.add(out, house.group);

  const tag = (id, className, html) => { const el = document.createElement('button'); el.className = className; el.dataset.who = id; el.innerHTML = html; stage.append(el); return el; };
  const agents = Object.fromEntries(Object.keys(LOOKS).map((id) => [id, { id, state: 'off', place: null, html: '', tag: tag(id, 'tag', ''), bodies: Object.fromEntries(Object.entries(POSES).map(([place, poses]) => [place, people.find((p) => p.id === id && poses.includes(p.pose))])) }]));
  const desks = seats.filter((s) => EMPTY[s.id]).map((s) => ({ ...s, tag: tag(s.id, 'tag empty', `<i></i>${EMPTY[s.id][0]}, empty desk`) }));
  const swish = document.createElement('div'); swish.className = 'bub'; swish.textContent = 'Swish!'; stage.append(swish);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.53, 48), new THREE.MeshBasicMaterial({ color: '#2d4688', transparent: true, opacity: 0.85 }));
  ring.rotation.x = -Math.PI / 2; ring.visible = false; scene.add(ring);

  const spot = new THREE.Vector3();
  const whereIs = (id) => { const a = agents[id]; return a?.place ? a.bodies[a.place].g.getWorldPosition(spot) : seats.find((s) => s.id === id)?.pos; };

  function update(view, now) {
    const hour = new Date(now).getHours();
    light(hour >= 18 || hour < 6); closeCourt(hour >= 22 || hour < 6);
    for (const a of Object.values(agents)) {
      const v = view[a.id], html = tagHTML(v);
      if (html !== a.html) a.tag.innerHTML = a.html = html;
      a.tag.className = `tag ${v.state}${open === a.id ? ' on' : ''}`; a.tag.dataset.place = v.place; a.state = v.state;
      if (v.place === a.place) continue;
      a.place = v.place;
      for (const [place, body] of Object.entries(a.bodies)) { body.g.visible = place === v.place; if (body.full) { body.full.visible = place === v.place; body.flat.visible = !body.full.visible; } }
      if (open === a.id) aim();
    }
    run(); if (!next) picture();
  }

  // ---------- camera ----------
  const size = new THREE.Vector2(), cam = { t: new THREE.Vector3(), d: 20, x: 0, y: 0 }, goal = { t: new THREE.Vector3(), d: 20, x: 0, y: 0 };
  let open = null, flying = false;
  const narrow = () => size.x <= 760;
  function free() { // the part of the screen that no menu or panel covers, in pixels
    const n = narrow();
    return { l: n ? 10 : 262, r: open && !n ? (size.x <= 1100 ? 412 : 442) : 10, t: n ? 70 : 16, b: open && n ? size.y * 0.62 + 16 : n ? 70 : 16 };
  }
  function place(c) { camera.position.copy(c.t).addScaledVector(LOOK, c.d); camera.lookAt(c.t); camera.setViewOffset(size.x, size.y, c.x, c.y, size.x, size.y); controls.target.copy(c.t); camera.updateMatrixWorld(); }
  function aim() {
    const f = free(), w = size.x - f.l - f.r, h = size.y - f.t - f.b, cx = f.l + w / 2, cy = f.t + h / 2, at = open && whereIs(open), mid = { x: 0, y: 0 };
    camera.clearViewOffset();
    if (at) { goal.t.copy(at).setY(0.45); goal.d = narrow() ? 15 : 12.5; ring.position.set(at.x, 0.02, at.z); } else {
      goal.t.set(0, 0.2, 0);
      const points = []; for (const x of [-13.6, width / 2 + 1]) for (const z of [-depth / 2 - 0.5, depth / 2 + 2]) for (const y of [0, 1.2]) points.push(new THREE.Vector3(x, y, z));
      const fits = (d) => {
        camera.position.copy(goal.t).addScaledVector(LOOK, d); camera.lookAt(goal.t); camera.updateMatrixWorld();
        const seen = points.map((p) => p.clone().project(camera)), xs = seen.map((v) => v.x), ys = seen.map((v) => v.y), [a, b, c, e] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
        mid.x = (a + b) / 2; mid.y = (c + e) / 2; return (b - a) / 2 * size.x < w * 0.97 && (e - c) / 2 * size.y < h;
      };
      let low = 4, high = 120; for (let i = 0; i < 30; i++) { const m = (low + high) / 2; if (fits(m)) high = m; else low = m; }
      fits(high); goal.d = high;
    }
    ring.visible = !!at && agents[open]?.place !== 'bed';
    goal.x = size.x / 2 + mid.x * size.x / 2 - cx; goal.y = size.y / 2 - mid.y * size.y / 2 - cy;
    flying = true; controls.maxDistance = Math.max(60, goal.d * 1.2);
  }
  function resize() { size.set(innerWidth, innerHeight); renderer.setSize(size.x, size.y); camera.aspect = size.x / size.y; camera.updateProjectionMatrix(); aim(); Object.assign(cam, { d: goal.d, x: goal.x, y: goal.y }); cam.t.copy(goal.t); place(cam); }
  addEventListener('resize', () => { resize(); if (!next) picture(); });
  controls.addEventListener('start', () => { flying = false; on.onMove(); });

  // clicking a person is the same as clicking their tag
  const ray = new THREE.Raycaster(), point = new THREE.Vector2(); let down = null;
  renderer.domElement.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    ray.setFromCamera(point.set(e.clientX / size.x * 2 - 1, 1 - e.clientY / size.y * 2), camera);
    const hit = Object.values(agents).filter((a) => a.place).map((a) => ({ id: a.id, hit: ray.intersectObject(a.bodies[a.place].g, true)[0] })).filter((h) => h.hit).sort((a, b) => a.hit.distance - b.hit.distance)[0];
    if (hit) on.onOpen(hit.id);
  });

  // ---------- drawing ----------
  const v3 = new THREE.Vector3(), onScreen = (v) => { v.project(camera); return { x: (v.x + 1) / 2 * size.x, y: (1 - v.y) / 2 * size.y }; };
  function tags() {
    const list = [];
    for (const a of Object.values(agents)) if (a.place) { a.bodies[a.place].head.getWorldPosition(v3); v3.y += a.place === 'bed' ? 1.5 : 0.32; list.push({ el: a.tag, first: 0, ...onScreen(v3) }); }
    for (const d of desks) list.push({ el: d.tag, first: 1, ...onScreen(v3.copy(d.pos).setY(0.82)) });
    list.sort((a, b) => a.first - b.first || b.y - a.y);
    for (const a of list) { a.w = a.el.offsetWidth; a.h = a.el.offsetHeight; a.x -= a.w / 2; a.y -= a.h; }
    for (let i = 1; i < list.length; i++) for (let pass = 0; pass < 4; pass++) for (let j = 0; j < i; j++) { // no two tags on top of each other
      const a = list[i], b = list[j]; if (a.x < b.x + b.w + 5 && b.x < a.x + a.w + 5 && a.y < b.y + b.h + 4 && b.y < a.y + a.h + 4) a.y = b.y - a.h - 4;
    }
    for (const a of list) a.el.style.transform = `translate(${a.x.toFixed(1)}px,${a.y.toFixed(1)}px)`;
  }
  function move(t) {
    const shot = play(t, Object.values(agents).filter((a) => a.place === 'court').map((a) => a.bodies.court));
    if (shot && !dark) { const p = onScreen(v3.copy(shot.g.position).setY(1.2)); swish.style.transform = `translate(${(p.x - 26).toFixed(1)}px,${(p.y - 30).toFixed(1)}px)`; }
    swish.style.opacity = shot && !dark && !still ? 1 : 0;
    for (const p of people) {
      const k = t + p.phase, busy = agents[p.id]?.state === 'working' ? 1 : 0.15;
      if (p.pose === 'sit') { p.arms[0].rotation.x = -1.15 + Math.sin(k * 11) * 0.06 * busy; p.arms[1].rotation.x = -1.15 + Math.cos(k * 12) * 0.06 * busy; p.head.rotation.y = Math.sin(k * 0.6) * 0.22; p.head.rotation.x = 0.06 + Math.sin(k * 0.9) * 0.04; }
      if (p.pose === 'stand') { p.arms[0].rotation.x = -0.9 + Math.sin(k * 3) * 0.25 * busy; p.arms[1].rotation.x = -0.9 + Math.cos(k * 2.6) * 0.25 * busy; p.head.rotation.x = 0.16; p.head.rotation.y = Math.sin(k * 0.7) * 0.3; }
      const lids = p.pose === 'sleep' ? 0.12 : (k % 4) < 0.12 ? 0.15 : 1.25; for (const e of p.eyes) e.scale.y = lids;
    }
  }

  let active = true, next = 0, last = 0;
  function frame(ms) {
    next = requestAnimationFrame(frame);
    if (ms - last < 30) return; // about 30 pictures a second is smooth enough, and easier on the battery
    const dt = Math.min(0.1, (ms - last) / 1000); last = ms;
    if (flying) {
      const k = still ? 1 : 1 - Math.exp(-dt * 5);
      cam.t.lerp(goal.t, k); for (const a of ['d', 'x', 'y']) cam[a] += (goal[a] - cam[a]) * k;
      place(cam);
      if (Math.abs(goal.d - cam.d) < 0.005 && cam.t.distanceTo(goal.t) < 0.002) flying = false;
    } else { controls.update(); cam.t.copy(controls.target); cam.d = camera.position.distanceTo(controls.target); }
    picture(ms);
  }
  function picture(ms = performance.now()) { move(still ? 0 : ms / 1000); tags(); renderer.render(scene, camera); }
  function run() { const should = active && !document.hidden; if (should && !next) next = requestAnimationFrame(frame); if (!should && next) { cancelAnimationFrame(next); next = 0; } }
  document.addEventListener('visibilitychange', run);

  stage.prepend(renderer.domElement); light(false); resize();
  return {
    update, whole: () => { open = null; aim(); },
    open(id) { open = id; for (const el of stage.querySelectorAll('.tag')) el.classList.toggle('on', el.dataset.who === id); aim(); },
    setActive(is) { active = is; run(); },
  };
}
