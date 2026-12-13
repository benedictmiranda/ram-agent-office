// Everything the owner can press. Each action either works or says, in plain words, why not.
import { settle } from './facebook.js';
import { No, no } from './no.js';
import { addJob } from './office.js';
import { newId } from './store.js';
import { dayOf } from './time.js';
import { NAMES, changing } from './view.js';

const find = (list, id) => list.find((x) => x.id === id) ?? no("That isn't there anymore. Refresh the page.");
const words = (text, ask) => (typeof text === 'string' && text.trim() ? text.trim().slice(0, 4000) : no(ask));
const titled = (text) => text.split('\n')[0].slice(0, 80);
const clamp = (v, low, high, was) => (Number.isFinite(v) ? Math.min(high, Math.max(low, Math.round(v))) : was);

function move(list, item, by, counts) { // swaps with the next one that shows on the page
  const step = by < 0 ? -1 : 1;
  for (let i = list.indexOf(item) + step; i >= 0 && i < list.length; i += step) if (counts(list[i])) { const from = list.indexOf(item); list.splice(from, 1); list.splice(i, 0, item); return; }
}

/** A number the owner typed: 2,140 or 4.3K. Blank means they don't know it. */
function typed(text) {
  const t = String(text ?? '').trim(); if (!t) return null;
  const m = /^(\d[\d,]*(?:\.\d+)?)\s*(k?)$/i.exec(t); if (!m) no('Write only the numbers, like 2,140 or 4.3K. Leave blank what you can\'t see.');
  return Math.round(Number(m[1].replaceAll(',', '')) * (m[2] ? 1000 : 1) * 10) / 10;
}
const unanswered = (d, id) => { const x = find(d.drafts, id); if (x.state !== 'posted') no('This post is not marked as posted.'); if (d.results.some((r) => r.draftId === id)) no('You already answered this one.'); return x; };
const result = (x, now, more) => ({ id: newId('result'), draftId: x.id, postId: x.postId, title: x.title, postedOn: x.postedOn, checkedOn: dayOf(now), source: 'typed', numbers: null, note: null, noNumbers: false, ...more });

const waits = { marketing: 'Marketing is still changing this one.', prototypes: 'Prototypes is still changing this one.' };
const draft = (d, id) => { const x = find(d.drafts, id); if (changing(d, id)) no(waits.marketing); return x; };
const idea = (d, id) => { const x = find(d.ideas, id); if (changing(d, id)) no(waits.prototypes); return x; };

const ACTIONS = {
  'draft.yes'(d, { id }, now) { const x = draft(d, id); if (x.state !== 'waiting') no('You already answered this one.'); Object.assign(x, { state: 'ready', decidedAt: now.toISOString() }); },
  'draft.no'(d, { id }, now) {
    const x = draft(d, id); if (!['waiting', 'ready'].includes(x.state)) no('You already answered this one.');
    Object.assign(x, { state: 'thrown', decidedAt: now.toISOString() });
    const t = d.topics.find((y) => y.id === x.topicId); if (t) t.gone = true;
  },
  'draft.undo'(d, { id }) {
    const x = draft(d, id);
    if (x.state === 'posted') { if (d.results.some((r) => r.draftId === id)) no('Its numbers are already in, so it stays posted.'); for (const p of d.facebook.posts) if (p.draftId === id) { p.draftId = null; p.not.push(id); } return void Object.assign(x, { state: 'ready', postedOn: null, postId: null }); }
    if (!['ready', 'thrown'].includes(x.state)) no('There is nothing to undo.');
    Object.assign(x, { state: 'waiting', decidedAt: null });
    const t = d.topics.find((y) => y.id === x.topicId); if (t) t.gone = false;
  },
  'draft.change'(d, { id, note }, now) {
    const x = draft(d, id); if (!['waiting', 'ready'].includes(x.state)) no('You already answered this one.');
    const text = words(note, 'Write what should change first.');
    x.changes.push({ note: text, at: now.toISOString() }); x.state = 'waiting';
    addJob(d, { agent: 'marketing', kind: 'change', title: `Change: ${x.title}`, text, ref: id }, now);
  },
  'draft.posted'(d, { id, day }, now) {
    const x = draft(d, id); if (x.state !== 'ready') no(x.state === 'posted' ? 'You already marked this one as posted.' : 'Say yes to this post first.');
    if (!/^\d{4}-\d\d-\d\d$/.test(day ?? '') || Number.isNaN(Date.parse(day))) no('Choose the day you posted it.');
    if (day > dayOf(now)) no("That day is in the future. Choose the day you posted it.");
    Object.assign(x, { state: 'posted', postedOn: day });
  },

  'result.type'(d, { id, plays, watch, follows, shares, comments }, now) {
    const x = unanswered(d, id), numbers = { plays: typed(plays), watch: typed(watch), follows: typed(follows), shares: typed(shares), comments: typed(comments), curve: null, length: null };
    if (Object.values(numbers).every((v) => v === null)) no('Type at least one number first.');
    d.results.push(result(x, now, { numbers }));
  },
  'result.skip'(d, { id }, now) { d.results.push(result(unanswered(d, id), now, { noNumbers: true })); },
  'match.answer'(d, { id, same }) { if (!d.facebook.unsure.some((u) => u.postId === id)) no('You already answered this one.'); settle(d, id, !!same); },

  'topic.add'(d, { title }) { d.topics.push({ id: newId('topic'), title: titled(words(title, 'Write the idea first.')), line: null, from: 'owner', gone: false }); },
  'topic.remove'(d, { id }) { const t = find(d.topics, id); if (d.drafts.some((x) => x.topicId === id && ['waiting', 'ready'].includes(x.state))) no('This one already has a draft. Throw the draft away instead.'); t.gone = true; },
  'topic.move'(d, { id, by }) { move(d.topics, find(d.topics, id), by, (t) => !t.gone && !d.drafts.some((x) => x.topicId === t.id && x.state === 'posted')); },

  'idea.keep'(d, { id }, now) { const x = idea(d, id); if (x.state !== 'review') no('You already answered this one.'); Object.assign(x, { was: x.state, state: 'kept', decidedAt: now.toISOString() }); },
  'idea.throw'(d, { id }, now) { const x = idea(d, id); if (x.state === 'thrown') no('You already answered this one.'); Object.assign(x, { was: x.state, state: 'thrown', decidedAt: now.toISOString() }); },
  'idea.undo'(d, { id }) { const x = idea(d, id); if (!x.was) no('There is nothing to undo.'); Object.assign(x, { state: x.was === 'current' && d.ideas.some((i) => i.state === 'current') ? 'paused' : x.was, was: null, decidedAt: null }); },
  'idea.change'(d, { id, note }, now) {
    const x = idea(d, id); if (!x.version) no('There is nothing to change yet.');
    addJob(d, { agent: 'prototypes', kind: 'change', title: `Change: ${x.title}`, text: words(note, 'Write what should change first.'), ref: id }, now);
  },
  'idea.add'(d, { title }, now) { d.ideas.push({ id: newId('idea'), title: titled(words(title, 'Write the idea first.')), purpose: '', steps: [], state: 'list', tryNote: null, version: 0, from: 'owner', createdAt: now.toISOString(), decidedAt: null }); },
  'idea.move'(d, { id, by }) { const x = find(d.ideas, id); move(d.ideas, x, by, (i) => i.state === x.state); },
  'idea.pick'(d, { id }) { const x = find(d.ideas, id); if (x.state !== 'suggested') no('You already picked this one.'); x.state = 'list'; },
  'idea.none'(d, _, now) { for (const x of d.ideas) if (x.state === 'suggested') Object.assign(x, { state: 'thrown', decidedAt: now.toISOString() }); },

  'question.answer'(d, { id, text }, now) {
    const q = find(d.questions, id); if (q.answer !== null) no('You already answered this one.');
    q.answer = words(text, 'Write your answer first.');
    addJob(d, { agent: q.agent, kind: 'answer', title: `Use your answer: ${titled(q.text)}`.slice(0, 80), text: `Question: ${q.text}\nAnswer: ${q.answer}`, ref: q.ref }, now);
  },
  'question.skip'(d, { id }) { const q = find(d.questions, id); if (q.answer !== null) no('You already answered this one.'); q.answer = ''; },
  'answer.read'(d, { id }) { find(d.answers, id).read = true; },
  'report.open'(d, { id }) { find(d.reports, id).opened = true; },

  'job.add'(d, { agent, text }, now) { if (!Object.hasOwn(NAMES, agent)) no('Nobody works at that desk yet.'); const t = words(text, 'Write the job first.'); addJob(d, { agent, kind: 'task', title: titled(t), text: t }, now); },
  'job.retry'(d, { id }) { const j = find(d.jobs, id); if (j.state !== 'stuck') no('This one is not stuck anymore.'); Object.assign(j, { state: 'waiting', tries: 0, error: null, notBefore: null, endedAt: null }); },
  'job.drop'(d, { id }, now) { const j = find(d.jobs, id); if (!['stuck', 'waiting'].includes(j.state)) no(j.state === 'running' ? 'It already started, so let it finish.' : 'This one is already finished.'); Object.assign(j, { state: 'skipped', endedAt: now.toISOString() }); },

  'routine.set'(d, { agent, on }) { if (!Object.hasOwn(NAMES, agent)) no('Nobody works at that desk yet.'); d.settings.routines[agent] = !!on; },
  'settings.set'(d, { nightly, five, week }) {
    const s = d.settings;
    s.nightly = clamp(nightly, 0, 9, s.nightly); s.limits.five = clamp(five, 10, 100, s.limits.five); s.limits.week = clamp(week, 10, 100, s.limits.week);
  },
  'facts.save'(d, { text }, now, store) { store.saveFacts(words(typeof text === 'string' ? text.slice(0, 20000) : text, 'The fact sheet is empty.')); },
  'facts.approve'(d, _, now, store) {
    if (!store.facts().trim()) no('The fact sheet is empty.');
    const t = now.toISOString(); d.settings.factsApproved = t;
    for (const agent of Object.keys(NAMES)) d.routines[agent] ??= t;
  },
};

/** @returns {Promise<{ok: true} | {ok: false, say: string}>} */
export async function act(store, name, input, now, more = {}) {
  const action = Object.hasOwn(ACTIONS, name) ? ACTIONS[name] : Object.hasOwn(more, name) ? more[name] : null;
  if (!action || !input || typeof input !== 'object') return { ok: false, say: 'The office does not know how to do that.' };
  try {
    if (action === more[name]) await action(store, input, now); else store.update((d) => action(d, input, now, store));
    return { ok: true };
  } catch (e) {
    if (e instanceof No) return { ok: false, say: e.message };
    throw e;
  }
}
