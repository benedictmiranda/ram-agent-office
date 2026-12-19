// The sky: a gradient dome that follows the camera, stars for the night, and where the sun stands at each hour.
import * as THREE from '/vendor/three.module.min.js';

const COLORS = { day: ['#5f9fe6', '#d7ebf6'], evening: ['#3f4c80', '#f2a67c'], night: ['#0a1124', '#25345c'] };

/** Which way the sun is from the lot at this hour: east in the morning, south at noon, west in the afternoon. lift below 1 sets it lower. */
export function sunDirection(hour, lift = 1) {
  const t = Math.min(1, Math.max(0, (hour - 6) / 12)), a = (t - 0.5) * Math.PI, el = (0.3 + 0.82 * Math.sin(Math.PI * t)) * lift;
  return new THREE.Vector3(-Math.sin(a) * Math.cos(el), Math.sin(el), Math.cos(a) * Math.cos(el));
}

export function createSky(scene) {
  const uniforms = { top: { value: new THREE.Color() }, horizon: { value: new THREE.Color() } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(230, 32, 16), new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying float h; void main() { h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 horizon; varying float h; void main() { gl_FragColor = vec4(mix(horizon, top, pow(clamp(h, 0.0, 1.0), 0.55)), 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
  }));
  dome.renderOrder = -2; dome.frustumCulled = false;
  const spots = [], STARS = 160; let s = 11;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < STARS; i++) { const a = rnd() * Math.PI * 2, e = 0.12 + rnd() * 1.4; spots.push(Math.cos(a) * Math.cos(e) * 220, Math.sin(e) * 220, Math.sin(a) * Math.cos(e) * 220); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  const stars = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#ffffff', size: 1.8, sizeAttenuation: false, transparent: true, opacity: 0.85, fog: false, depthWrite: false }));
  stars.renderOrder = -1; stars.frustumCulled = false; stars.visible = false;
  scene.add(dome, stars);
  return {
    /** Paints the sky for 'day', 'evening' or 'night' and gives back the colour of the horizon, for the haze. */
    set(mode) { const [top, horizon] = COLORS[mode]; uniforms.top.value.set(top); uniforms.horizon.value.set(horizon); stars.visible = mode === 'night'; return horizon; },
    follow(camera) { dome.position.copy(camera.position); stars.position.copy(camera.position); },
    info: () => ({ top: '#' + uniforms.top.value.getHexString(), horizon: '#' + uniforms.horizon.value.getHexString(), stars: stars.visible ? STARS : 0 }),
  };
}
