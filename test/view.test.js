import test from 'node:test';
import assert from 'node:assert/strict';
import { addJob } from '../server/office.js';
import { buildView, forYou } from '../server/view.js';
import { at, draft, testStore } from './helpers.js';

const now = at('2026-12-12 10:20');
const closed = { five: { pct: 72, resetsAt: at('2026-12-12 15:00').toISOString() }, week: { pct: 35, resetsAt: at('2026-12-15 09:00').toISOString() }, readAt: at('2026-12-12 09:00').toISOString() };
const view = (store, running = null, time = now) => buildView(store, running, time);
const types = (store, time = now) => forYou(store.data, time).map((c) => c.type);

test('an agent shows the most important thing, in the agreed order', () => {
  const store = testStore(), m = () => { const { state, text } = view(store).agents.marketing; return [state, text]; };
  assert.deepEqual(m(), ['off', 'Off duty until 1:00 AM']);
  store.update((d) => { d.usage = closed; addJob(d, { agent: 'marketing', kind: 'task', title: 'x', text: 'x' }, now); });
  assert.deepEqual(m(), ['saving', 'Waiting until 3:00 PM']);
  store.update((d) => { d.usage = { ...closed, five: { ...closed.five, pct: 20 } }; });
  assert.deepEqual(m(), ['line', 'Next in line']);
  store.update((d) => { d.drafts.push(draft({ topicId: d.topics[0].id })); });
  assert.deepEqual(m(), ['needs', 'A post needs your yes']);
  store.update((d) => { addJob(d, { agent: 'marketing', kind: 'task', title: 'y' }, now).state = 'stuck'; });
  assert.deepEqual(m(), ['stuck', 'Stuck']);
  const w = view(store, { agent: 'marketing', title: 'Draft the next post', subject: 'AquaLert', activity: 'Finishing up' }).agents.marketing;
  assert.deepEqual([w.state, w.text, w.activity], ['working', 'Working on AquaLert', 'Finishing up']);
});

test('off duty is the basketball court by day and bed at night', () => {
  const store = testStore(), place = (t) => view(store, null, at(t)).agents.prototypes.place;
  assert.equal(place('2026-12-12 10:20'), 'court'); assert.equal(place('2026-12-12 21:59'), 'court');
  assert.equal(place('2026-12-12 22:00'), 'bed'); assert.equal(place('2026-12-13 05:59'), 'bed'); assert.equal(place('2026-12-13 06:00'), 'court');
  store.update((d) => { d.drafts.push(draft()); });
  assert.equal(view(store, null, at('2026-12-12 23:00')).agents.marketing.place, 'desk', 'waiting for an answer happens at the desk');
});

test('an agent with no night job is simply off duty', () => {
  const store = testStore((d) => { d.settings.routines.marketing = false; });
  assert.equal(view(store).agents.marketing.text, 'Off duty');
});

test('a job that failed once says when it tries again', () => {
  const store = testStore((d) => { Object.assign(addJob(d, { agent: 'prototypes', kind: 'task', title: 'x' }, now), { notBefore: at('2026-12-12 10:25').toISOString(), error: 'odd' }); });
  assert.equal(view(store).agents.prototypes.text, 'Trying again at 10:25 AM');
  assert.equal(view(store).lastJobs[0].state, 'retrying');
});

test('the Manager asks for the fact sheet first, then shows the report until it is opened', () => {
  const store = testStore((d) => { d.settings.factsApproved = null; d.reports.push({ id: 'r', day: '2026-12-12', opened: false, at: '', needs: [], done: [], stuck: [], tonight: [] }); });
  assert.deepEqual([view(store).agents.manager.state, types(store)[0]], ['needs', 'facts']);
  store.update((d) => { d.settings.factsApproved = now.toISOString(); });
  assert.deepEqual([view(store).agents.manager.state, view(store).agents.manager.text], ['report', 'Morning report is ready']);
  store.update((d) => { d.reports[0].opened = true; }); assert.equal(view(store).agents.manager.state, 'off');
});

test('For you holds everything that needs an answer, and nothing that does not', () => {
  const store = testStore((d) => {
    d.drafts.push(draft({ id: 'a' }), draft({ id: 'b', title: 'Being changed' }), draft({ id: 'c', state: 'ready', title: 'Ready' }), draft({ id: 'e', state: 'thrown' }));
    addJob(d, { agent: 'marketing', kind: 'change', title: 'x', ref: 'b' }, now);
    addJob(d, { agent: 'prototypes', kind: 'task', title: 'x' }, now).state = 'stuck';
    d.ideas[0].state = 'review'; d.ideas.push({ id: 's', title: 'S', state: 'suggested', steps: [] });
    d.questions.push({ id: 'q', agent: 'marketing', ref: 'a', text: 'Ilang watts?', answer: null }, { id: 'q2', agent: 'marketing', ref: 'a', text: 'old', answer: 'x' });
    d.answers.push({ id: 'n', agent: 'marketing', title: 't', text: 'x', read: false }, { id: 'n2', agent: 'marketing', title: 't', text: 'x', read: true });
  });
  assert.deepEqual(types(store), ['stuck', 'draft', 'idea', 'pick', 'question', 'answer']);
  const v = view(store);
  assert.equal(v.count, 6); assert.deepEqual(v.ready.map((d) => d.id), ['c']);
  assert.equal(v.agents.marketing.text, '3 things need you');
});

test('without Facebook, a post older than 3 days asks for its numbers', () => {
  const store = testStore((d) => { d.drafts.push(draft({ id: 'p', state: 'posted', postedOn: '2026-12-10' })); });
  assert.deepEqual(types(store, at('2026-12-12 23:00')), []);
  assert.deepEqual(types(store, at('2026-12-13 08:00')), ['numbers']);
  assert.deepEqual(view(store).coming, [{ title: 'AquaLert', checkOn: '2026-12-13' }]);
  store.update((d) => { d.facebook.state = 'on'; d.drafts[0].postId = '1'; }); assert.deepEqual(types(store, at('2026-12-13 08:00')), []);
});

test('a limit whose reset time has passed is not shown as a live number', () => {
  const store = testStore((d) => { d.usage = closed; });
  assert.deepEqual(view(store).usage.five, { pct: 72, resetsAt: closed.five.resetsAt, cleared: false });
  const later = view(store, null, at('2026-12-12 15:01')).usage.five;
  assert.deepEqual([later.pct, later.cleared], [null, true]);
});

test('the Plan says what is happening to each post', () => {
  const store = testStore((d) => {
    d.drafts.push(draft({ id: 'a', topicId: 'topic-start-1' }), draft({ id: 'b', topicId: 'topic-start-2', state: 'ready' }), draft({ id: 'c', topicId: 'topic-start-3' }));
    addJob(d, { agent: 'marketing', kind: 'change', title: 'x', ref: 'c' }, now);
  });
  assert.deepEqual(view(store).plan.map((p) => p.status), ['waiting', 'ready', 'changing', 'idea', 'idea', 'idea']);
  store.update((d) => { d.drafts = []; d.jobs = []; });
  assert.deepEqual(view(store).plan.slice(0, 2).map((p) => p.status), ['tonight', 'idea']);
});

test('text reaches the page exactly as it was written', () => {
  const title = '<script>alert("₱")</script> ñ 🌱';
  const store = testStore((d) => { d.topics[0].title = title; });
  assert.equal(JSON.parse(JSON.stringify(view(store))).plan[0].title, title);
});

test('the list of last jobs is short, newest first, with failures marked', () => {
  const store = testStore((d) => {
    for (let i = 0; i < 9; i++) Object.assign(addJob(d, { agent: 'marketing', kind: 'routine', title: 'Draft the next post' }, now), { state: i === 8 ? 'stuck' : 'done', subject: 'T' + i, endedAt: at(`2026-12-12 0${i}:00`).toISOString() });
  });
  const { lastJobs } = view(store);
  assert.equal(lastJobs.length, 5); assert.deepEqual([lastJobs[0].label, lastJobs[0].state], ['T8 post', 'stuck']);
});

test('a question is not asked anymore once its post is up or thrown away', () => {
  for (const [state, shown] of [['waiting', true], ['ready', true], ['posted', false], ['thrown', false]]) {
    const store = testStore((d) => { d.drafts.push(draft({ id: 'a', state, postedOn: state === 'posted' ? '2026-12-12' : null })); d.questions.push({ id: 'q', agent: 'marketing', ref: 'a', text: 'Ilang watts?', answer: null }); });
    assert.equal(buildView(store, null, at('2026-12-12 10:20')).forYou.some((c) => c.type === 'question'), shown, state);
  }
});
