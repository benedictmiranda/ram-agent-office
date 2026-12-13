import test from 'node:test';
import assert from 'node:assert/strict';
import { marketing, planDays, unknownNumbers } from '../server/marketing.js';
import { at, draft, job, testCtx, testStore } from './helpers.js';

const answer = (more = {}) => ({
  kind: 'draft', draft: { title: 'AquaLert sa gabi', line: 'iot', text: 'Gabi na.\n\nTumataas ang tubig 🌊', film: 'The real tower', why: 'Real people get more views' },
  answer: null, newTopics: [], notes: [], question: null, ...more,
});
const bad = (e) => { assert.equal(e.kind, 'bad-answer'); return true; };

test('the nightly job drafts the first topic that has no draft yet', async () => {
  const store = testStore((d) => { d.drafts.push(draft({ topicId: d.topics[0].id })); });
  const { done } = await marketing.run(testCtx(store, [answer()]), job());
  const made = store.data.drafts[1];
  assert.equal(made.topicId, store.data.topics[1].id);
  assert.equal(made.title, store.data.topics[1].title);
  assert.equal(made.state, 'waiting'); assert.equal(made.text, 'Gabi na.\n\nTumataas ang tubig 🌊');
  assert.match(done, /^Drafted a post: /);
});

test('Claude is given the fact sheet, the topic, past answers, and results', async () => {
  const store = testStore((d) => {
    d.drafts.push(draft({ id: 'a', topicId: d.topics[0].id, title: 'Old post', state: 'thrown', changes: [{ note: 'Too salesy', at: at('2026-12-11 08:00').toISOString() }] }));
    d.results.push({ id: 'r1', draftId: 'a', title: 'RFID demo', postedOn: '2026-12-05', checkedOn: '2026-12-08', source: 'typed', numbers: { plays: 2140, watch: 9, follows: 6, shares: 14, comments: null, curve: null }, note: 'Open with the device working' });
  });
  store.saveFacts('RAM e-Solutions is in Talavera. FACT-MARK');
  const ctx = testCtx(store, [answer()]); await marketing.run(ctx, job());
  const { prompt, files } = ctx.asked[0];
  for (const part of ['FACT-MARK', store.data.topics[0].title, 'Old post', 'Too salesy', 'RFID demo', '2,140', 'Open with the device working', '4,300', '141 to 359']) assert.ok(prompt.includes(part), part);
  assert.ok(!/null (views|seconds|new|shares|comments)/.test(prompt), 'missing numbers are left out, not passed on');
  assert.equal(files ?? false, false, 'writing a post needs no file tools');
});

test('new topics are kept only when fewer than 3 are left, and never repeated', async () => {
  const extra = { newTopics: [{ title: 'CCTV sa tindahan', line: 'cctv' }, { title: 'cctv sa TINDAHAN ', line: 'cctv' }, { title: ' ', line: 'cctv' }] };
  const plenty = testStore(); const before = plenty.data.topics.length;
  await marketing.run(testCtx(plenty, [answer(extra)]), job());
  assert.equal(plenty.data.topics.length, before);
  const few = testStore((d) => { d.topics = d.topics.slice(0, 3); });
  const ctx = testCtx(few, [answer(extra)]); await marketing.run(ctx, job());
  assert.deepEqual(few.data.topics.slice(3).map((t) => [t.title, t.from]), [['CCTV sa tindahan', 'marketing']]);
  assert.match(ctx.asked[0].prompt, /new topics/i);
});

test('with no topics left, Marketing picks one itself', async () => {
  const store = testStore((d) => { d.topics = []; });
  await marketing.run(testCtx(store, [answer()]), job());
  assert.equal(store.data.topics.length, 1); assert.equal(store.data.topics[0].title, 'AquaLert sa gabi');
  assert.equal(store.data.drafts[0].topicId, store.data.topics[0].id);
});

test('an empty or wrong answer never becomes a draft', async () => {
  for (const a of [answer({ draft: null }), answer({ draft: { ...answer().draft, text: '  \n ' } }), answer({ kind: 'answer', answer: 'Here is an idea' })]) {
    const store = testStore();
    await assert.rejects(marketing.run(testCtx(store, [a]), job()), bad);
    assert.equal(store.data.drafts.length, 0);
  }
});

test('a typed job can give a plain answer, which waits in For you', async () => {
  const store = testStore(), ctx = testCtx(store, [answer({ kind: 'answer', draft: null, answer: '1. Ninakawan ka na ba?\n2. Madilim sa likod?' })]);
  await marketing.run(ctx, job({ kind: 'task', title: 'Five hooks', text: 'give me five hooks for the CCTV reel' }));
  assert.ok(ctx.asked[0].prompt.includes('give me five hooks for the CCTV reel'));
  assert.equal(store.data.drafts.length, 0);
  assert.deepEqual(store.data.answers.map((a) => [a.agent, a.title, a.text, a.read]), [['marketing', 'Five hooks', '1. Ninakawan ka na ba?\n2. Madilim sa likod?', false]]);
});

test('a typed job that gives a draft adds its topic ahead of the ones without a draft', async () => {
  const store = testStore((d) => { d.drafts.push(draft({ topicId: d.topics[0].id })); });
  await marketing.run(testCtx(store, [answer()]), job({ kind: 'task', text: 'post about the tower' }));
  assert.equal(store.data.topics[1].title, 'AquaLert sa gabi'); assert.equal(store.data.topics[1].from, 'owner');
  assert.equal(store.data.drafts[1].topicId, store.data.topics[1].id);
});

test('a change keeps the earlier text and puts the draft back to waiting', async () => {
  const store = testStore((d) => { d.drafts.push(draft({ topicId: d.topics[0].id, text: 'Old text', changes: [{ note: 'Make it shorter', at: '' }] })); });
  const ctx = testCtx(store, [answer()]);
  await marketing.run(ctx, job({ kind: 'change', ref: 'draft-1', text: 'Make it shorter' }));
  assert.ok(ctx.asked[0].prompt.includes('Old text') && ctx.asked[0].prompt.includes('Make it shorter'));
  assert.equal(store.data.drafts.length, 1);
  assert.equal(store.data.drafts[0].text, 'Gabi na.\n\nTumataas ang tubig 🌊');
  assert.equal(store.data.drafts[0].earlier[0].text, 'Old text'); assert.equal(store.data.drafts[0].state, 'waiting');
});

test('a question goes to the owner, tied to the draft', async () => {
  const store = testStore();
  await marketing.run(testCtx(store, [answer({ question: 'How long does the battery last?' })]), job());
  const q = store.data.questions[0];
  assert.deepEqual([q.agent, q.ref, q.text, q.answer], ['marketing', store.data.drafts[0].id, 'How long does the battery last?', null]);
});

test('a checked post gets its one-line note in the same job', async () => {
  const r = { draftId: null, title: 'RFID', postedOn: '2026-12-05', checkedOn: '2026-12-08', source: 'typed', numbers: { plays: 10 }, note: null };
  const store = testStore((d) => { d.results.push({ ...r, id: 'r1' }, { ...r, id: 'r2', note: 'kept' }); });
  await marketing.run(testCtx(store, [answer({ notes: [{ id: 'r1', note: 'Start faster' }, { id: 'r2', note: 'changed' }, { id: 'nope', note: 'x' }] })]), job());
  assert.deepEqual(store.data.results.map((x) => x.note), ['Start faster', 'kept']);
});

test('numbers the owner never gave are pointed out', async () => {
  assert.deepEqual(unknownNumbers('50% off, ₱1,500', ['costs 1500']), ['50%']);
  assert.deepEqual(unknownNumbers('3 tips, 24 oras, ₱5', ['nothing']), ['24', '₱5'], 'small counts are fine, prices are not');
  const store = testStore(); store.saveFacts('The humidifier uses 200 W.');
  await marketing.run(testCtx(store, [answer({ draft: { ...answer().draft, text: '200 W lang, at 99% ng customers masaya' } })]), job());
  assert.deepEqual(store.data.drafts[0].check, ['99%']);
});

test('the Plan gives each topic the next free posting day', () => {
  const { data } = testStore((d) => {
    d.drafts.push(draft({ id: 'p', topicId: d.topics[0].id, state: 'posted', postedOn: '2026-12-14' }), draft({ id: 'r', topicId: d.topics[1].id, state: 'ready' }));
    d.topics[2].gone = true;
  });
  const plan = planDays(data, '2026-12-14');
  assert.deepEqual(plan.map((p) => [p.day, p.topic.id, p.draft?.id ?? null]), [['2026-12-16', 'topic-start-2', 'r'], ['2026-12-18', 'topic-start-4', null], ['2026-12-21', 'topic-start-5', null], ['2026-12-23', 'topic-start-6', null]]);
  assert.equal(planDays(data, '2026-12-17')[0].day, '2026-12-18', 'a missed day moves to the next posting day');
});

test('the name tag gets a short name that never stops in the middle of a word', async () => {
  const store = testStore(), said = [], ctx = testCtx(store, [answer()]); ctx.subject = (s) => said.push(s);
  await marketing.run(ctx, job({ kind: 'task', text: 'x', title: 'Sumulat ng post tungkol sa mabagal na Wi-Fi sa bahay tuwing gabi' }));
  assert.deepEqual(said, ['Sumulat ng post tungkol sa mabagal na…']);
  assert.match(ctx.asked[0].system, /"film" and "why" are notes to the owner, in plain English/); assert.match(ctx.asked[0].system, /safe for anyone to try/);
});

test('an answer that comes after the post went up leaves the post as it is', async () => {
  for (const state of ['posted', 'thrown']) {
    const store = testStore((d) => { d.drafts.push(draft({ state, postedOn: state === 'posted' ? '2026-12-11' : null })); });
    const ctx = testCtx(store, [answer({ kind: 'answer', draft: null, answer: 'I will use it in the next post.' })]);
    await marketing.run(ctx, job({ kind: 'answer', ref: 'draft-1', text: 'Question: Ilang watts?\nAnswer: 200' }));
    assert.equal(store.data.drafts.length, 1); assert.equal(store.data.drafts[0].state, state); assert.equal(store.data.drafts[0].text, draft().text);
    assert.equal(store.data.answers[0].text, 'I will use it in the next post.');
  }
});
