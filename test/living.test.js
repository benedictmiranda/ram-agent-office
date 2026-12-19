// The living office: how people walk, what they say, and what they do for each state of the real agents.
import test from 'node:test';
import assert from 'node:assert/strict';
import { paths } from '../public/js/office/walk.js';
import * as talk from '../public/js/office/talk.js';
import { createLife } from '../public/js/office/life.js';
import { createDog } from '../public/js/office/dog.js';
import { wantOf } from '../public/js/office/cast.js';

// ---------- walking ----------
test('walking goes round a wall and never into it', () => {
  const way = paths([[4, 0, 5, 8]], [0, -1, 10, 9]);
  const path = way.find(1, 4, 9, 4);
  assert.ok(Array.isArray(path));
  for (let i = 0; i < path.length; i++) {
    assert.ok(way.open(...path[i]), `point ${i} is open`);
    if (i) assert.ok(way.clear(...path[i - 1], ...path[i]), `step ${i} is clear`);
  }
  const length = path.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - path[i][0], p[1] - path[i][1]), 0);
  assert.ok(length > 8, `the way round is longer than straight across (${length.toFixed(1)} m)`);
  assert.equal(way.open(4.5, 4), false);
  assert.ok(way.find(1, 4, 4.5, 4), 'a closed cell leads to the nearest open one');
});

// ---------- talking ----------
const lines = (x) => (typeof x === 'string' ? [x] : Array.isArray(x) ? x.flatMap(lines) : x && typeof x === 'object' ? Object.values(x).flatMap(lines) : []);

test('every spoken line is small talk', () => {
  const all = ['CHATS', 'TABLE', 'GUARD', 'SOLO', 'EVENING', 'PET', 'HELLO', 'CALLED', 'BED'].flatMap((name) => { assert.ok(talk[name], `${name} exists`); return lines(talk[name]); });
  assert.ok(all.length > 100);
  for (const line of all) {
    assert.doesNotMatch(line, /[0-9₱$]/, `no numbers or money: ${line}`);
    assert.doesNotMatch(line, /customer|kliyente|client|presyo|order|benta|bayad|natapos|tapos na|na-?deploy|na-?post/i, `nothing about work or sales: ${line}`);
  }
});

// ---------- life: what people do for each state ----------
/** The same dice every time, so a failure can be run again. */
function seeded(n, body) { let s = n * 7919 + 13; const real = Math.random; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; try { return body(); } finally { Math.random = real; } }
const DT = 1 / 30;

/** A small made-up place: open ground with one long wall, a table for two, two other spots, and a desk and bed for each person. */
function world(n = 3) {
  const way = paths([[8, 2, 8.6, 16]], [0, 0, 20, 20]), height = () => 0;
  const spots = [
    { kind: 'table', x: 13, z: 5, rot: Math.PI / 2, from: [12.3, 5], y: 0, sitting: true, doing: 'coffee' },
    { kind: 'table', x: 15, z: 5, rot: -Math.PI / 2, from: [15.7, 5], y: 0, sitting: true, doing: 'coffee' },
    { kind: 'fields', x: 18, z: 12, rot: 0, doing: 'look' }, { kind: 'bench', x: 4, z: 14, rot: 0, doing: 'tinker' },
  ];
  const agents = Array.from({ length: n }, (_, i) => ({
    id: `p${i}`, x: 5 + i, z: 10, rot: 0, pace: 1.1, likes: {},
    desk: { kind: 'desk', x: 2 + i * 2, z: 2, y: 0, rot: 0, from: [2 + i * 2, 3.2], sitting: true, doing: 'type' },
    sleep: { kind: 'bed', x: 2 + i * 2, z: 18, y: 0, rot: 0, from: [2 + i * 2, 17] },
    bed: { full: { visible: false }, flat: { visible: true } },
  }));
  const guard = { id: 'guard', x: 14, z: 10, rot: 0, pace: 0.8, beat: [[14, 10, 0], [16, 10, 0]] };
  const life = createLife({ agents, guard, spots, way, height });
  const run = (secs, each = () => {}) => { for (let i = 0; i < secs / DT; i++) { life.step(DT); each(i); } };
  return { way, spots, agents, guard, life, run, height };
}
const near = (a, s) => Math.hypot(a.x - s.x, a.z - s.z) < 0.05;

test('a person told to go to bed ends up asleep in bed', () => seeded(1, () => {
  const { agents, life, run } = world();
  for (const a of agents) life.set(a, 'bed', false);
  run(120);
  for (const a of agents) { assert.ok(a.asleep, `${a.id} sleeps`); assert.ok(near(a, a.sleep), `${a.id} is in its bed`); assert.equal(a.bed.full.visible, true); }
}));

test('a person told to work sits at the desk and only types when typing is true', () => seeded(2, () => {
  const { agents: [a], life, run } = world();
  life.set(a, 'desk', true); run(60);
  assert.ok(a.at === a.desk && near(a, a.desk) && a.sitting); assert.equal(a.doing, 'type');
  life.set(a, 'desk', false); run(2);
  assert.equal(a.at, a.desk, 'still at the desk'); run(40, () => assert.notEqual(a.doing, 'type'));
  life.set(a, 'desk', true); run(2); assert.equal(a.doing, 'type');
  life.set(a, 'free', false); run(10); assert.notEqual(a.at, a.desk); assert.ok(!a.sitting || a.at);
}));

test('a job reaches the desk from anywhere: walking, seated, chatting, sliding or asleep', () => {
  let tried = { chat: 0, seated: 0, sliding: 0, asleep: 0, walking: 0 };
  for (let n = 0; n < 40; n++) seeded(100 + n, () => {
    const { agents, life, run } = world();
    const kind = ['walking', 'chat', 'seated', 'sliding', 'asleep'][n % 5];
    if (kind === 'asleep') { life.set(agents[0], 'bed', false); run(60); }
    else run(5 + (n * 13) % 120);
    const pick = { walking: () => agents.find((a) => a.moving), chat: () => agents.find((a) => a.chat), seated: () => agents.find((a) => a.at && !a.sliding), sliding: () => agents.find((a) => a.sliding), asleep: () => agents[0] }[kind];
    let a = pick(); for (let t = 0; !a && t < 1500; t++) { run(1); a = pick(); }
    if (!a) return;
    tried[kind === 'chat' ? 'chat' : kind]++;
    life.set(a, 'desk', true); run(90);
    assert.ok(a.at === a.desk && near(a, a.desk), `trial ${n} (${kind}): ${a.id} reached the desk`); assert.equal(a.doing, 'type');
  });
  for (const [kind, count] of Object.entries(tried)) assert.ok(count > 0, `a trial started while ${kind}`);
});

test('snapping puts them where they belong at once, with no walk', () => seeded(3, () => {
  const { agents: [a, b, c], life } = world();
  life.set(a, 'bed', false, true); assert.ok(a.asleep && near(a, a.sleep) && a.at === a.sleep);
  life.set(b, 'desk', true, true); assert.ok(near(b, b.desk) && b.sitting && b.doing === 'type');
  life.set(c, 'free', false, true); assert.equal(c.want, 'free');
}));

test('nobody shares a seat and no place stays held after everyone is free', () => seeded(4, () => {
  const { agents, spots, life, run } = world();
  const wants = ['free', 'desk', 'bed'];
  for (let i = 0; i < 200; i++) {
    const a = agents[i % 3], want = wants[Math.floor(Math.random() * 3)]; life.set(a, want, want === 'desk' && Math.random() < 0.7);
    run(6, () => { for (const x of agents) for (const y of agents) if (x.id < y.id && x.at && y.at && !x.sliding && !y.sliding) assert.ok(Math.hypot(x.x - y.x, x.z - y.z) > 0.2, `${x.id} and ${y.id} share a seat`); });
  }
  for (const a of agents) life.set(a, 'free', false);
  run(90);
  assert.deepEqual(spots.filter((s) => s.by && s.by.at !== s && s.by.next !== s && !s.by.moving).map((s) => s.kind), [], 'every held place is being used or walked to');
}));

test('only the Working state types, and nobody at a desk talks', () => seeded(5, () => {
  const { agents, life, run } = world();
  const doing = () => { for (const a of agents) if (a.doing === 'type') assert.ok(a.typing && a.want === 'desk' && a.at === a.desk, `${a.id} typed without a job`); };
  for (const a of agents) life.set(a, 'desk', false);
  run(30, doing); run(60, () => { doing(); assert.equal(life.chats.length, 0); for (const a of agents) assert.ok(!a.saying, `${a.id} spoke at the desk`); });
  for (const a of agents) life.set(a, 'desk', true);
  run(30, doing); run(60, () => { doing(); for (const a of agents) assert.ok(!a.saying, `${a.id} spoke at the desk`); });
}));

test('Kal only goes to people who are free', () => seeded(6, () => {
  const { agents, guard, way, life, run, height } = world();
  const [a, b, c] = agents; life.set(a, 'desk', true, true); life.set(b, 'bed', false, true); life.set(c, 'free', false);
  const kal = createDog({ way, height, people: life.everyone, area: [0, 0, 20, 20], bed: [2, 10], x: 10, z: 12 });
  const heard = new Set(); let seen = 0;
  run(1200, () => { kal.step(DT, 'day'); for (const p of [a, b, c, guard]) if (p.saying && talk.PET.includes(p.saying.text)) { heard.add(p.id); seen++; } });
  assert.ok(!heard.has(a.id) && !heard.has(b.id), 'the one at the desk and the one asleep were left alone');
  assert.ok(seen > 0, 'Kal did visit someone');
}));

// ---------- what each real state means for the little person ----------
test('every real state says where the person is', () => {
  for (const hour of [10, 19]) {
    assert.deepEqual(['working', 'stuck', 'line'].map((s) => wantOf(s, 'desk', hour)), ['desk', 'desk', 'desk'], 'at the desk by day');
    assert.deepEqual(['needs', 'report', 'off', 'saving'].map((s) => wantOf(s, s === 'needs' || s === 'report' ? 'desk' : 'court', hour)), ['free', 'free', 'free', 'free'], 'the rest walk about by day');
  }
  for (const hour of [22, 23, 0, 3, 5]) {
    assert.deepEqual(['working', 'stuck', 'line'].map((s) => wantOf(s, 'desk', hour)), ['desk', 'desk', 'desk'], 'work and trouble stay at the desk at night');
    assert.deepEqual(['needs', 'report'].map((s) => wantOf(s, 'desk', hour)), ['bed', 'bed'], 'waiting for the owner can wait in bed');
    assert.deepEqual(['off', 'saving'].map((s) => wantOf(s, 'bed', hour)), ['bed', 'bed']);
  }
  assert.equal(wantOf('off', 'bed', 12), 'bed', 'the server says bed, so bed');
});
