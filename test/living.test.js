// The living office: how people walk, what they say, and what they do for each state of the real agents.
import test from 'node:test';
import assert from 'node:assert/strict';
import { paths } from '../public/js/office/walk.js';
import * as talk from '../public/js/office/talk.js';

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
