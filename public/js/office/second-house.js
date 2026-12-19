// The second house, as drawn in Sir Robert's 3D plan (land plano.stl). It is the house with the one big sloping roof:
// a roof deck on the west half with a railing and a stair up the side, the covered porch with steps, and glass doors at the front.
// Its place in the lot comes from lot.js; heights are measured from the ground.
import * as THREE from '/vendor/three.module.min.js';
import { X, Z } from './lot.js';
import { DARK, M, WHITE, WOOD, WOOD2, add, box, ribbed } from './kit.js';

const STONE = '#e6e2d8', CONCRETE = '#c9ced8', ROOF = '#d9dde6', EDGE = '#8b93a3', FLOOR = '#9aa1ae';

/**
 * Adds the house to `out` as one group called "second-house", with parts the tests can find by name.
 * @param out the lot, G the ground height, block(x, z, w, d) keeps people out of a patch of the lot
 * @returns the window material, so the lot can make the windows glow at night
 */
export function buildSecondHouse(out, G, block) {
  const lx = X, lz = Z, ly = (z) => G + z; // from the plan to the lot
  const house = new THREE.Group(); house.name = 'second-house'; out.add(house);
  const group = (name) => { const g = new THREE.Group(); g.name = name; house.add(g); return g; };
  /** A box from the plan: a range of x, a range of y along the ground, a range of height. */
  const part = (to, [x0, x1], [y0, y1], [z0, z1], c, o) => box(to, x1 - x0, z1 - z0, y1 - y0, c, lx((x0 + x1) / 2), ly((z0 + z1) / 2), lz((y0 + y1) / 2), o);
  const win = M('#3a4358', { roughness: 0.2, emissive: '#ffcf87', emissiveIntensity: 0 });

  // ---------- the walls: the west half is as high as the deck, the east half is taller under the big roof ----------
  const walls = group('second-walls');
  part(walls, [16.5, 23.0], [7.4, 17.0], [0, 0.45], FLOOR);
  part(walls, [17.5, 19.5], [7.4, 10.0], [0.45, 2.85], WHITE); // the front of the west half is narrower: the stair runs beside it
  part(walls, [16.5, 19.5], [10.0, 15.5], [0.45, 2.85], WHITE);
  part(walls, [19.5, 23.0], [13.6, 15.5], [0.45, 2.85], WHITE);
  part(walls, [16.5, 23.0], [15.5, 17.0], [0.45, 2.6], WHITE); // the back strip, a little lower
  const wing = new THREE.Shape(); // the east half seen from the front: its top follows the roof
  wing.moveTo(lx(19.5), ly(0.45)); wing.lineTo(lx(23.0), ly(0.45)); wing.lineTo(lx(23.0), ly(3.33)); wing.lineTo(lx(19.5), ly(4.3));
  add(walls, new THREE.ExtrudeGeometry(wing, { depth: 6.2, bevelEnabled: false }), M(WHITE), 0, 0, lz(13.6));

  // ---------- the roof deck on the west half, with its railing, its slatted shade and the stair up the side ----------
  const deck = group('second-deck');
  part(deck, [17.5, 19.5], [7.4, 10.0], [2.85, 3.0], WOOD); part(deck, [16.5, 19.5], [10.0, 15.5], [2.85, 3.0], WOOD);
  part(deck, [19.5, 23.0], [13.6, 15.5], [2.85, 3.0], CONCRETE); part(deck, [16.5, 23.0], [15.5, 17.0], [2.6, 2.75], CONCRETE);

  const rail = group('second-rail'), run = (x0, y0, x1, y1) => { // posts a metre apart and three rails, the top one a metre above the deck
    const along = Math.abs(x1 - x0) > Math.abs(y1 - y0), len = along ? Math.abs(x1 - x0) : Math.abs(y1 - y0), n = Math.max(1, Math.round(len));
    for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; part(rail, [x - 0.04, x + 0.04], [y - 0.04, y + 0.04], [3.0, 4.0], WOOD2); }
    for (const z of [3.3, 3.65, 3.975]) part(rail, [Math.min(x0, x1) - (along ? 0 : 0.025), Math.max(x0, x1) + (along ? 0 : 0.025)], [Math.min(y0, y1) - (along ? 0.025 : 0), Math.max(y0, y1) + (along ? 0.025 : 0)], [z - 0.025, z + 0.025], WOOD);
  };
  run(17.55, 7.5, 19.45, 7.5); run(17.55, 7.5, 17.55, 10.0); run(16.55, 10.7, 16.55, 15.45); run(16.55, 15.45, 19.45, 15.45);

  const shade = group('second-shade'); // the slatted wooden shade over the deck
  for (const x of [18.3, 19.3]) for (const y of [9.2, 12.5]) part(shade, [x - 0.05, x + 0.05], [y - 0.05, y + 0.05], [3.0, 3.95], WOOD2);
  for (let i = 0; i <= 18; i++) part(shade, [18.2, 19.4], [9.1 + i * 0.19 - 0.035, 9.1 + i * 0.19 + 0.035], [3.93, 4.0], WOOD);

  const stair = group('second-stair'), treads = 13; // open treads up the west wall, from the porch to the deck
  for (let i = 0; i < treads; i++) { const top = 0.45 + (i + 1) * (2.55 / treads), y = 6.2 + (i + 0.5) * (3.8 / treads); part(stair, [16.6, 17.45], [y - 0.16, y + 0.16], [top - 0.05, top], WOOD2); }

  // ---------- the one big roof: high on the west edge, low on the east, hanging over the front and the east side by a metre ----------
  const roof = group('second-roof'), tilt = Math.atan2(1.25, 4.5), slope = Math.hypot(4.5, 1.25), cx = 21.75, top = (4.5 + 3.25) / 2;
  box(roof, slope, 0.18, 7.2, ribbed(ROOF, 'v', slope, 7.2, 0.3), lx(cx) - 0.09 * Math.sin(tilt), ly(top - 0.09 * Math.cos(tilt)), lz(10.0), { rz: -tilt }); // with its ridges running down the slope
  box(roof, slope, 0.07, 0.1, '#7d8696', lx(cx) - 0.09 * Math.sin(tilt), ly(top - 0.27 * Math.cos(tilt)), lz(6.4) + 0.1, { rz: -tilt }); // and a gutter along the front edge
  box(roof, slope, 0.3, 0.06, EDGE, lx(cx) - 0.09 * Math.sin(tilt), ly(top - 0.2 * Math.cos(tilt)), lz(6.4) + 0.03, { rz: -tilt });

  // ---------- the porch: a flat roof on a slatted screen and a column, a raised floor and wide low steps ----------
  const porch = group('second-porch-roof'); part(porch, [15.75, 20.75], [3.9, 7.4], [2.6, 2.75], ribbed(ROOF, 'v', 5, 3.5, 0.3)); part(porch, [15.75, 20.75], [3.85, 3.92], [2.45, 2.8], EDGE);
  part(group('second-porch-floor'), [15.75, 20.75], [5.2, 7.4], [0, 0.45], STONE);
  const steps = group('second-steps'); part(steps, [15.75, 20.75], [3.9, 4.55], [0, 0.15], STONE); part(steps, [15.9, 20.6], [4.55, 5.2], [0, 0.3], STONE);
  for (let i = 0; i < 7; i++) part(house, [15.85 + i * 0.12, 15.92 + i * 0.12], [4.0, 4.3], [0.15, 2.6], WOOD2);
  part(house, [20.3, 20.7], [4.0, 4.4], [0.15, 2.6], WHITE); part(house, [20.7, 21.5], [4.2, 5.6], [0, 0.9], STONE);

  // ---------- glass doors and windows ----------
  part(house, [17.6, 19.4], [7.36, 7.4], [0.45, 2.65], DARK); for (const [a, b] of [[17.65, 18.45], [18.55, 19.35]]) part(house, [a, b], [7.34, 7.37], [0.5, 2.6], win);
  part(house, [21.35, 22.65], [7.36, 7.4], [1.0, 2.55], DARK); part(house, [21.4, 22.6], [7.34, 7.37], [1.05, 2.5], win);
  for (const y of [8.3, 11.2]) part(house, [23.0, 23.04], [y, y + 0.7], [1.2, 2.6], win);

  block(lx(19.9), lz(11.7), 8.3, 10.75); // the body of the house with its big roof, which hangs over the front of the east wing
  block(lx(18.25), lz(5.65), 5.0, 3.5); // the porch and its roof
  return win;
}
