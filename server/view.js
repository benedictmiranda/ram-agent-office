// The one picture of the office that the page gets. Everything shown there is worked out here, from the records.
import { gate } from './limits.js';
import { nextTopic, todayPlan } from './marketing.js';
import { tonight } from './routines.js';
import { addDays, dayOf, daysBetween, nextSlot } from './time.js';

export const NAMES = { manager: 'Manager', marketing: 'Marketing', prototypes: 'Prototypes' };
export const CHECK_AFTER = 3; // days
const clock = (t) => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
const active = (j) => j.state === 'waiting' || j.state === 'running';

/** Is an agent still changing this draft or prototype? */
export const changing = (data, id) => data.jobs.some((j) => j.ref === id && active(j) && (j.kind === 'change' || j.kind === 'answer'));

/** Posts that are up, with no numbers yet. */
export const unchecked = (data) => data.drafts.filter((d) => d.state === 'posted' && !data.results.some((r) => r.draftId === d.id));

const TAGS = {
  facts: 'Check the fact sheet first', draft: 'A post needs your yes', idea: 'A prototype is ready to check', pick: 'Pick the next idea', question: 'Has a question for you',
  answer: 'Your answer is ready', numbers: "Needs a post's numbers", match: 'Is this the same post?', confirm: 'Is this your page?', reconnect: 'Facebook needs reconnecting',
};

/** Everything waiting for the owner, most urgent first. */
export function forYou(data, now) {
  const cards = [], today = dayOf(now), add = (type, agent, line, more = {}) => cards.push({ type, agent, line, ...more });
  if (!data.settings.factsApproved) add('facts', 'manager', 'Read and correct the fact sheet. Night work starts after that.');
  for (const j of data.jobs) if (j.state === 'stuck') add('stuck', j.agent, `${NAMES[j.agent]} is stuck: ${j.title}`, { id: j.id, title: j.title, error: j.error });
  for (const d of data.drafts) if (d.state === 'waiting' && !changing(data, d.id)) add('draft', 'marketing', `Marketing wrote a post: ${d.title}`, { id: d.id, draft: d });
  for (const i of data.ideas) if (i.state === 'review' && !changing(data, i.id)) add('idea', 'prototypes', `Prototypes finished: ${i.title}`, { id: i.id, idea: i });
  const ideas = data.ideas.filter((i) => i.state === 'suggested');
  if (ideas.length) add('pick', 'prototypes', 'Prototypes has new ideas for you to pick from', { ideas });
  for (const q of data.questions) if (q.answer === null) {
    const about = [...data.drafts, ...data.ideas].find((x) => x.id === q.ref);
    if (!['posted', 'thrown'].includes(about?.state)) add('question', q.agent, `${NAMES[q.agent]} asks: ${q.text}`, { id: q.id, text: q.text, about: about?.title ?? null });
  }
  const fb = data.facebook;
  if (fb.state === 'confirm') add('confirm', 'manager', fb.pages.length > 1 ? 'Which Facebook page is yours?' : `Is ${fb.pages[0]?.name} your page?`, { pages: fb.pages });
  if (fb.state === 'expired') add('reconnect', 'manager', 'Facebook needs to be connected again', { why: fb.why });
  for (const u of fb.unsure) add('match', 'marketing', 'Is this Facebook post one of your drafts?', { id: u.postId, ...u, title: data.drafts.find((d) => d.id === u.draftId)?.title });
  // Facebook fills these in by itself, but only for posts it has found.
  for (const d of unchecked(data)) if (!(fb.state === 'on' && d.postId) && daysBetween(d.postedOn, today) >= CHECK_AFTER) add('numbers', 'marketing', `Type in the numbers for: ${d.title}`, { id: d.id, title: d.title, postedOn: d.postedOn });
  for (const a of data.answers) if (!a.read) add('answer', a.agent, `${NAMES[a.agent]}: ${a.title}`, { id: a.id, title: a.title, text: a.text });
  return cards;
}

function agentState(id, data, running, now, cards) {
  if (running?.agent === id) return { state: 'working', text: `Working on ${running.subject ?? running.title}`, activity: running.activity };
  if (data.jobs.some((j) => j.agent === id && j.state === 'stuck')) return { state: 'stuck', text: 'Stuck' };
  const mine = cards.filter((c) => c.agent === id);
  if (mine.length) return { state: 'needs', text: mine.length > 1 ? `${mine.length} things need you` : TAGS[mine[0].type] };
  if (id === 'manager' && data.reports.at(-1)?.opened === false) return { state: 'report', text: 'Morning report is ready' };
  const waiting = data.jobs.filter((j) => j.agent === id && j.state === 'waiting');
  if (waiting.length) {
    const g = gate(data.usage, data.settings.limits, now);
    if (!g.open) return { state: 'saving', text: `Waiting until ${dayOf(new Date(g.until)) === dayOf(now) ? '' : new Date(g.until).toLocaleDateString('en-US', { weekday: 'long' }) + ' '}${clock(g.until)}` };
    const later = waiting.every((j) => j.notBefore && new Date(j.notBefore) > now);
    return { state: 'line', text: later ? `Trying again at ${clock(waiting[0].notBefore)}` : 'Next in line' };
  }
  const slot = nextSlot(id, now), { settings } = data;
  const works = settings.factsApproved && settings.routines[id] && tonight(settings.nightly, dayOf(slot))[id];
  return { state: 'off', text: works ? `Off duty until ${clock(slot)}` : 'Off duty' };
}

const place = (state, now) => (state !== 'off' && state !== 'saving' ? 'desk' : now.getHours() >= 22 || now.getHours() < 6 ? 'bed' : 'court');
const label = (j) => (j.agent === 'manager' && j.kind === 'routine' ? 'Morning report' : !j.subject ? j.title : j.agent === 'marketing' ? `${j.subject} post` : j.subject);

function plan(data, now) {
  const next = nextTopic(data), today = dayOf(now);
  const draftsTonight = data.settings.factsApproved && data.settings.routines.marketing && tonight(data.settings.nightly, dayOf(nextSlot('marketing', now))).marketing
    && data.drafts.filter((d) => d.state === 'waiting' || d.state === 'ready').length < 3;
  return todayPlan(data, now).map(({ day, topic, draft }) => ({
    id: topic.id, title: topic.title, day, from: topic.from, week: Math.floor(daysBetween(today, day) / 7), draftId: draft?.id ?? null,
    status: !draft ? (topic === next && draftsTonight ? 'tonight' : 'idea') : changing(data, draft.id) ? 'changing' : draft.state,
  }));
}

/** What to call a Facebook post that never was a draft: its first line. */
export const titleOf = (p) => p.text.split('\n').find((l) => l.trim())?.trim().slice(0, 70) || (p.kind === 'reel' ? 'Reel with no text' : 'Post with no text');

/** Posts whose numbers are still to come, soonest first. */
function coming(data) {
  const { state, posts } = data.facebook, due = (p) => dayOf(new Date(+new Date(p.at) + CHECK_AFTER * 864e5));
  return [
    ...unchecked(data).map((d) => { const p = posts.find((x) => x.id === d.postId); return { title: d.title, checkOn: p ? due(p) : addDays(d.postedOn, CHECK_AFTER) }; }),
    ...(state === 'on' ? posts.filter((p) => !p.checked && !p.draftId).map((p) => ({ title: titleOf(p), checkOn: due(p) })) : []),
  ].sort((a, b) => a.checkOn.localeCompare(b.checkOn));
}

export function buildView(store, running, now) {
  const { data } = store, cards = forYou(data, now), needs = cards.filter((c) => c.type !== 'stuck');
  const agents = {};
  for (const id of Object.keys(NAMES)) { const s = agentState(id, data, running, now, needs); agents[id] = { id, name: NAMES[id], activity: null, ...s, place: place(s.state, now) }; }
  const shown = (w) => { if (!w) return null; const cleared = new Date(w.resetsAt) <= now; return { pct: cleared ? null : w.pct, resetsAt: w.resetsAt, cleared }; };
  const ended = data.jobs.filter((j) => j.endedAt && j.state !== 'skipped' && j.state !== 'running').sort((a, b) => new Date(b.endedAt) - new Date(a.endedAt));

  return {
    now: now.toISOString(), today: dayOf(now), agents, forYou: cards, count: cards.length,
    ready: data.drafts.filter((d) => d.state === 'ready'),
    usage: { five: shown(data.usage.five), week: shown(data.usage.week), readAt: data.usage.readAt },
    lastJobs: [...data.jobs.filter((j) => j.state === 'waiting' && j.error).map((j) => ({ ...j, state: 'retrying', endedAt: j.endedAt ?? j.createdAt })), ...ended.filter((j) => j.state !== 'waiting')]
      .slice(0, 5).map((j) => ({ id: j.id, agent: j.agent, label: label(j), state: j.state, at: j.endedAt, error: j.error })),
    line: data.jobs.filter((j) => j.state === 'waiting').map((j) => ({ id: j.id, agent: j.agent, title: j.title, kind: j.kind })),
    plan: plan(data, now),
    drafts: data.drafts.slice(-40).map((d) => ({ ...d, changing: changing(data, d.id) })),
    ideas: data.ideas.map((i) => ({ ...i, changing: changing(data, i.id) })),
    reports: data.reports.slice(-7),
    results: data.results.filter((r) => !r.noNumbers).toSorted((a, b) => b.postedOn.localeCompare(a.postedOn)).slice(0, 30).map((r) => ({ ...r, days: daysBetween(r.postedOn, r.checkedOn) })),
    coming: coming(data),
    reels: data.reels, settings: data.settings, facebook: { state: data.facebook.state, page: data.facebook.page, checkedAt: data.facebook.checkedAt, why: data.facebook.why },
    facts: store.facts(),
  };
}
