// Materials and simple shapes that everything in the office is built from.
import * as THREE from '/vendor/three.module.min.js';
import { mergeGeometries } from '/vendor/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from '/vendor/RoundedBoxGeometry.js';

const cache = new Map();
export const M = (c, o = {}) => {
  const k = c + JSON.stringify(o);
  if (!cache.has(k)) cache.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, ...o }));
  return cache.get(k);
};
export const glass = (c, op = 0.26) => M(c, { transparent: true, opacity: op, roughness: 0.15, side: THREE.DoubleSide, depthWrite: false });
export const WHITE = '#f4f5f7', WOOD = '#b98655', WOOD2 = '#8d6140', DARK = '#262c3a', STEEL = '#aab2c0';

export function add(g, geo, mat, x, y, z, { rx = 0, ry = 0, rz = 0, shadow = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  m.castShadow = shadow && !mat.transparent; m.receiveShadow = true;
  g.add(m);
  return m;
}
export const box = (g, w, h, d, c, x, y, z, o = {}) => add(g, new THREE.BoxGeometry(w, h, d), typeof c === 'string' ? M(c) : c, x, y, z, o);
export const soft = (g, w, h, d, c, x, y, z, o = {}) => add(g, new RoundedBoxGeometry(w, h, d, 3, Math.min(w, h, d) * 0.3), typeof c === 'string' ? M(c) : c, x, y, z, o);
export const cyl = (g, r1, r2, h, c, x, y, z, o = {}) => add(g, new THREE.CylinderGeometry(r1, r2, h, 24), typeof c === 'string' ? M(c) : c, x, y, z, o);
export const ball = (g, r, c, x, y, z, o = {}) => add(g, new THREE.SphereGeometry(r, 24, 18), typeof c === 'string' ? M(c) : c, x, y, z, o);

export function tex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
/** Sheet roofing with ridges: its stripes vary along 'u' (the ridges run along the length) or along 'v' (across the depth). One ridge every `per` metres on a w by d sheet. */
export function ribbed(color, along, w, d, per = 0.22) {
  const map = tex(64, 64, (c, s) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, s, s); for (let i = 0; i < s; i++) { const k = 0.5 + 0.5 * Math.cos(i / s * Math.PI * 2); c.fillStyle = `rgba(0,0,0,${((1 - k) * 0.2).toFixed(3)})`; if (along === 'u') c.fillRect(i, 0, 1, s); else c.fillRect(0, i, s, 1); } });
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(along === 'u' ? w / per : 1, along === 'v' ? d / per : 1);
  return new THREE.MeshStandardMaterial({ color, map, roughness: 0.55, metalness: 0.15 });
}
/** Grass or earth with a fine grain, so a big flat area is not one flat colour. One tile per `per` metres. */
export function grain(base, w, d, per = 5) {
  const map = tex(256, 256, (c, s) => {
    c.fillStyle = base; c.fillRect(0, 0, s, s); let n = 7;
    const r = () => (n = (n * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 1800; i++) { c.fillStyle = r() > 0.5 ? 'rgba(255,255,230,0.10)' : 'rgba(40,70,10,0.10)'; c.fillRect(r() * s, r() * s, 1 + r() * 2, 2 + r() * 4); }
    for (let i = 0; i < 160; i++) { c.fillStyle = 'rgba(40,80,20,0.13)'; c.beginPath(); c.ellipse(r() * s, r() * s, 6 + r() * 12, 3 + r() * 6, r() * 3, 0, 7); c.fill(); }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(w / per, d / per);
  return new THREE.MeshStandardMaterial({ map, roughness: 0.95 });
}
let rippleBase;
/** Water you can see through, with soft ripples and glints. Its texture goes in `list`: slide map.offset with the clock and it drifts. */
export function water(color, opacity, repeatX, repeatY, list, speed = [0.012, 0.007]) {
  rippleBase ??= tex(256, 256, (c, w, h) => {
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.lineWidth = 2;
    for (let i = 0; i < 14; i++) { c.strokeStyle = i % 3 ? 'rgba(110,185,205,0.45)' : 'rgba(255,255,255,0.9)'; c.beginPath(); for (let x = 0; x <= w; x += 8) { const y = (i + 0.5) * h / 14 + Math.sin(x / w * Math.PI * 4 + i * 1.7) * 4; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
    for (let i = 0; i < 30; i++) { c.fillStyle = 'rgba(255,255,255,0.85)'; c.fillRect((i * 97) % w, (i * 53) % h, 3, 2); }
  });
  const map = rippleBase.clone(); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(repeatX, repeatY); map.userData.speed = speed; map.needsUpdate = true; list.push(map);
  return new THREE.MeshStandardMaterial({ color, map, transparent: true, opacity, roughness: 0.08, metalness: 0.1, depthWrite: false });
}
export const logoTex = new THREE.TextureLoader().load('/logo.png');
logoTex.colorSpace = THREE.SRGBColorSpace; logoTex.anisotropy = 8;
export function at(parent, x, z, rot = 0) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; parent.add(g); return g; }

/** Joins everything that never moves into one mesh per material, so the laptop draws far fewer pieces. */
export function merge(group) {
  const piles = new Map(), toGroup = new THREE.Matrix4();
  group.updateMatrixWorld(true); toGroup.copy(group.matrixWorld).invert();
  (function walk(o) {
    if (o.userData.alive) return;
    for (const c of [...o.children]) walk(c);
    if (!o.isMesh) return;
    const key = o.material.uuid + o.castShadow;
    if (!piles.has(key)) piles.set(key, []);
    piles.get(key).push(o);
  })(group);
  for (const meshes of piles.values()) {
    const [{ material, castShadow }] = meshes;
    const parts = meshes.map((m) => {
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
      m.removeFromParent();
      return g.applyMatrix4(m.matrixWorld).applyMatrix4(toGroup);
    });
    const one = new THREE.Mesh(mergeGeometries(parts), material);
    one.castShadow = castShadow; one.receiveShadow = true; group.add(one);
  }
}
