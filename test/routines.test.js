import test from 'node:test';
import assert from 'node:assert/strict';
import { dueJobs, tonight } from '../server/routines.js';
import { at, draft, testStore } from './helpers.js';

const agents = (r) => r.jobs.map((j) => j.agent);

test('how many jobs each agent gets in a night', () => {
  const day = '2026-12-12', next = '2026-12-13';
  assert.deepEqual(tonight(0, day), { marketing: 0, prototypes: 0, manager: 0 });
  assert.deepEqual(tonight(1, day), { marketing: 0, prototypes: 0, manager: 1 });
  assert.deepEqual(tonight(3, day), { marketing: 1, prototypes: 1, manager: 1 });
  assert.deepEqual(tonight(4, day), { marketing: 1, prototypes: 2, manager: 1 });
  assert.deepEqual(tonight(5, day), { marketing: 2, prototypes: 2, manager: 1 });
  assert.deepEqual(tonight(9, day), { marketing: 4, prototypes: 4, manager: 1 });
  const a = tonight(2, day), b = tonight(2, next);
  assert.equal(a.marketing + a.prototypes, 1);
  assert.equal(a.marketing, b.prototypes, 'they take turns night by night');
  assert.equal(a.manager, 1);
});

test('nothing runs at night before the fact sheet is approved', () => {
  const { data } = testStore((d) => { d.settings.factsApproved = null; });
  assert.deepEqual(dueJobs(data, at('2026-12-13 07:00')).jobs, []);
});

test('each routine is due at its own hour', () => {
  const { data } = testStore();
  assert.deepEqual(agents(dueJobs(data, at('2026-12-12 00:59'))), []);
  assert.deepEqual(agents(dueJobs(data, at('2026-12-12 01:00'))), ['marketing']);
  assert.deepEqual(agents(dueJobs(data, at('2026-12-12 06:30'))), ['marketing', 'prototypes', 'manager']);
});

test('three missed nights run once, in order', () => {
  const { data } = testStore();
  const due = dueJobs(data, at('2026-12-15 09:00'));
  assert.deepEqual(agents(due), ['marketing', 'prototypes', 'manager']);
  Object.assign(data.routines, due.slots);
  assert.deepEqual(agents(dueJobs(data, at('2026-12-15 09:01'))), []);
});

test('a routine that is switched off is not due, and does not catch up when switched on later', () => {
  const { data } = testStore((d) => { d.settings.routines.marketing = false; });
  const due = dueJobs(data, at('2026-12-12 09:00'));
  assert.deepEqual(agents(due), ['prototypes', 'manager']);
  Object.assign(data.routines, due.slots); data.settings.routines.marketing = true;
  assert.deepEqual(agents(dueJobs(data, at('2026-12-12 12:00'))), []);
});

test('Marketing skips the night when 3 posts are waiting or not yet posted', () => {
  const three = ['waiting', 'ready', 'ready'].map((state, i) => draft({ id: 'd' + i, state }));
  const { data } = testStore((d) => { d.drafts.push(...three, draft({ id: 'd9', state: 'posted' })); });
  const due = dueJobs(data, at('2026-12-12 01:00'));
  assert.deepEqual(due.jobs, []);
  assert.deepEqual(due.skipped, [{ agent: 'marketing', why: '3 posts are already waiting' }]);
});

test('extra drafts stop at 3 waiting', () => {
  const { data } = testStore((d) => { d.settings.nightly = 9; d.drafts.push(draft({}), draft({ id: 'd2' })); });
  assert.deepEqual(agents(dueJobs(data, at('2026-12-12 01:00'))), ['marketing']);
});

test('Prototypes waits while the owner has ideas to pick from', () => {
  const { data } = testStore((d) => { d.ideas = [{ id: 'i1', title: 'Quote form', state: 'suggested', steps: [] }]; });
  const due = dueJobs(data, at('2026-12-12 02:00'));
  assert.deepEqual(agents(due), ['marketing']);
  assert.deepEqual(due.skipped, [{ agent: 'prototypes', why: 'Waiting for you to pick an idea' }]);
});
