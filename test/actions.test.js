import test from 'node:test';
import assert from 'node:assert/strict';
import { act } from '../server/actions.js';
import { planDays } from '../server/marketing.js';
import { at, draft, testStore } from './helpers.js';

const now = at('2026-12-12 10:00');
const withDraft = (more) => testStore((d) => { d.drafts.push(draft({ topicId: d.topics[0].id, ...more })); });
const one = (store) => store.data.drafts[0];
const no = (r, say) => { assert.equal(r.ok, false); assert.match(r.say, say); };

test('yes, undo, throw away and undo', async () => {
  const store = withDraft(), topic = store.data.topics[0];
  assert.deepEqual(await act(store, 'draft.yes', { id: 'draft-1' }, now), { ok: true });
  assert.equal(one(store).state, 'ready'); assert.equal(one(store).decidedAt, now.toISOString());
  no(await act(store, 'draft.yes', { id: 'draft-1' }, now), /already/i);
  await act(store, 'draft.undo', { id: 'draft-1' }, now); assert.equal(one(store).state, 'waiting');
  await act(store, 'draft.no', { id: 'draft-1' }, now);
  assert.equal(one(store).state, 'thrown'); assert.ok(topic.gone); assert.ok(!planDays(store.data, '2026-12-12').some((p) => p.topic.id === topic.id));
  await act(store, 'draft.undo', { id: 'draft-1' }, now);
  assert.equal(one(store).state, 'waiting'); assert.equal(planDays(store.data, '2026-12-12')[0].topic.id, topic.id);
});

test('asking for a change makes a job at the front, and yes is refused until it is done', async () => {
  const store = withDraft();
  no(await act(store, 'draft.change', { id: 'draft-1', note: '  ' }, now), /what should change/i);
  await act(store, 'draft.change', { id: 'draft-1', note: 'Mas maikli' }, now);
  assert.deepEqual(store.data.jobs.map((j) => [j.agent, j.kind, j.ref, j.text]), [['marketing', 'change', 'draft-1', 'Mas maikli']]);
  assert.equal(one(store).changes[0].note, 'Mas maikli');
  no(await act(store, 'draft.yes', { id: 'draft-1' }, now), /still changing/i);
  no(await act(store, 'draft.change', { id: 'draft-1', note: 'again' }, now), /still changing/i);
  assert.equal(store.data.jobs.length, 1);
});

test('"I posted it" keeps the day, which cannot be in the future', async () => {
  const store = withDraft({ state: 'ready' });
  no(await act(store, 'draft.posted', { id: 'draft-1', day: '2026-12-13' }, now), /future/i);
  no(await act(store, 'draft.posted', { id: 'draft-1', day: 'kahapon' }, now), /day/i);
  await act(store, 'draft.posted', { id: 'draft-1', day: '2026-12-11' }, now);
  assert.equal(one(store).state, 'posted'); assert.equal(one(store).postedOn, '2026-12-11');
  await act(store, 'draft.undo', { id: 'draft-1' }, now);
  assert.equal(one(store).state, 'ready'); assert.equal(one(store).postedOn, null);
});

test('topics can be added, moved and removed, and the days stay in order', async () => {
  const store = testStore(), ids = () => planDays(store.data, '2026-12-12').map((p) => p.topic.title);
  no(await act(store, 'topic.add', { title: ' ' }, now), /write/i);
  await act(store, 'topic.add', { title: 'Alarm <b>sa</b> tindahan ₱' }, now);
  assert.equal(ids().at(-1), 'Alarm <b>sa</b> tindahan ₱');
  const last = store.data.topics.at(-1).id, first = ids()[0];
  for (let i = 0; i < 20; i++) await act(store, 'topic.move', { id: last, by: -1 }, now);
  assert.deepEqual(ids().slice(0, 2), ['Alarm <b>sa</b> tindahan ₱', first]);
  assert.equal(planDays(store.data, '2026-12-12')[0].day, '2026-12-14');
  await act(store, 'topic.remove', { id: last }, now); assert.equal(ids()[0], first);
});

test('an answer to a question becomes a job with the question and the answer', async () => {
  const store = withDraft(); store.update((d) => d.questions.push({ id: 'q1', agent: 'marketing', ref: 'draft-1', text: 'How many watts?', answer: null, at: '' }));
  no(await act(store, 'question.answer', { id: 'q1', text: '' }, now), /write/i);
  await act(store, 'question.answer', { id: 'q1', text: '200 W' }, now);
  assert.equal(store.data.questions[0].answer, '200 W');
  const j = store.data.jobs[0];
  assert.deepEqual([j.kind, j.agent, j.ref], ['answer', 'marketing', 'draft-1']); assert.match(j.text, /How many watts\?[\s\S]*200 W/);
  no(await act(store, 'question.answer', { id: 'q1', text: '300 W' }, now), /already/i);
});

test('typed jobs, trying again and dropping a job', async () => {
  const store = testStore();
  no(await act(store, 'job.add', { agent: 'marketing', text: ' ' }, now), /write/i);
  no(await act(store, 'job.add', { agent: 'scout', text: 'find clients' }, now), /nobody/i);
  await act(store, 'job.add', { agent: 'marketing', text: 'Sumulat ng post <script>alert(1)</script>' }, now);
  const j = store.data.jobs[0];
  assert.deepEqual([j.kind, j.state, j.text], ['task', 'waiting', 'Sumulat ng post <script>alert(1)</script>']);
  store.update(() => Object.assign(j, { state: 'stuck', tries: 2, error: 'x' }));
  await act(store, 'job.retry', { id: j.id }, now); assert.deepEqual([j.state, j.tries, j.error], ['waiting', 0, null]);
  await act(store, 'job.drop', { id: j.id }, now); assert.equal(j.state, 'skipped');
  no(await act(store, 'job.drop', { id: j.id }, now), /./);
});

test('limits stay in range, and routines switch on and off', async () => {
  const store = testStore();
  await act(store, 'settings.set', { nightly: 12, five: 5, week: 150 }, now);
  assert.equal(store.data.settings.nightly, 9); assert.deepEqual(store.data.settings.limits, { five: 10, week: 100 });
  await act(store, 'settings.set', { nightly: 0 }, now); assert.equal(store.data.settings.nightly, 0);
  await act(store, 'settings.set', { nightly: 'many', models: { manager: 'x' } }, now); assert.equal(store.data.settings.nightly, 0); assert.equal(store.data.settings.models.manager, 'haiku');
  await act(store, 'routine.set', { agent: 'marketing', on: false }, now); assert.equal(store.data.settings.routines.marketing, false);
});

test('approving the fact sheet starts the nights from now, not from before', async () => {
  const store = testStore((d) => { d.settings.factsApproved = null; Object.assign(d.routines, { marketing: null, prototypes: null, manager: null }); });
  no(await act(store, 'facts.approve', {}, now), /empty/i);
  await act(store, 'facts.save', { text: 'RAM e-Solutions' }, now); assert.equal(store.facts(), 'RAM e-Solutions'); assert.equal(store.data.settings.factsApproved, null);
  await act(store, 'facts.approve', {}, now);
  assert.equal(store.data.settings.factsApproved, now.toISOString()); assert.equal(store.data.routines.marketing, now.toISOString());
});

test('prototypes: keep, throw away, undo, change, add, move, pick', async () => {
  const store = testStore((d) => { d.ideas.unshift({ id: 'i9', title: 'Done one', state: 'review', steps: [], version: 4 }); d.ideas.push({ id: 's1', title: 'S1', state: 'suggested', steps: [] }, { id: 's2', title: 'S2', state: 'suggested', steps: [] }); });
  const i = (id) => store.data.ideas.find((x) => x.id === id);
  await act(store, 'idea.keep', { id: 'i9' }, now); assert.equal(i('i9').state, 'kept');
  await act(store, 'idea.undo', { id: 'i9' }, now); assert.equal(i('i9').state, 'review');
  await act(store, 'idea.throw', { id: 'i9' }, now); assert.equal(i('i9').state, 'thrown');
  await act(store, 'idea.undo', { id: 'i9' }, now); assert.equal(i('i9').state, 'review');
  await act(store, 'idea.change', { id: 'i9', note: 'Bigger buttons' }, now);
  assert.deepEqual(store.data.jobs.map((j) => [j.agent, j.kind, j.ref, j.text]), [['prototypes', 'change', 'i9', 'Bigger buttons']]);
  no(await act(store, 'idea.keep', { id: 'i9' }, now), /still changing/i);
  await act(store, 'idea.add', { title: 'Alarm quiz' }, now); assert.equal(store.data.ideas.at(-1).state, 'list');
  await act(store, 'idea.pick', { id: 's1' }, now); assert.equal(i('s1').state, 'list');
  await act(store, 'idea.none', {}, now); assert.equal(i('s2').state, 'thrown');
  await act(store, 'idea.move', { id: 's1', by: -1 }, now);
  assert.deepEqual(store.data.ideas.filter((x) => x.state === 'list').map((x) => x.title).slice(2), ['S1', 'Price list that updates from a spreadsheet', 'Alarm quiz']);
});

test('reports and answers are marked as read; unknown actions and ids are refused', async () => {
  const store = testStore((d) => { d.reports.push({ id: 'r1', opened: false }); d.answers.push({ id: 'a1', read: false }); });
  await act(store, 'report.open', { id: 'r1' }, now); await act(store, 'answer.read', { id: 'a1' }, now);
  assert.ok(store.data.reports[0].opened && store.data.answers[0].read);
  no(await act(store, 'draft.yes', { id: 'nope' }, now), /./);
  no(await act(store, 'constructor', {}, now), /./);
  no(await act(store, 'draft.yes', null, now), /./);
});
