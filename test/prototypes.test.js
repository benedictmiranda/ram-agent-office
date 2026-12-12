import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { prototypeDir, prototypes } from '../server/prototypes.js';
import { job, testCtx, testStore } from './helpers.js';

/** Claude "builds" by writing a page, then answers. */
const builds = (html, more = {}) => (dir) => {
  mkdirSync(path.join(dir, 'site'), { recursive: true }); writeFileSync(path.join(dir, 'site', 'index.html'), html);
  return { steps: [], purpose: '', did: 'Drew the first screen', tryNote: null, question: null, ...more };
};
const four = { steps: ['First screen', 'Count the points', 'Result page', 'Message button'] };
const task = (more) => job({ agent: 'prototypes', ...more });
const page = (store, idea) => readFileSync(path.join(prototypeDir(store, idea), 'index.html'), 'utf8');

test('the first job on an idea writes its steps and finishes the first one', async () => {
  const store = testStore(), ctx = testCtx(store, [builds('<h1>v1</h1>', four)]);
  const { done } = await prototypes.run(ctx, task()), idea = store.data.ideas[0];
  assert.equal(idea.state, 'current'); assert.equal(idea.version, 1);
  assert.deepEqual(idea.steps.map((s) => [s.title, s.done]), [['First screen', true], ['Count the points', false], ['Result page', false], ['Message button', false]]);
  assert.equal(page(store, idea), '<h1>v1</h1>');
  assert.equal(ctx.asked[0].files, true);
  assert.match(done, /Wi-Fi checker/);
});

test('the next job starts from the last good version and does the next step', async () => {
  const store = testStore(); await prototypes.run(testCtx(store, [builds('<h1>v1</h1>', four)]), task());
  const ctx = testCtx(store, [(dir) => { assert.equal(readFileSync(path.join(dir, 'site', 'index.html'), 'utf8'), '<h1>v1</h1>'); return builds('<h1>v2</h1>')(dir); }]);
  await prototypes.run(ctx, task());
  assert.match(ctx.asked[0].prompt, /Count the points/);
  assert.equal(store.data.ideas[0].version, 2); assert.equal(store.data.ideas[0].steps[1].done, true);
});

test('too few steps, or nothing built, is a wrong answer', async () => {
  for (const a of [builds('<h1>x</h1>', { steps: ['one', 'two'] }), () => ({ ...four, purpose: '', did: 'x', tryNote: null, question: null })]) {
    const store = testStore();
    await assert.rejects(prototypes.run(testCtx(store, [a]), task()), (e) => e.kind === 'bad-answer');
    assert.equal(store.data.ideas[0].version, 0); assert.equal(store.data.ideas[0].steps.length, 0);
  }
});

test('a page with an error gets one repair, told what was wrong', async () => {
  const store = testStore(), ctx = testCtx(store, [builds('<h1>bad</h1>', four), builds('<h1>fixed</h1>')], { pages: [{ ok: false, problem: 'foo is not defined', checked: true }] });
  await prototypes.run(ctx, task());
  assert.match(ctx.asked[1].prompt, /foo is not defined/); assert.equal(page(store, store.data.ideas[0]), '<h1>fixed</h1>');
});

test('if the repair fails too, the last good version stays', async () => {
  const store = testStore(); await prototypes.run(testCtx(store, [builds('<h1>good</h1>', four)]), task());
  const broken = { ok: false, problem: 'foo is not defined', checked: true };
  await assert.rejects(prototypes.run(testCtx(store, [builds('<h1>bad</h1>'), builds('<h1>worse</h1>')], { pages: [broken, broken] }), task()), (e) => e.kind === 'page' && /foo is not defined/.test(e.message));
  assert.equal(page(store, store.data.ideas[0]), '<h1>good</h1>'); assert.equal(store.data.ideas[0].steps[1].done, false);
});

test('after the last step it waits for the owner, and the next night starts the next idea', async () => {
  const store = testStore((d) => { d.ideas[0].state = 'current'; d.ideas[0].steps = [{ title: 'Only one left', done: false, note: null }]; });
  await prototypes.run(testCtx(store, [builds('<h1>end</h1>', { tryNote: 'Open it on your phone' })]), task());
  assert.equal(store.data.ideas[0].state, 'review'); assert.equal(store.data.ideas[0].tryNote, 'Open it on your phone');
  await prototypes.run(testCtx(store, [builds('<h1>new</h1>', four)]), task());
  assert.equal(store.data.ideas[1].state, 'current');
});

test('an idea thrown away while it is being worked on stays thrown away', async () => {
  const store = testStore(), ctx = testCtx(store, [(dir) => { store.update((d) => { d.ideas[0].state = 'thrown'; }); return builds('<h1>v1</h1>', four)(dir); }]);
  await prototypes.run(ctx, task()); assert.equal(store.data.ideas[0].state, 'thrown');
});

test('a typed new idea starts right away; the open one is paused and comes next', async () => {
  const store = testStore(); await prototypes.run(testCtx(store, [builds('<h1>wifi</h1>', four)]), task());
  const route = { what: 'new', ideaId: null, title: 'Alarm quiz', purpose: 'Shops see what they need', answer: null };
  const ctx = testCtx(store, [route, builds('<h1>alarm</h1>', four)]);
  await prototypes.run(ctx, task({ kind: 'task', text: 'gawa ka ng quiz for fire alarms' }));
  const made = store.data.ideas.find((i) => i.title === 'Alarm quiz'), wifi = store.data.ideas.find((i) => i.id === 'idea-start-1');
  assert.equal(made.state, 'current'); assert.equal(made.from, 'owner'); assert.equal(wifi.state, 'paused'); assert.equal(page(store, wifi), '<h1>wifi</h1>');
  assert.equal(store.data.answers.length, 1, 'the owner sees that it was done');
  store.update(() => { made.state = 'kept'; });
  await prototypes.run(testCtx(store, [builds('<h1>wifi 2</h1>')]), task());
  assert.equal(wifi.state, 'current'); assert.equal(wifi.version, 2);
});

test('a typed change to a finished prototype goes back to the owner', async () => {
  const store = testStore((d) => { Object.assign(d.ideas[0], { state: 'kept', version: 1, steps: [{ title: 'a', done: true }] }); });
  const dir = path.join(store.dir, 'prototypes', 'idea-start-1', 'v1'); mkdirSync(dir, { recursive: true }); writeFileSync(path.join(dir, 'index.html'), '<h1>old</h1>');
  await prototypes.run(testCtx(store, [{ what: 'finished', ideaId: 'idea-start-1', title: null, purpose: null, answer: null }, builds('<h1>blue</h1>')]), task({ kind: 'task', text: 'make the Wi-Fi checker blue' }));
  assert.equal(store.data.ideas[0].state, 'review'); assert.equal(store.data.ideas[0].version, 2);
  await prototypes.run(testCtx(store, [builds('<h1>green</h1>')]), task({ kind: 'change', ref: 'idea-start-1', text: 'green' }));
  assert.equal(page(store, store.data.ideas[0]), '<h1>green</h1>'); assert.ok(existsSync(path.join(dir, 'index.html')), 'earlier versions are kept');
});

test('a typed question gets a plain answer and builds nothing', async () => {
  const store = testStore();
  await prototypes.run(testCtx(store, [{ what: 'answer', ideaId: null, title: null, purpose: null, answer: 'Yes, as a web page.' }]), task({ kind: 'task', title: 'Can you?', text: 'can you make a calculator?' }));
  assert.equal(store.data.answers[0].text, 'Yes, as a web page.'); assert.equal(store.data.ideas[0].version, 0);
});

test('with no ideas left, it suggests three and starts none', async () => {
  const store = testStore((d) => { d.ideas = []; });
  const ideas = ['A', 'B', 'C', 'D'].map((title) => ({ title, purpose: 'p' }));
  await prototypes.run(testCtx(store, [{ ideas }]), task());
  assert.deepEqual(store.data.ideas.map((i) => [i.title, i.state]), [['A', 'suggested'], ['B', 'suggested'], ['C', 'suggested']]);
});
