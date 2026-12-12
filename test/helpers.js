import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openStore } from '../server/store.js';
import { seed } from '../starter/seed.js';

export const tempDir = () => mkdtempSync(path.join(os.tmpdir(), 'agent-office-test-'));

/** A local time: at('2026-12-12 10:20') */
export const at = (text) => new Date(text.replace(' ', 'T') + ':00');

/** A store with the starting records, the fact sheet approved, and any changes a test needs. */
export function testStore(change = () => {}, approved = '2026-12-12 00:00') {
  const store = openStore(tempDir(), seed);
  store.update((d) => {
    const t = at(approved).toISOString();
    d.settings.factsApproved = t;
    Object.assign(d.routines, { marketing: t, prototypes: t, manager: t });
    change(d);
  });
  return store;
}

export const draft = (more = {}) => ({
  id: 'draft-1', topicId: 'topic-1', title: 'AquaLert', line: 'iot', text: 'Gabi na.\n\nTumataas ang tubig.', film: 'The real tower', why: 'Real people get views',
  check: [], state: 'waiting', changes: [], earlier: [], createdAt: at('2026-12-12 01:10').toISOString(), decidedAt: null, postedOn: null, postId: null, ...more,
});

/** What an agent gets while it works. `answers` are Claude's answers in order; a function gets the options and the job folder. */
export function testCtx(store, answers, { now = '2026-12-12 10:00', pages = [] } = {}) {
  const dir = tempDir(), asked = [];
  return {
    store, dir, asked, now: () => at(now), subject() {}, activity() {},
    async claude(options) {
      asked.push(options); const a = answers.shift();
      if (a instanceof Error) throw a;
      return typeof a === 'function' ? a(dir, options) : a;
    },
    async checkPage() { return pages.shift() ?? { ok: true, problem: null, checked: true }; },
  };
}
export const job = (more = {}) => ({ id: 'job-1', agent: 'marketing', kind: 'routine', title: 't', text: null, ref: null, ...more });
