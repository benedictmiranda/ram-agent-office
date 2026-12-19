// Who is where to begin with: the three agents, the guard and every place people can go.
import { LOOKS } from '../ui.js';
import { LOT } from './lot.js';

/** @param house from buildHouse(), site from buildSite() */
export function buildCast(house, site) {
  const plan = house.plan, at = (x, z, more) => { const [a, b] = plan(x, z); return { x: a, z: b, y: 0, ...more }; };
  const spots = [...site.spots,
    at(3.9, 0.6, { kind: 'books', rot: Math.PI, doing: 'read' }), at(5.05, 0.62, { kind: 'board', rot: Math.PI, doing: 'think' }),
    at(0.78, 4.4, { kind: 'tv', rot: -Math.PI / 2, doing: 'look' }), at(4.95, 4.9, { kind: 'parts', rot: Math.PI, doing: 'tinker' })];
  const agents = [
    { id: 'manager', look: LOOKS.manager, x: 7.3, z: 3.0, rot: 1.2, pace: 1.12, likes: { table: 2.2, garden: 1.6, steps: 1.4, books: 1.4, fields: 1.2 }, desk: at(1.62, 3.5625, { rot: 0, from: plan(1.62, 3.1), sitting: true, doing: 'type' }), bedX: 4.45 },
    { id: 'marketing', look: LOOKS.marketing, x: 6.0, z: 7.2, rot: -1.6, pace: 1.22, likes: { pond: 1.8, planter: 1.4, fields: 1.4, table: 1.8, steps: 1.8, road: 1.4, garden: 1.4, bench: 0.4, moto: 0.4 }, desk: at(0.4075, 5.35, { rot: Math.PI / 2, from: plan(0.4, 4.8), sitting: true, doing: 'type' }), bedX: 5.0 },
    { id: 'prototypes', look: LOOKS.prototypes, x: -1.6, z: -7, rot: 2.8, pace: 1.05, likes: { pond: 1.4, solar: 2.2, bench: 2.2, parts: 1.8, moto: 1.6, board: 1.6, table: 1.4 }, desk: at(4.45, 1.1875, { rot: 0, doing: 'build' }), bedX: 5.55 },
  ];
  for (const a of agents) { a.bed = house.beds[a.id]; a.sleep = at(a.bedX, 4.0, { kind: 'bed', rot: 0, from: plan(a.bedX, 3.45) }); }
  const guard = { id: 'guard', look: { skin: 2, hair: '#17131a', shirt: '#33415e', style: 'cap' }, x: 5.8, z: 8.2, rot: 0, pace: 0.8, beat: [[3.9, 8.2, 0], [7.8, 8.2, 0], [5.8, 7.4, 0]] };
  const kal = { area: [LOT.w + 0.4, LOT.n + 0.4, LOT.e - 0.4, LOT.s - 0.3], bed: [-0.3, 6.4], x: 5.8, z: 6.5 };
  return { agents, guard, spots, kal, bounds: [-8.64, -9.2, 44.48, 11.6] }; // the walls and a little way outside the gate, on the same grid as before so narrow gaps stay as they were
}

/**
 * Where a person should be, from what the office says about their agent.
 * Only a job puts anyone at a desk typing. Trouble keeps them at the desk too. Waiting for the owner leaves them free by day.
 * @param state the agent's state in the view, place the view's place for them, hour 0 to 23
 * @returns {'free'|'desk'|'bed'}
 */
export function wantOf(state, place, hour) {
  if (place === 'bed') return 'bed';
  if (state === 'working' || state === 'stuck' || state === 'line') return 'desk';
  if (state === 'needs' || state === 'report') return hour >= 22 || hour < 6 ? 'bed' : 'free';
  return 'free';
}
