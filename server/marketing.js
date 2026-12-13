// Marketing: drafts Facebook posts for the owner to approve, and keeps the Plan filled.
import { JobError } from './claude.js';
import { newId } from './store.js';
import { dayOf, nextPostingDays } from './time.js';

export const LINES = ['capstone', 'iot', 'farming', 'network', 'cctv', 'alarms', 'web', 'automation'];
const ENOUGH_TOPICS = 3;

const SYSTEM = `You are Marketing. You draft Facebook posts. The owner reads every draft and posts the good ones personally.

How the posts sound
- Natural Taglish, the way a friendly engineer in Nueva Ecija talks to a neighbour: Filipino sentences with the English tech words people really use. Not translated English, and no deep Tagalog.
- 40 to 90 words. Short paragraphs with a blank line between them.
- The first line makes a farmer, student or shop owner stop: a moment they know, a problem, or a question. Don't start with "Alam mo ba".
- Teach one useful thing, or show one real thing. One idea per post.
- Any tip must be safe for anyone to try. With electricity, heat, fire or heights, say to switch it off first or ask someone who knows, and never tell people to touch something that may be hot or live.
- Constant selling makes fewer people see the page. At most one short closing line may invite a message. Word it differently each time, and often leave it out.
- No hashtags, no words in all capitals, at most one emoji.

"film" and "why" are notes to the owner, in plain English. Only the post itself is in Taglish.
"film" is what to record: one short idea that one person can do with a phone in a few minutes, with a real person, a real place and the real device. No animation, no stock video.
"why" is one honest sentence on why this post may work. Use the results you're given. Never promise views.
"line" is the part of the business it belongs to.`;

const nullable = (schema) => ({ anyOf: [schema, { type: 'null' }] });
const text = { type: 'string' }, line = { type: 'string', enum: LINES };
const object = (properties) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
const SCHEMA = object({
  kind: { type: 'string', enum: ['draft', 'answer'] },
  draft: nullable(object({ title: text, line, text, film: text, why: text })),
  answer: nullable(text),
  newTopics: { type: 'array', items: object({ title: text, line }) },
  notes: { type: 'array', items: object({ id: text, note: text }) },
  question: nullable(text),
});

// ---------- the Plan ----------
export const draftOf = (data, topic) => data.drafts.findLast((d) => d.topicId === topic.id && d.state !== 'thrown') ?? null;
const open = (data) => data.topics.filter((t) => !t.gone && draftOf(data, t)?.state !== 'posted');
const undrafted = (data) => open(data).filter((t) => !draftOf(data, t));
export const nextTopic = (data) => undrafted(data)[0] ?? null;

/** Topics in order, each on the next free Monday, Wednesday or Friday. */
export function planDays(data, today) {
  const topics = open(data), days = nextPostingDays(today, topics.length, data.drafts.some((d) => d.postedOn === today));
  return topics.map((topic, i) => ({ day: days[i], topic, draft: draftOf(data, topic) }));
}

// ---------- checks ----------
const numbersIn = (s) => [...s.matchAll(/([₱$]|php\s*)?(\d[\d,]*(?:\.\d+)?)(\s*%)?/gi)].map((m) => ({ shown: `${m[1]?.trim() ?? ''}${m[2].replace(/,$/, '')}${m[3]?.trim() ?? ''}`, value: Number(m[2].replaceAll(',', '')), marked: !!(m[1] || m[3]) }));

/** Numbers in a draft that aren't in anything the agent was given. Small plain counts are fine. */
export function unknownNumbers(post, sources) {
  const known = new Set(sources.filter(Boolean).flatMap(numbersIn).map((n) => n.value));
  return [...new Set(numbersIn(post).filter((n) => !known.has(n.value) && (n.marked || n.value >= 10)).map((n) => n.shown))];
}

// ---------- what Claude is told ----------
const n = (v) => v.toLocaleString('en');
function resultLine(r) {
  const { plays, watch, follows, shares, comments } = r.numbers;
  const parts = [[plays, 'views'], [watch, 'seconds average watch'], [follows, 'new followers'], [shares, 'shares'], [comments, 'comments']].filter(([v]) => v != null).map(([v, w]) => `${n(v)} ${w}`);
  return `- ${r.title}: ${parts.join(', ') || 'no numbers'}${r.note ? `. What we learned: ${r.note}` : ''}`;
}
const list = (items, none = '(none yet)') => (items.length ? items.join('\n') : none);

function background(store) {
  const { data } = store, decided = data.drafts.filter((d) => d.state !== 'waiting' || d.changes.length).slice(-20), { reels } = data;
  return `<fact_sheet>\n${store.facts().trim() || '(The owner has not filled this in yet. Use only what is in this message.)'}\n</fact_sheet>

Reels on the page so far (${reels.asOf}):
${reels.items.map((r) => `- ${r.title}: ${n(r.plays)} views`).join('\n')}${reels.range ? `\n- ${reels.range.title}: ${n(reels.range.low)} to ${n(reels.range.high)} views each` : ''}

Results of checked posts:
${list(data.results.filter((r) => !r.noNumbers).slice(-10).map(resultLine))}

The owner's last answers:
${list(decided.map((d) => `- ${d.title}: ${{ ready: 'yes', posted: 'yes, and posted', thrown: 'thrown away', waiting: 'asked for a change' }[d.state]}${d.changes.map((c) => `. Asked: "${c.note}"`).join('')}`))}

The last 10 posts, so you don't repeat one:
${list(data.drafts.slice(-10).map((d) => `- ${d.title}`))}`;
}

const show = (d) => `<current_draft>\nTitle: ${d.title}\n${d.text}\n\nWhat to film: ${d.film}\nWhy: ${d.why}\n</current_draft>`;

function theJob(job, topic, ref) {
  if (job.kind === 'routine') return topic ? `Your job tonight: draft the next post on the plan.\nTopic: ${topic.title}\nReturn kind "draft".` : 'Your job tonight: the plan has no topics left. Choose a good one yourself and draft it. Return kind "draft".';
  if (job.kind === 'task') return `The owner typed this job for you:\n<owner>\n${job.text}\n</owner>\nIf it asks for a post, return kind "draft". If it asks for anything else (ideas, opening lines, an opinion), return kind "answer" with the full answer as plain text.`;
  if (!ref) return `The owner answered your question:\n<owner>\n${job.text}\n</owner>\nReturn kind "answer" with one short line on how you'll use it.`;
  return `${show(ref)}\n\n${job.kind === 'change' ? 'The owner wants a change' : 'You asked a question, and the owner answered'}:\n<owner>\n${job.text}\n</owner>\nRewrite the draft with that in it. Keep what already works. Return kind "draft".`;
}

// ---------- the job ----------
const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
const short = (title) => { const name = title.split(':')[0]; return name.length <= 40 ? name : `${name.slice(0, 40).replace(/\s+\S*$/, '')}…`; };

export const marketing = {
  async run(ctx, job) {
    const { store } = ctx, { data } = store;
    // A post that is already up, or thrown away, is never rewritten.
    const ref = (job.ref && data.drafts.find((d) => d.id === job.ref && !['posted', 'thrown'].includes(d.state))) || null;
    const topic = job.kind === 'routine' ? nextTopic(data) : null;
    ctx.subject(short(ref?.title ?? topic?.title ?? job.title));

    const left = undrafted(data).length - (topic ? 1 : 0), needTopics = left < ENOUGH_TOPICS;
    const unnoted = data.results.filter((r) => !r.note && !r.noNumbers && r.numbers.plays !== null).slice(-5);
    const out = await ctx.claude({
      system: SYSTEM, schema: SCHEMA,
      prompt: [
        background(store), theJob(job, topic, ref),
        needTopics ? `Also add 3 new topics to "newTopics", from different parts of the business, each a short Taglish title. Already planned or done:\n${list([...data.topics.map((t) => `- ${t.title}`)])}` : 'Leave "newTopics" empty.',
        unnoted.length ? `Also write one short, plain English note on what we learned from each of these posts, in "notes", with its id:\n${unnoted.map((r) => `id ${r.id} ${resultLine(r)}`).join('\n')}` : 'Leave "notes" empty.',
        'If one missing fact would make the post much better, put one short question in "question". Otherwise null. Write the draft anyway, without the missing fact.',
      ].join('\n\n'),
    });

    const post = out.draft, wantsDraft = job.kind === 'routine' || ref;
    if (wantsDraft || out.kind === 'draft') { if (out.kind !== 'draft' || !post?.text?.trim() || !post.title?.trim()) throw new JobError('bad-answer'); } else if (!out.answer?.trim()) throw new JobError('bad-answer');

    const now = ctx.now().toISOString(), made = out.kind === 'draft';
    return store.update((d) => {
      let draft = null;
      if (made) {
        const words = { text: post.text.trim(), film: post.film?.trim() ?? '', why: post.why?.trim() ?? '' };
        const check = unknownNumbers(words.text, [store.facts(), topic?.title, job.text, ref?.title, ...(ref?.changes ?? []).map((c) => c.note), ...d.questions.map((q) => q.answer)]);
        if (ref) {
          draft = d.drafts.find((x) => x.id === ref.id);
          draft.earlier.push({ text: draft.text, film: draft.film, why: draft.why });
          Object.assign(draft, words, { check, state: 'waiting', decidedAt: null });
        } else {
          let t = topic;
          if (!t) {
            t = { id: newId('topic'), title: post.title.trim(), line: post.line, from: job.kind === 'task' ? 'owner' : 'marketing', gone: false };
            const first = d.topics.findIndex((x) => !x.gone && !draftOf(d, x));
            d.topics.splice(first < 0 ? d.topics.length : first, 0, t);
          }
          draft = { id: newId('draft'), topicId: t.id, title: t.title, line: post.line ?? t.line, ...words, check, state: 'waiting', changes: [], earlier: [], createdAt: now, decidedAt: null, postedOn: null, postId: null };
          d.drafts.push(draft);
        }
      } else d.answers.push({ id: newId('answer'), agent: 'marketing', jobId: job.id, title: job.title, text: out.answer.trim(), read: false, at: now });

      if (needTopics) for (const t of (out.newTopics ?? []).slice(0, 3)) {
        if (t.title?.trim() && ![...d.topics, ...d.drafts].some((x) => same(x.title, t.title))) d.topics.push({ id: newId('topic'), title: t.title.trim(), line: t.line, from: 'marketing', gone: false });
      }
      for (const { id, note } of out.notes ?? []) { const r = d.results.find((x) => x.id === id); if (r && !r.note && note?.trim()) r.note = note.trim(); }
      if (out.question?.trim()) d.questions.push({ id: newId('question'), agent: 'marketing', ref: draft?.id ?? null, text: out.question.trim(), answer: null, at: now });
      return { done: !made ? `Answered: ${job.title}` : ref ? `Changed the post: ${draft.title}` : `Drafted a post: ${draft.title}` };
    });
  },
};
export const todayPlan = (data, now) => planDays(data, dayOf(now));
