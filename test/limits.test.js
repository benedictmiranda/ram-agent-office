import test from 'node:test';
import assert from 'node:assert/strict';
import { gate } from '../server/limits.js';
import { at } from './helpers.js';

const now = at('2026-12-12 13:00'), limits = { five: 60, week: 80 };
const iso = (t) => at(t).toISOString();
const usage = (five, week, fiveReset = '2026-12-12 15:00', weekReset = '2026-12-14 09:00') =>
  ({ five: { pct: five, resetsAt: iso(fiveReset) }, week: { pct: week, resetsAt: iso(weekReset) }, readAt: iso('2026-12-12 12:50') });

test('a job may start just under the limit, and waits at the limit', () => {
  assert.deepEqual(gate(usage(59, 10), limits, now), { open: true });
  assert.deepEqual(gate(usage(60, 10), limits, now), { open: false, which: 'five', until: iso('2026-12-12 15:00') });
  assert.deepEqual(gate(usage(10, 80), limits, now), { open: false, which: 'week', until: iso('2026-12-14 09:00') });
});

test('when both limits are reached, it waits for the later one', () => {
  assert.equal(gate(usage(99, 99), limits, now).until, iso('2026-12-14 09:00'));
});

test('once the reset time has passed, that limit is clear', () => {
  assert.deepEqual(gate(usage(95, 10, '2026-12-12 12:59'), limits, now), { open: true });
});

test('with no reading yet, a job may start', () => {
  assert.deepEqual(gate({ five: null, week: null, readAt: null }, limits, now), { open: true });
});

test('the owner can change the limits', () => {
  assert.equal(gate(usage(45, 10), { five: 40, week: 80 }, now).open, false);
  assert.equal(gate(usage(75, 10), { five: 90, week: 80 }, now).open, true);
});
