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
