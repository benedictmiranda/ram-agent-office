// Manager: writes the morning report, and passes typed jobs to the right agent.
import { nextTopic } from './marketing.js';
import { addJob } from './office.js';
import { nextIdea, nextStep } from './prototypes.js';
import { MAX_OPEN_DRAFTS, tonight } from './routines.js';
import { newId } from './store.js';
import { dayOf, nextSlot } from './time.js';
import { NAMES, forYou } from './view.js';

const object = (properties) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
const SUMMARY = object({ summary: { type: 'string' } });
const ROUTE = object({ to: { type: 'string', enum: ['marketing', 'prototypes', 'nobody'] }, reply: { type: 'string' } });
const DAY = 24 * 60 * 60e3;

function plannedTonight(data, now) {
  const { settings } = data, lines = [], jobs = (agent) => (settings.factsApproved && settings.routines[agent] ? tonight(settings.nightly, dayOf(nextSlot(agent, now)))[agent] : 0);
  if (jobs('marketing')) {
    const open = data.drafts.filter((d) => d.state === 'waiting' || d.state === 'ready').length;
    lines.push(open >= MAX_OPEN_DRAFTS ? `Marketing: nothing new, ${open} posts are already waiting` : `Marketing: draft "${nextTopic(data)?.title ?? 'a new topic'}"`);
  }
  if (jobs('prototypes')) {
    const idea = nextIdea(data), step = idea && nextStep(idea);
    lines.push(idea ? `Prototypes: ${idea.title}, ${step ? `next step: ${step.title}` : 'first step'}` : data.ideas.some((i) => i.state === 'suggested') ? 'Prototypes: waiting for you to pick an idea' : 'Prototypes: suggest new ideas');
  }
  return lines;
}

/** The four lists, straight from the records, so they can't be wrong. */
export function buildReport(data, now) {
  const since = Math.max(+now - 7 * DAY, data.reports.length ? +new Date(data.reports.at(-1).at) : +now - DAY);
  const recent = (t) => t && +new Date(t) > since && new Date(t) <= now;
  const jobs = data.jobs.filter((j) => recent(j.endedAt));
  return {
    id: newId('report'), day: dayOf(now), at: now.toISOString(), opened: false, summary: null,
    needs: forYou(data, now).filter((c) => c.type !== 'stuck').map((c) => c.line),
    done: [
      ...jobs.filter((j) => j.state === 'done' && j.result && j.agent !== 'manager').map((j) => ({ text: `${NAMES[j.agent]}: ${j.result}`, at: j.endedAt })),
      ...data.routines.skipped.filter((s) => recent(s.at)).map((s) => ({ text: `${NAMES[s.agent]} skipped a job: ${s.why}`, at: s.at })),
    ].sort((a, b) => new Date(a.at) - new Date(b.at)),
    stuck: data.jobs.filter((j) => j.state === 'stuck').map((j) => `${NAMES[j.agent]}: ${j.title}. ${j.error ?? ''}`.trim()),
    tonight: plannedTonight(data, now),
    tokens: jobs.reduce((sum, j) => sum + (j.tokens ?? 0), 0),
  };
}

async function report(ctx) {
  ctx.subject('the morning report');
  const r = buildReport(ctx.store.data, ctx.now());
  const list = (items) => items.map((i) => `- ${i.text ?? i}`).join('\n') || '- nothing';
  try {
    const out = await ctx.claude({
      schema: SUMMARY, system: "You are the Manager. You write the top of the owner's morning report: two or three short, plain English sentences. Say what matters most first. Use only the lists you're given. Don't greet, don't praise, and don't repeat every item.",
      prompt: `Needs the owner:\n${list(r.needs)}\n\nDone since the last report:\n${list(r.done)}\n\nStuck:\n${list(r.stuck)}\n\nTonight:\n${list(r.tonight)}`,
    });
    r.summary = out.summary?.trim().slice(0, 700) || null;
  } catch { /* the lists are the report; it's complete without the summary */ }
  ctx.store.update((d) => { d.reports.push(r); d.reports = d.reports.slice(-60); });
  return { done: 'Wrote the morning report' };
}

async function typed(ctx, job) {
  ctx.subject('your job');
  const out = await ctx.claude({
    schema: ROUTE,
    system: 'You are the Manager. You pass a job the owner typed to the right agent.\n- "marketing": Facebook posts, opening lines, video ideas, post topics, what worked.\n- "prototypes": small web pages, tools, forms, calculators, or a written plan and parts list for a device.\n- "nobody": anything else. Then "reply" says so in one or two short sentences, starting with "Nobody here can do that yet", and suggests what could be done instead, if anything.\nFor the first two, "reply" is empty.',
    prompt: `The owner typed:\n<owner>\n${job.text}\n</owner>`,
  });
  const now = ctx.now();
  return ctx.store.update((d) => {
    if (NAMES[out.to] && out.to !== 'manager') {
      addJob(d, { agent: out.to, kind: 'task', title: job.title, text: job.text }, now);
      return { done: `Gave it to ${NAMES[out.to]}: ${job.title}` };
    }
    d.answers.push({ id: newId('answer'), agent: 'manager', jobId: job.id, title: job.title, text: out.reply?.trim() || 'Nobody here can do that yet.', read: false, at: now.toISOString() });
    return { done: `Answered: ${job.title}` };
  });
}

export const manager = { run: (ctx, job) => (job.kind === 'routine' ? report(ctx) : typed(ctx, job)) };
