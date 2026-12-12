import test from 'node:test';
import assert from 'node:assert/strict';
import { JobError } from '../server/claude.js';
import { buildReport, manager } from '../server/manager.js';
import { at, draft, job, testCtx, testStore } from './helpers.js';

const iso = (t) => at(t).toISOString();
const ended = (agent, more) => ({ id: agent + Math.random(), agent, kind: 'routine', title: 'x', text: null, ref: null, tries: 1, state: 'done', createdAt: iso('2026-12-13 01:00'), endedAt: iso('2026-12-13 01:10'), tokens: 1000, error: null, result: null, ...more });
const night = () => testStore((d) => {
  d.reports.push({ id: 'old', day: '2026-12-12', at: iso('2026-12-12 06:00'), opened: true });
  d.drafts.push(draft({ topicId: d.topics[0].id }));
  d.jobs.push(
    ended('marketing', { result: 'Too old to mention', endedAt: iso('2026-12-12 01:10') }),
    ended('marketing', { result: 'Drafted a post: AquaLert', tokens: 8000 }),
    ended('prototypes', { state: 'stuck', title: 'Next prototype step', error: 'The page still has a problem', tokens: 20000 }),
  );
  d.routines.skipped.push({ agent: 'prototypes', why: 'Waiting for you to pick an idea', at: iso('2026-12-13 02:00') });
});
const now = at('2026-12-13 06:00');

test('the lists come from the records since the last report', () => {
  const r = buildReport(night().data, now);
  assert.equal(r.day, '2026-12-13'); assert.equal(r.opened, false);
  assert.equal(r.needs.length, 1); assert.match(r.needs[0], /AquaLert/);
  assert.deepEqual(r.done.map((x) => x.text), ['Marketing: Drafted a post: AquaLert', 'Prototypes skipped a job: Waiting for you to pick an idea']);
  assert.equal(r.done[0].at, iso('2026-12-13 01:10'));
  assert.equal(r.stuck.length, 1); assert.match(r.stuck[0], /The page still has a problem/);
  assert.match(r.tonight.join('\n'), /Marketing: .*humidifier/i); assert.match(r.tonight.join('\n'), /Prototypes: .*Wi-Fi checker/);
  assert.equal(r.tokens, 28000);
});

test('routines that are off are not promised for tonight', () => {
  const store = night(); store.update((d) => { d.settings.routines.prototypes = false; });
  assert.ok(!buildReport(store.data, now).tonight.some((t) => t.startsWith('Prototypes')));
  store.update((d) => { d.settings.nightly = 0; }); assert.deepEqual(buildReport(store.data, now).tonight, []);
});

test('the report is saved with a short summary', async () => {
  const store = night(); const { done } = await manager.run(testCtx(store, [{ summary: 'One post is waiting. One job is stuck.' }], { now: '2026-12-13 06:00' }), job({ agent: 'manager' }));
  assert.equal(store.data.reports.at(-1).summary, 'One post is waiting. One job is stuck.'); assert.equal(done, 'Wrote the morning report');
});

test('without Claude the report still appears', async () => {
  for (const e of [new JobError('limit'), new JobError('signed-out'), new Error('odd')]) {
    const store = night(); await manager.run(testCtx(store, [e], { now: '2026-12-13 06:00' }), job({ agent: 'manager' }));
    assert.equal(store.data.reports.length, 2); assert.equal(store.data.reports[1].summary, null);
  }
});

test('a typed job goes to the right agent in the owner\'s own words', async () => {
  const store = testStore(), ctx = testCtx(store, [{ to: 'prototypes', reply: 'ok' }]);
  await manager.run(ctx, job({ agent: 'manager', kind: 'task', title: 'Gawa ng quiz', text: 'Gawa ng quiz <b>para</b> sa alarm' }));
  assert.ok(ctx.asked[0].prompt.includes('Gawa ng quiz <b>para</b> sa alarm'));
  assert.deepEqual(store.data.jobs.map((j) => [j.agent, j.kind, j.text]), [['prototypes', 'task', 'Gawa ng quiz <b>para</b> sa alarm']]);
});

test('a job nobody can do is answered honestly', async () => {
  const store = testStore(); await manager.run(testCtx(store, [{ to: 'nobody', reply: '' }]), job({ agent: 'manager', kind: 'task', title: 'Call Meralco', text: 'Call Meralco' }));
  assert.equal(store.data.jobs.length, 0); assert.match(store.data.answers[0].text, /Nobody here can do that yet/);
});
