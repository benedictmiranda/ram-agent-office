import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, dayOf, lastSlot, nextPostingDays, nextSlot, weekday } from '../server/time.js';
import { at } from './helpers.js';

test('days are local days', () => {
  assert.equal(dayOf(at('2026-12-12 00:05')), '2026-12-12');
  assert.equal(addDays('2026-12-30', 3), '2027-01-02');
  assert.equal(weekday('2026-12-14'), 1);
});

test('posting days are Monday, Wednesday and Friday', () => {
  assert.deepEqual(nextPostingDays('2026-12-12', 3, false), ['2026-12-14', '2026-12-16', '2026-12-18']);
  assert.deepEqual(nextPostingDays('2026-12-14', 2, false), ['2026-12-14', '2026-12-16']);
  assert.deepEqual(nextPostingDays('2026-12-14', 2, true), ['2026-12-16', '2026-12-18']);
});

test('the last night slot starts exactly on its hour', () => {
  assert.equal(+lastSlot('marketing', at('2026-12-12 00:59')), +at('2026-12-11 01:00'));
  assert.equal(+lastSlot('marketing', at('2026-12-12 01:00')), +at('2026-12-12 01:00'));
  assert.equal(+lastSlot('prototypes', at('2026-12-12 01:30')), +at('2026-12-11 02:00'));
  assert.equal(+lastSlot('manager', at('2026-12-12 06:00')), +at('2026-12-12 06:00'));
  assert.equal(+nextSlot('manager', at('2026-12-12 06:00')), +at('2026-12-13 06:00'));
  assert.equal(+nextSlot('marketing', at('2026-12-12 00:10')), +at('2026-12-12 01:00'));
});
