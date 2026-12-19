// The live 3D office. The tags show what the records say. The little people live on the owner's real lot:
// at the desk for a job, in bed at night, and otherwise about their day. Nothing here costs a Claude token.
import * as THREE from '/vendor/three.module.min.js';
import { OrbitControls } from '/vendor/OrbitControls.js';
import { EMPTY, tagHTML } from '../ui.js';
import { buildCast, wantOf } from './cast.js';
import { createAmbient } from './ambient.js';
import { createDog } from './dog.js';
import { buildHouse } from './house.js';
import { createLife } from './life.js';
import { animate, animateDog, dog, person } from './people.js';
import { GROUND, buildSite, height } from './site.js';
import { LOT } from './lot.js';
import { createSky, sunDirection } from './sky.js';
import { paths } from './walk.js';

const LOOK = new THREE.Vector3(0.36, 1.1, 1).normalize(), OUTSIDE = new THREE.Vector3(0.3, 0.5, 1).normalize(), TALL = new THREE.Vector3(1, 1.3, 0.14).normalize(); // a tall window looks along the lot
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MID = new THREE.Vector3((LOT.w + LOT.e) / 2, 0, (LOT.n + LOT.s) / 2), REACH = 27; // the middle of the lot, and how far the sun's shadows reach

/** @param on {{ onOpen(id), onMove() }} */
export function createOffice(stage, on) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.02;

  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, 0.5, 260), controls = new OrbitControls(camera, renderer.domElement);
  Object.assign(controls, { enableDamping: true, maxPolarAngle: 1.32, minPolarAngle: 0.15, minDistance: 4, maxDistance: 150 });

  // ---------- light ----------
  const around = createAmbient(scene, GROUND); // birds, butterflies, cloud shadows, field workers and a tricycle
  const heaven = createSky(scene); scene.fog = new THREE.Fog('#d7ebf6', 90, 250); // haze only far away, so the lot itself stays clear
  const MOON = new THREE.Vector3(-0.5, 1.5, 0.75).normalize(), WARM = new THREE.Color('#ffb98a'), WHITE = new THREE.Color('#fff4e2');
  const sky = new THREE.HemisphereLight('#ffffff', '#b9bfcc', 1.9), sun = new THREE.DirectionalLight('#fff4e2', 2.3);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 4;
  sun.position.set(MID.x - REACH * 0.5, REACH * 1.5, REACH * 0.75); sun.target.position.copy(MID);
  Object.assign(sun.shadow.camera, { left: -REACH, right: REACH, top: REACH, bottom: -REACH, near: 0.1, far: REACH * 4 });
  const inside = new THREE.Group(); // the lights indoors and by the paths, for the evening and the night
  for (const [x, z, n = 9, y = 1.9, far = 8] of [[-2.2, -2], [-2.2, 3], [2.6, -3.6], [2.6, 3.6], [8.4, 4, 12, 1.7, 7], [5.8, 7.6, 10, 1.9, 8], [-1, -7, 7, 1.4, 8], [21.9, 7.5, 7, 1.5, 7], [-5.8, 7.8, 5, 1.2, 6]]) {
    const l = new THREE.PointLight('#ffd9a0', n, far, 1.6); l.position.set(x, y, z); l.userData.full = n; inside.add(l);
  }
  scene.add(sky, sun, sun.target, inside);
  let mode = null, working = false, hourNow = 12; // 'day', 'evening' or 'night', from the laptop's clock
  function aimSun() { // the sun crosses the sky with the clock, and the moon stays up at night
    const d = mode === 'night' ? MOON : sunDirection(hourNow, roofOn ? 0.6 : 1);
    sun.position.copy(MID).addScaledVector(d, REACH * 1.8);
    if (mode === 'day') { const k = Math.min(1, Math.max(0, (d.y - 0.3) / 0.5)); sun.color.copy(WARM).lerp(WHITE, k); sun.intensity = 1.5 + 0.8 * k; }
  }
  function light(m, hour = 12) {
    const dark = m !== 'day', deep = m === 'night';
    if (m !== mode) {
      mode = m; inside.visible = dark; site.night(dark); life.setMode(m);
      scene.background = new THREE.Color(deep ? '#141c2d' : dark ? '#28324c' : '#a5c56a'); scene.fog.color.set(heaven.set(m));
      sky.color.set(dark ? '#93a6d8' : '#ffffff'); sky.groundColor.set(dark ? '#3a4560' : '#b9bfcc'); sky.intensity = deep ? 0.75 : dark ? 1.05 : 1.9;
      sun.color.set(deep ? '#a9bdf5' : dark ? '#e6bfd6' : '#fff4e2'); sun.intensity = deep ? 0.55 : dark ? 0.8 : 2.3;
      document.body.classList.toggle('night', dark);
    }
    hourNow = hour; aimSun();
    inside.children.forEach((l, i) => { l.intensity = l.userData.full * (deep && i < 4 && !working ? 0.22 : 1); }); // lights out in the house when nobody is up
  }

  // ---------- the place and its people ----------
  const house = buildHouse(), site = buildSite(), cast = buildCast(house, site), way = paths([...house.solid, ...site.solid], cast.bounds);
  scene.add(site.group, house.group, site.top);
  const el = (kind, className) => { const e = document.createElement(kind); e.className = className; stage.append(e); return e; };
  const tag = (id, className, html) => { const e = el('button', className); e.dataset.who = id; e.innerHTML = html; return e; };
  const agents = Object.fromEntries(cast.agents.map((a) => [a.id, Object.assign(a, { p: person(scene, { id: a.id, ...a.look }), state: 'off', place: null, html: '', tag: tag(a.id, 'tag', ''), bub: el('div', 'bub') })]));
  const guard = Object.assign(cast.guard, { p: person(scene, { id: 'guard', ...cast.guard.look }), bub: el('div', 'bub') });
  const life = createLife({ agents: Object.values(agents), guard, spots: cast.spots, way, height });
  const kal = Object.assign(createDog({ way, height, people: life.everyone, ...cast.kal }), { p: dog(scene), tag: el('button', 'tag dog'), bub: el('div', 'bub') });
  const desks = house.seats.filter((s) => EMPTY[s.id]).map((s) => ({ ...s, tag: tag(s.id, 'tag empty', `<i></i><span>${EMPTY[s.id][0]}, empty desk</span>`) }));
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.53, 48), new THREE.MeshBasicMaterial({ color: '#2d4688', transparent: true, opacity: 0.85 }));
  ring.rotation.x = -Math.PI / 2; ring.visible = false; scene.add(ring);

  const seen = new Set();
  function update(view, now) {
    const when = new Date(now), hour = when.getHours();
    working = Object.values(view).some((v) => v.state === 'working');
    light(hour >= 22 || hour < 6 ? 'night' : hour >= 18 ? 'evening' : 'day', hour + when.getMinutes() / 60);
    for (const a of Object.values(agents)) {
      const v = view[a.id], html = tagHTML(v);
      if (html !== a.html) a.tag.innerHTML = a.html = html;
      a.tag.className = `tag ${v.state}${open === a.id ? ' on' : ''}`; a.tag.dataset.place = v.place; a.state = v.state;
      const want = wantOf(v.state, v.place, hour);
      // the first time, or when nobody was watching, they are simply there. Otherwise they walk.
      life.set(a, want, v.state === 'working', !seen.has(a.id) || (a.want !== want && (still || !next)));
      seen.add(a.id);
    }
    run(); if (!next) picture();
  }

  // ---------- camera ----------
  const size = new THREE.Vector2(), cam = { t: new THREE.Vector3(), d: 30, x: 0, y: 0, dir: LOOK.clone() }, goal = { t: new THREE.Vector3(), d: 30, x: 0, y: 0, dir: LOOK.clone() };
  let open = null, follow = null, flying = false, roofOn = false;
  const narrow = () => size.x <= 760;
  function free() { // the part of the screen that no menu or panel covers, in pixels
    const n = narrow();
    return { l: n ? 10 : 262, r: open && !n ? (size.x <= 1100 ? 412 : 442) : 10, t: n ? 70 : 16, b: open && n ? size.y * 0.62 + 16 : n ? 70 : 16 };
  }
  function place(c) { camera.position.copy(c.t).addScaledVector(c.dir, c.d); camera.lookAt(c.t); camera.setViewOffset(size.x, size.y, c.x, c.y, size.x, size.y); controls.target.copy(c.t); camera.updateMatrixWorld(); }
  function aim() {
    const f = free(), w = size.x - f.l - f.r, h = size.y - f.t - f.b, cx = f.l + w / 2, cy = f.t + h / 2, mid = { x: 0, y: 0 };
    camera.clearViewOffset();
    if (follow) { goal.t.set(follow.x, 0.45, follow.z); goal.d = narrow() ? 15 : 12.5; goal.dir = LOOK; } else {
      const tall = size.x / size.y < 0.8, points = []; goal.t.copy(MID); goal.dir = tall ? TALL : roofOn ? OUTSIDE : LOOK;
      for (const x of [LOT.w, LOT.e]) for (const z of [LOT.n, LOT.s + 0.2]) for (const y of [GROUND, 1]) points.push(new THREE.Vector3(x, y, z));
      const fits = (d) => {
        camera.position.copy(goal.t).addScaledVector(goal.dir, d); camera.lookAt(goal.t); camera.updateMatrixWorld();
        const seen = points.map((p) => p.clone().project(camera)), xs = seen.map((v) => v.x), ys = seen.map((v) => v.y), [a, b, c, e] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
        mid.x = (a + b) / 2; mid.y = (c + e) / 2; return (b - a) / 2 * size.x < w * 0.97 && (e - c) / 2 * size.y < h;
      };
      let low = 4, high = 160; for (let i = 0; i < 30; i++) { const m = (low + high) / 2; if (fits(m)) high = m; else low = m; }
      fits(high); goal.d = roofOn && !tall ? high * 0.9 : high;
    }
    goal.x = size.x / 2 + mid.x * size.x / 2 - cx; goal.y = size.y / 2 - mid.y * size.y / 2 - cy;
    flying = true; controls.maxDistance = Math.max(150, goal.d * 1.2);
  }
  function resize() { size.set(innerWidth, innerHeight); renderer.setSize(size.x, size.y); camera.aspect = size.x / size.y; camera.updateProjectionMatrix(); aim(); Object.assign(cam, { d: goal.d, x: goal.x, y: goal.y }); cam.t.copy(goal.t); cam.dir.copy(goal.dir); place(cam); }
  addEventListener('resize', () => { resize(); if (!next) picture(); });
  controls.addEventListener('start', () => { flying = false; follow = null; on.onMove(); });
  kal.tag.onclick = () => { follow = kal; aim(); on.onMove(); };

  // clicking a person is the same as clicking their tag
  const ray = new THREE.Raycaster(), point = new THREE.Vector2(); let down = null;
  renderer.domElement.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    ray.setFromCamera(point.set(e.clientX / size.x * 2 - 1, 1 - e.clientY / size.y * 2), camera);
    const hit = Object.values(agents).map((a) => ({ id: a.id, hit: ray.intersectObject(a.p.g, true)[0] })).filter((h) => h.hit).sort((a, b) => a.hit.distance - b.hit.distance)[0];
    if (hit) on.onOpen(hit.id);
  });

  // ---------- drawing ----------
  const v3 = new THREE.Vector3(), onScreen = (p) => { p.project(camera); return { x: (p.x + 1) / 2 * size.x, y: (1 - p.y) / 2 * size.y }; };
  function labels() { // tags and speech, kept off each other and off the heads
    const list = [], heads = [], px = size.y / (2 * Math.tan(Math.PI * 14 / 180) * cam.d) * 0.23;
    for (const a of [...life.everyone, kal]) {
      a.p.head.getWorldPosition(v3); { const h = onScreen(v3); heads.push({ key: a, x: h.x - px, y: h.y - px, w: px * 2, h: px * 2 }); }
      a.p.head.getWorldPosition(v3); v3.y += a === kal ? 0.2 : a.asleep ? 0.9 : 0.3; const s = onScreen(v3);
      if (a === kal) {
        const text = kal.doing === 'sleep' ? 'Asleep' : 'Dog', cls = `tag dog${follow === kal ? ' on' : ''}`;
        if (a.told !== text) { a.told = text; a.tag.innerHTML = `<i></i>Kal<span>${text}</span>`; } if (a.tag.className !== cls) a.tag.className = cls;
      }
      if (a.tag) list.push({ el: a.tag, key: a, first: 0, x: s.x, y: s.y });
      const talk = s.x > 0 && s.x < size.x && s.y > 0 && s.y < size.y + 40 ? a.saying : null; // no bubbles from people out of view
      if (talk && a.heard !== talk) { a.heard = talk; a.bub.textContent = talk.text; a.bub.className = `bub show${talk.self ? ' self' : ''}`; }
      if (!talk && a.heard) { a.heard = null; a.bub.classList.remove('show'); }
      if (talk) list.push({ el: a.bub, key: a, first: 1, x: s.x, y: s.y, bub: true });
    }
    for (const d of desks) list.push({ el: d.tag, key: d, first: 2, ...onScreen(v3.copy(d.pos).setY(0.82)) });
    list.sort((a, b) => a.first - b.first || b.y - a.y);
    for (const a of list) { a.w = a.el.offsetWidth; a.h = a.el.offsetHeight; a.x -= a.w / 2; a.y -= a.h; if (a.bub) { const own = list.find((b) => b.key === a.key && !b.bub); if (own) a.y = own.y - a.h - 8; a.x = Math.max(8, Math.min(size.x - a.w - 8, a.x)); } }
    const hits = (a, b, m) => a.x < b.x + b.w + m && b.x < a.x + a.w + m && a.y < b.y + b.h + m && b.y < a.y + a.h + m;
    for (let i = 0; i < list.length; i++) for (let pass = 0; pass < 4; pass++) { const a = list[i]; for (const b of heads) if (b.key !== a.key && hits(a, b, 0)) a.y = b.y - a.h - 2; for (let j = 0; j < i; j++) if (hits(a, list[j], 4)) a.y = list[j].y - a.h - (a.bub ? 8 : 4); }
    for (const a of list) a.el.style.transform = `translate(${a.x.toFixed(1)}px,${a.y.toFixed(1)}px)`;
  }

  let active = true, next = 0, last = 0, time = 0;
  function picture(dt = 0) { // a dt of 0 is a still picture: everyone settles into their pose at once
    if (!still && dt) { time += dt; life.step(dt); kal.step(dt, mode); site.animate(time); around.step(dt, mode); }
    for (const a of life.everyone) animate(a, time, dt || 1);
    animateDog(kal, time, dt || 1);
    if (follow) { ring.visible = follow !== kal && !follow.asleep; ring.position.set(follow.x, (follow.y ?? 0) + 0.02, follow.z); } else ring.visible = false;
    heaven.follow(camera); labels(); renderer.render(scene, camera);
  }
  function frame(ms) {
    next = requestAnimationFrame(frame);
    if (ms - last < 30) return; // about 30 pictures a second is smooth enough, and easier on the battery
    const dt = Math.min(0.08, (ms - last) / 1000); last = ms;
    if (follow) goal.t.set(follow.x, 0.45, follow.z);
    if (flying) {
      const k = still ? 1 : 1 - Math.exp(-dt * 5);
      cam.t.lerp(goal.t, k); for (const a of ['d', 'x', 'y']) cam[a] += (goal[a] - cam[a]) * k; cam.dir.lerp(goal.dir, k).normalize();
      place(cam);
      if (!follow && Math.abs(goal.d - cam.d) < 0.005 && cam.t.distanceTo(goal.t) < 0.002) flying = false;
    } else { controls.update(); cam.t.copy(controls.target); cam.d = camera.position.distanceTo(controls.target); cam.dir.copy(camera.position).sub(cam.t).normalize(); }
    picture(dt);
  }
  function run() { const should = active && !document.hidden; if (should && !next) next = requestAnimationFrame(frame); if (!should && next) { cancelAnimationFrame(next); next = 0; } }
  document.addEventListener('visibilitychange', run);

  stage.prepend(renderer.domElement); light('day'); resize();
  const roof = document.querySelector('#roof');
  if (roof) { roof.hidden = false; roof.onclick = () => { roofOn = !roofOn; site.top.visible = roofOn; aimSun(); roof.textContent = roofOn ? 'Take the roof off' : 'Put the roof on'; if (!follow) aim(); }; }
  const api = {
    update, whole: () => { open = null; follow = null; aim(); },
    open(id) { open = id; follow = id ? agents[id] : null; for (const e of stage.querySelectorAll('.tag')) e.classList.toggle('on', e.dataset.who === id); aim(); },
    setActive(is) { active = is; run(); },
    /** Lets the office day run on without drawing it. The tests use this, so a slow laptop does not make them wait. */
    fastForward(seconds) { for (let s = 0; s < seconds; s += 0.05) { life.step(0.05); kal.step(0.05, mode); around.step(0.05, mode); } picture(); },
    /** The birds, butterflies, cloud shadows, field workers and tricycle. The tests look at this. */
    ambient() { return around.info(); },
    /** The sky, sun, haze and lamp glow as they are drawn now. The tests look at this. */
    look() { const s = heaven.info(); return { sun: { x: sun.position.x - MID.x, y: sun.position.y, z: sun.position.z - MID.z, intensity: sun.intensity }, sky: s, stars: s.stars, fog: { near: scene.fog.near, far: scene.fog.far }, glow: site.glow.visible ? site.glow.children.filter((o) => o.isSprite).length : 0 }; },
    /** Where someone is and what they are doing. The tests look at this. */
    where(id) { const a = agents[id]; return a && { x: a.x, z: a.z, at: a.at === a.desk ? 'desk' : a.at === a.sleep ? 'bed' : null, asleep: !!a.asleep, doing: a.doing }; },
  };
  window.__office = api;
  return api;
}
