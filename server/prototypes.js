// Prototypes: moves one idea forward, one small step at a time. Everything it makes is a web page that just opens.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { JobError } from './claude.js';
import { newId } from './store.js';

const SYSTEM = `You are Prototypes. You build small web pages that show what RAM e-Solutions could offer.

How you work
- Your folder has a "site" folder. The page is site/index.html. Plain HTML, CSS and JavaScript only, in as few files as makes sense.
- It must open with no installing and no internet: no outside scripts, styles, fonts, pictures or requests. Draw what you need with HTML, CSS or SVG.
- Do only the step you're asked for, and leave the page working when you finish. Read the files that are there before you change them.
- If the idea needs hardware, the page is a clear written plan instead: what it does, the parts list, and wiring notes. Don't give prices.

How the pages look and read
- For customers on a phone first, at 390 pixels wide, and fine on a laptop too. Big buttons, one thing at a time.
- Taglish for customers, short and friendly. Navy #2d4688 for the main colour, white and light backgrounds, clear dark text.
- Any example data says "Sample" where people can see it. Never claim it is a live RAM service, and never invent prices, customers or contact details. A "Message RAM" button may link to https://www.facebook.com/ramesolutionsph.

You can't open the page yourself. The office opens it after you, and checks that it loads, isn't blank and has no errors. So don't plan steps like "test it on a phone". Put things only the owner can try in "tryNote".`;

const nullable = (schema) => ({ anyOf: [schema, { type: 'null' }] }), text = { type: 'string' };
const object = (properties) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
const BUILD = object({ purpose: text, steps: { type: 'array', items: text }, did: text, tryNote: nullable(text), question: nullable(text) });
const ROUTE = object({ what: { type: 'string', enum: ['current', 'finished', 'new', 'answer'] }, ideaId: nullable(text), title: nullable(text), purpose: nullable(text), answer: nullable(text) });
const SUGGEST = object({ ideas: { type: 'array', items: object({ title: text, purpose: text }) } });

export const prototypeDir = (store, idea) => path.join(store.dir, 'prototypes', idea.id, `v${idea.version}`);
const named = (idea) => `${idea.title}. ${idea.purpose}`;
const facts = (store) => `<fact_sheet>\n${store.facts().trim() || '(The owner has not filled this in yet.)'}\n</fact_sheet>`;

/** The idea the next nightly step belongs to: the open one, then a paused one, then the list. */
export const nextIdea = (data) => ['current', 'paused', 'list'].map((s) => data.ideas.find((i) => i.state === s)).find(Boolean) ?? null;
export const nextStep = (idea) => idea.steps.find((s) => !s.done) ?? null;

function print(dir) { // tells whether anything in the folder changed
  if (!existsSync(dir)) return '';
  return readdirSync(dir, { recursive: true }).map(String).sort().filter((f) => statSync(path.join(dir, f)).isFile())
    .map((f) => f + createHash('sha1').update(readFileSync(path.join(dir, f))).digest('hex')).join('|');
}

/** Lets Claude work on a copy, checks the page, allows one repair, then keeps it as the next version. */
async function build(ctx, idea, prompt) {
  const { store } = ctx, site = path.join(ctx.dir, 'site');
  if (idea.version) cpSync(prototypeDir(store, idea), site, { recursive: true }); else mkdirSync(site, { recursive: true });
  const before = print(site), options = { system: SYSTEM, schema: BUILD, files: true };

  const out = await ctx.claude({ ...options, prompt: `${facts(store)}\n\nThe idea: ${named(idea)}\n\n${prompt}` });
  const after = print(site);
  if (!after || after === before || !out.did?.trim()) throw new JobError('bad-answer');

  ctx.activity('Checking the page');
  let check = await ctx.checkPage(site);
  if (!check.ok) {
    ctx.activity('Repairing the page');
    await ctx.claude({ ...options, prompt: `You just worked on the page in site/ for this idea: ${named(idea)}\n\nThe office opened it and found a problem:\n${check.problem}\n\nFind the cause and fix it. Don't add anything new. Return the same answer format, with what you fixed in "did".` });
    ctx.activity('Checking the page again');
    check = await ctx.checkPage(site);
    if (!check.ok) throw new JobError('page', check.problem);
  }

  const next = { ...idea, version: idea.version + 1 }, home = prototypeDir(store, next);
  rmSync(home, { recursive: true, force: true }); // left over from a shutdown in the middle of this
  cpSync(site, home + '.new', { recursive: true });
  renameSync(home + '.new', home);
  return out;
}

function question(d, idea, out, now) {
  if (out.question?.trim()) d.questions.push({ id: newId('question'), agent: 'prototypes', ref: idea.id, text: out.question.trim(), answer: null, at: now });
}
const tellOwner = (d, job, title, message, now) => d.answers.push({ id: newId('answer'), agent: 'prototypes', jobId: job.id, title, text: message, read: false, at: now });

async function step(ctx, job, idea) {
  const { store } = ctx, first = !idea.steps.length, now = ctx.now().toISOString();
  ctx.subject(idea.title);
  const todo = nextStep(idea), last = !first && idea.steps.filter((s) => !s.done).length === 1;
  const out = await build(ctx, idea, [
    first ? 'This is the first job on this idea. Split it into 3 to 6 small steps, each short enough for one job and each ending with a page that opens. Put them in "steps" as short plain English titles. Then do the first step now.'
      : `Steps so far:\n${idea.steps.map((s) => `- ${s.done ? 'done' : s === todo ? 'NOW' : 'later'}: ${s.title}`).join('\n')}\n\nDo the step marked NOW. Leave "steps" empty.`,
    job.kind === 'task' ? `The owner typed this, so follow it:\n<owner>\n${job.text}\n</owner>` : '',
    last ? 'This is the last step, so leave the page finished, and say in "tryNote" what the owner should try.' : 'Leave "tryNote" null.',
    'Say what you did in "did", in one short plain English sentence for the owner. If one missing fact matters, put one short question in "question", and use a value marked "Sample" for now.',
  ].filter(Boolean).join('\n\n'));
  const titles = (out.steps ?? []).map((t) => t.trim()).filter(Boolean);
  if (first && (titles.length < 3 || titles.length > 6)) throw new JobError('bad-answer');

  return store.update((d) => {
    const i = d.ideas.find((x) => x.id === idea.id);
    i.version++;
    if (first) { i.steps = titles.map((title) => ({ title, done: false, note: null })); if (!i.purpose && out.purpose?.trim()) i.purpose = out.purpose.trim(); }
    Object.assign(nextStep(i) ?? {}, { done: true, note: out.did.trim() });
    if (out.tryNote?.trim()) i.tryNote = out.tryNote.trim();
    for (const other of d.ideas) if (other.state === 'current' && other !== i) other.state = 'paused';
    if (i.state !== 'thrown') i.state = nextStep(i) ? 'current' : 'review'; // the owner may have thrown it away meanwhile
    question(d, i, out, now);
    if (job.kind !== 'routine' && i.state === 'current') tellOwner(d, job, `${i.title}: one step done`, out.did.trim(), now);
    return { done: `${i.title}: ${out.did.trim()}` };
  });
}

async function change(ctx, job, idea) {
  const { store } = ctx, now = ctx.now().toISOString();
  ctx.subject(idea.title);
  const out = await build(ctx, idea, `${job.kind === 'answer' ? 'You asked a question, and the owner answered. Put the real value in' : 'The owner wants a change'}:\n<owner>\n${job.text}\n</owner>\n\nChange only that. Leave "steps" empty. Say what you changed in "did", in one short plain English sentence.`);
  return store.update((d) => {
    const i = d.ideas.find((x) => x.id === idea.id);
    i.version++;
    if (['kept', 'review', 'thrown'].includes(i.state)) i.state = 'review'; else tellOwner(d, job, `${i.title}: changed`, out.did.trim(), now);
    if (out.tryNote?.trim()) i.tryNote = out.tryNote.trim();
    question(d, i, out, now);
    return { done: `${i.title}: ${out.did.trim()}` };
  });
}

async function suggest(ctx, job) {
  const { store } = ctx;
  ctx.subject('new ideas');
  const out = await ctx.claude({ system: SYSTEM, schema: SUGGEST, prompt: `${facts(store)}\n\nThe idea list is empty. Suggest exactly 3 new ideas for small pages that would help customers of RAM e-Solutions or save the owner time. Short plain English titles, and one sentence each on what it's for.\n\nAlready done or turned down:\n${store.data.ideas.map((i) => `- ${i.title}`).join('\n') || '(none)'}` });
  const ideas = (out.ideas ?? []).filter((i) => i.title?.trim()).slice(0, 3);
  if (!ideas.length) throw new JobError('bad-answer');
  store.update((d) => { for (const i of ideas) d.ideas.push({ id: newId('idea'), title: i.title.trim(), purpose: i.purpose?.trim() ?? '', steps: [], state: 'suggested', tryNote: null, version: 0, from: 'prototypes', createdAt: ctx.now().toISOString(), decidedAt: null }); });
  return { done: `Suggested ${ideas.length} new ideas` };
}

async function typed(ctx, job) {
  const { store } = ctx, { data } = store, current = data.ideas.find((i) => i.state === 'current') ?? null;
  const finished = data.ideas.filter((i) => i.version && ['review', 'kept'].includes(i.state));
  const route = await ctx.claude({
    schema: ROUTE, model: data.settings.models.manager,
    system: 'You sort a job the owner typed for Prototypes, who builds small web pages.\n- "current": it is about the idea being worked on now.\n- "finished": it changes one of the finished pages. Give its id in "ideaId".\n- "new": it asks for a new page. Give a short plain English "title" and one sentence "purpose".\n- "answer": it is only a question. Answer it in "answer", in one to three short sentences.\nUse null for what does not apply.',
    prompt: `Being worked on now: ${current ? named(current) : '(nothing)'}\n\nFinished pages:\n${finished.map((i) => `- id ${i.id}: ${named(i)}`).join('\n') || '(none)'}\n\nWaiting on the list:\n${data.ideas.filter((i) => ['list', 'paused'].includes(i.state)).map((i) => `- id ${i.id}: ${named(i)}`).join('\n') || '(none)'}\n\nThe owner typed:\n<owner>\n${job.text}\n</owner>`,
  });

  if (route.what === 'answer' && route.answer?.trim()) {
    store.update((d) => tellOwner(d, job, job.title, route.answer.trim(), ctx.now().toISOString()));
    return { done: `Answered: ${job.title}` };
  }
  if (route.what === 'finished') { const idea = finished.find((i) => i.id === route.ideaId); if (idea) return change(ctx, job, idea); }
  if (route.what === 'current' && current) return nextStep(current) ? step(ctx, job, current) : change(ctx, job, current);

  // a new idea, or one that was still on the list: it starts right away, and step() pauses the open one
  const listed = data.ideas.find((i) => i.id === route.ideaId && ['list', 'paused'].includes(i.state));
  if (listed) return step(ctx, job, listed);
  const idea = { id: newId('idea'), title: (route.title?.trim() || job.title).slice(0, 80), purpose: route.purpose?.trim() ?? '', steps: [], state: 'list', tryNote: null, version: 0, from: 'owner', createdAt: ctx.now().toISOString(), decidedAt: null };
  const made = data.ideas.find((i) => i.jobId === job.id); // the second try of the same job uses the same idea
  if (!made) store.update((d) => d.ideas.unshift({ ...idea, jobId: job.id }));
  return step(ctx, job, made ?? data.ideas.find((i) => i.id === idea.id));
}

export const prototypes = {
  async run(ctx, job) {
    const { data } = ctx.store;
    if (job.kind === 'task') return typed(ctx, job);
    if (job.ref) {
      const idea = data.ideas.find((i) => i.id === job.ref && i.version);
      if (idea) return change(ctx, job, idea);
    }
    const idea = nextIdea(data);
    return idea ? step(ctx, job, idea) : suggest(ctx, job);
  },
};
