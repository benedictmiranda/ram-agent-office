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
