// What the agents do each night, and what is due right now.
import { dayOf, lastSlot } from './time.js';

export const MAX_OPEN_DRAFTS = 3;
const TITLES = { marketing: 'Draft the next post', prototypes: 'Next prototype step', manager: 'Morning report' };

/** How many jobs each agent gets in the night of this day. The report counts as one. */
export function tonight(nightly, day) {
  const jobs = { marketing: 0, prototypes: 0, manager: nightly > 0 ? 1 : 0 };
  if (nightly === 2) {
    const night = Math.round(Date.parse(day) / 864e5);
    jobs[night % 2 ? 'marketing' : 'prototypes'] = 1;
  } else if (nightly > 2) {
    jobs.marketing = jobs.prototypes = 1;
    for (let extra = 0; extra < nightly - 3; extra++) jobs[extra % 2 ? 'marketing' : 'prototypes']++;
  }
  return jobs;
}

/** Nightly jobs whose hour has come since the last time. Missed nights count once. */
export function dueJobs(data, now) {
  const due = { jobs: [], skipped: [], slots: {} };
  if (!data.settings.factsApproved) return due;

  for (const agent of ['marketing', 'prototypes', 'manager']) {
    const slot = lastSlot(agent, now);
    const handled = data.routines[agent] ?? data.settings.factsApproved;
    if (new Date(handled) >= slot) continue;
    due.slots[agent] = slot.toISOString();
    if (!data.settings.routines[agent]) continue;

    let count = tonight(data.settings.nightly, dayOf(slot))[agent];
    if (!count) continue;
    if (agent === 'marketing') {
      const open = data.drafts.filter((d) => d.state === 'waiting' || d.state === 'ready').length;
      count = Math.min(count, MAX_OPEN_DRAFTS - open);
      if (count <= 0) { due.skipped.push({ agent, why: `${open} posts are already waiting` }); continue; }
    }
    if (agent === 'prototypes' && !data.ideas.some((i) => ['list', 'current', 'paused'].includes(i.state)) && data.ideas.some((i) => i.state === 'suggested')) {
      due.skipped.push({ agent, why: 'Waiting for you to pick an idea' });
      continue;
    }
    for (let i = 0; i < count; i++) due.jobs.push({ agent, kind: 'routine', title: TITLES[agent] });
  }
  return due;
}
