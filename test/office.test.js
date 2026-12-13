import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { JobError } from '../server/claude.js';
import { addJob, createOffice } from '../server/office.js';
import { at, tempDir, testStore } from './helpers.js';

/** An office with a hand-set clock and agents that do what the test says. */
function setup({ change, start = '2026-12-12 10:00', run = async () => ({ done: 'Did it' }) } = {}) {
  const store = testStore((d) => {
    const t = at(start).toISOString();
    Object.assign(d.routines, { marketing: t, prototypes: t, manager: t });
    change?.(d);
  });
  const clock = { now: at(start) }, ran = [];
  const agent = (name) => ({ run: async (ctx, job) => { ran.push(`${name}:${job.title}`); return run(ctx, job, name); } });
  const claude = { run: async () => ({ output: { ok: true }, tokens: 100 }), stop() { claude.stopped = true; } };
  const office = createOffice({ store, claude, now: () => clock.now, workDir: tempDir(), agents: { marketing: agent('marketing'), prototypes: agent('prototypes'), manager: agent('manager') } });
  const add = (agentName, kind, title) => store.update((d) => addJob(d, { agent: agentName, kind, title }, clock.now));
  const all = async () => { for (let i = 0; i < 12; i++) { office.tick(); await office.idle(); } };
  return { store, clock, ran, office, claude, add, all, job: (title) => store.data.jobs.find((j) => j.title === title) };
}
const full = (pct = 70) => ({ five: { pct, resetsAt: at('2026-12-12 15:00').toISOString() }, week: { pct: 10, resetsAt: at('2026-12-15 09:00').toISOString() }, readAt: null });

test('changes and answers come first, then typed jobs, then routines, one at a time', async () => {
  let at_once = 0, most = 0;
  const o = setup({ run: async () => { most = Math.max(most, ++at_once); await new Promise((r) => setTimeout(r, 5)); at_once--; return { done: 'ok' }; } });
  o.add('marketing', 'routine', 'r1'); o.add('prototypes', 'task', 't1'); o.add('marketing', 'task', 't2'); o.add('marketing', 'change', 'c1'); o.add('prototypes', 'answer', 'a1');
  await o.all();
  assert.deepEqual(o.ran, ['marketing:c1', 'prototypes:a1', 'prototypes:t1', 'marketing:t2', 'marketing:r1']);
  assert.equal(most, 1);
  assert.ok(o.store.data.jobs.every((j) => j.state === 'done' && j.endedAt && j.result === 'ok'));
});

test('the night routines start by themselves at their hour', async () => {
  const o = setup({ start: '2026-12-12 23:00' });
  await o.all(); assert.deepEqual(o.ran, []);
  o.clock.now = at('2026-12-13 01:00'); await o.all();
  assert.deepEqual(o.ran, ['marketing:Draft the next post']);
  o.clock.now = at('2026-12-13 06:01'); await o.all(); await o.all();
  assert.deepEqual(o.ran, ['marketing:Draft the next post', 'prototypes:Next prototype step', 'manager:Morning report']);
});

test('over the plan limit nothing starts, except the report, which cannot use Claude', async () => {
  let error;
  const o = setup({ change: (d) => { d.usage = full(60); }, run: async (ctx, job) => { if (job.agent === 'manager') await ctx.claude({}).catch((e) => { error = e; }); return { done: 'ok' }; } });
  o.add('marketing', 'task', 't1'); o.add('manager', 'routine', 'report');
  await o.all();
  assert.deepEqual(o.ran, ['manager:report']);
  assert.equal(error.kind, 'limit');
  assert.equal(o.job('t1').state, 'waiting');
  o.clock.now = at('2026-12-12 15:01'); await o.all();
  assert.equal(o.job('t1').state, 'done');
});

test('a failed job waits 5 minutes, tries once more, then is stuck with a plain reason', async () => {
  const o = setup({ run: async () => { throw new JobError('bad-answer'); } });
  o.add('marketing', 'task', 't1'); await o.all();
  assert.equal(o.ran.length, 1); assert.equal(o.job('t1').state, 'waiting');
  o.clock.now = at('2026-12-12 10:04'); await o.all(); assert.equal(o.ran.length, 1);
  o.clock.now = at('2026-12-12 10:05'); await o.all();
  assert.equal(o.ran.length, 2); assert.equal(o.job('t1').state, 'stuck');
  assert.match(o.job('t1').error, /empty or in the wrong shape/);
  o.clock.now = at('2026-12-12 12:00'); await o.all(); assert.equal(o.ran.length, 2);
});

test('a mistake in the office itself also ends as stuck, not as a crash', async (t) => {
  t.mock.method(console, 'error', () => {});
  const o = setup({ run: async () => { throw new TypeError('x is undefined'); } });
  o.add('marketing', 'task', 't1'); await o.all(); o.clock.now = at('2026-12-12 10:06'); await o.all();
  assert.equal(o.job('t1').state, 'stuck'); assert.match(o.job('t1').error, /x is undefined/);
});

test('signed out or not installed: stuck at once, because trying again will not help', async () => {
  const o = setup({ run: async () => { throw new JobError('signed-out'); } });
  o.add('marketing', 'task', 't1'); await o.all();
  assert.equal(o.ran.length, 1); assert.equal(o.job('t1').state, 'stuck'); assert.match(o.job('t1').error, /^Sign in to Claude Code again/);
});

test('reaching the plan limit mid-job puts it back in line and is not counted as a try', async () => {
  const until = at('2026-12-12 14:00').toISOString(); let hit = true;
  const o = setup({ run: async () => { if (hit) throw new JobError('limit', null, until); return { done: 'ok' }; } });
  o.add('marketing', 'task', 't1'); await o.all();
  assert.equal(o.ran.length, 1); assert.equal(o.job('t1').state, 'waiting'); assert.equal(o.job('t1').tries, 0);
  assert.deepEqual(o.store.data.usage.five, { pct: 100, resetsAt: until });
  hit = false; o.clock.now = at('2026-12-12 14:01'); await o.all();
  assert.equal(o.job('t1').state, 'done');
});

test('a job that was running when the laptop shut down goes back in line', async () => {
  const o = setup();
  o.add('marketing', 'task', 't1');
  o.store.update((d) => { Object.assign(d.jobs[0], { state: 'running', tries: 1, startedAt: at('2026-12-12 09:00').toISOString() }); });
  o.office.start(); await new Promise((r) => setTimeout(r, 30)); await o.office.idle(); await o.office.stop();
  assert.deepEqual(o.ran, ['marketing:t1']); assert.equal(o.job('t1').tries, 1); assert.equal(o.job('t1').state, 'done');
});

test('closing the office stops Claude and keeps the job', async () => {
  let fail; const o = setup({ run: () => new Promise((_, no) => { fail = no; }) });
  o.claude.stop = () => fail(new JobError('stopped'));
  o.add('marketing', 'task', 't1'); o.office.tick();
  assert.equal(o.office.running.agent, 'marketing');
  await o.office.stop(); o.office.tick(); await o.office.idle();
  assert.equal(o.ran.length, 1); assert.equal(o.job('t1').state, 'waiting'); assert.equal(o.job('t1').tries, 0);
});

test('every agent is told the rules of the office, whatever the job', async () => {
  let told; const o = setup({ run: async (ctx) => { await ctx.claude({ system: 'You are Marketing.' }); return { done: 'ok' }; } });
  o.claude.run = async ({ system }) => { told = system; return { output: {}, tokens: 1 }; };
  o.add('marketing', 'task', 't1'); await o.all();
  assert.match(told, /Never touch floodwatch/); assert.match(told, /Never make up reviews, customers/); assert.match(told, /You are Marketing\.$/);
});

test('a prototype page that is still broken after its repair is stuck at once', async () => {
  const o = setup({ run: async () => { throw new JobError('page', 'foo is not defined'); } });
  o.add('prototypes', 'task', 't1'); await o.all();
  assert.equal(o.job('t1').state, 'stuck'); assert.match(o.job('t1').error, /last good version is still there.*foo is not defined/);
});

test('tokens, usage and live activity are recorded', async () => {
  const seen = [], o = setup({ run: async (ctx) => { ctx.subject('the AquaLert post'); await ctx.claude({}); await ctx.claude({}); return { done: 'ok' }; } });
  o.claude.run = async ({ onActivity, onUsage, model }) => { onActivity('Writing a.html'); onUsage({ five: { pct: 12, resetsAt: at('2026-12-12 15:00').toISOString() }, week: null }); assert.equal(model, 'sonnet'); return { output: {}, tokens: 150 }; };
  o.office.onActivity(() => seen.push(o.office.running && [o.office.running.subject, o.office.running.activity]));
  o.add('marketing', 'task', 't1'); await o.all();
  assert.equal(o.job('t1').tokens, 300);
  assert.equal(o.store.data.usage.five.pct, 12); assert.equal(o.store.data.usage.readAt, at('2026-12-12 10:00').toISOString());
  assert.ok(seen.some((s) => s?.[0] === 'the AquaLert post' && s[1] === 'Writing a.html'));
  assert.equal(o.office.running, null);
});

test('a job that already started may finish when the limit is reached between its steps', async () => {
  const o = setup({ run: async (ctx) => { await ctx.claude({}); ctx.store.update((d) => { d.usage = full(75); }); await ctx.claude({}); return { done: 'ok' }; } });
  o.add('prototypes', 'task', 't1'); await o.all();
  assert.equal(o.job('t1').state, 'done'); assert.equal(o.job('t1').tokens, 200);
});

test('a whole job gets 20 minutes, however many times it asks Claude', async () => {
  const limits = [], o = setup({ run: async (ctx) => { await ctx.claude({}); o.clock.now = new Date(+o.clock.now + 12 * 60e3); await ctx.claude({}); return { done: 'ok' }; } });
  o.claude.run = async ({ timeoutMs }) => { limits.push(timeoutMs / 60e3); return { output: {}, tokens: 1 }; };
  o.add('prototypes', 'task', 't1'); await o.all(); assert.deepEqual(limits, [20, 8]);
});

test('a job never starts with files left over from an earlier try', async () => {
  const seen = [], o = setup({ run: async (ctx) => { seen.push({ dir: ctx.dir, files: readdirSync(ctx.dir) }); if (seen.length === 1) throw new JobError('stopped'); return { done: 'ok' }; } });
  o.add('prototypes', 'task', 't1'); o.office.tick(); await o.office.idle();
  mkdirSync(seen[0].dir, { recursive: true }); writeFileSync(path.join(seen[0].dir, 'half.html'), 'x');
  await o.all(); assert.equal(seen.length, 2); assert.deepEqual(seen[1].files, []);
});
