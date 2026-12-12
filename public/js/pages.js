// The pages beside the 3D office. Each returns pieces of HTML: [key, html].
import { ask, esc, face, longDay, n, shortDay } from './ui.js';

const from = (agent, title) => `<h3 class="from">${face(agent)}${title}</h3>`;
const button = (act, id, words, go = false, extra = '') => `<button class="b${go ? ' go' : ''}" data-do="${act}" data-id="${esc(id)}" ${extra}>${words}</button>`;
const UP = '<svg viewBox="0 0 16 16"><path d="M3 10l5-5 5 5"/></svg>', DOWN = '<svg viewBox="0 0 16 16"><path d="M3 6l5 5 5-5"/></svg>', CROSS = '<svg viewBox="0 0 16 16"><path d="M4 4l8 8M12 4l-8 8"/></svg>';

// ---------- cards, also used in the agents' panels ----------
const postBox = (d) => `<div class="post"><div class="by"><span class="pic"></span><span>RAM e-Solutions<small>Facebook post</small></span></div>
  <div class="txt pre">${esc(d.text)}</div>
  ${d.check.length ? `<p class="warn"><b>Check this yourself:</b> ${esc(d.check.join(', '))}. You never gave Marketing ${d.check.length > 1 ? 'these numbers' : 'this number'}.</p>` : ''}
  <div class="shot"><p><b>What to film:</b> ${esc(d.film)}</p><p><b>Why:</b> ${esc(d.why)}</p></div></div>`;

const changeForm = (act, id, ui, who) => (ui.asking.has(`change:${id}`) ? ask({ act, id, field: 'note', label: 'What should change?', rows: 2, said: `${who} will change it next.` }) : '');

export const draftCard = (d, v, ui) => `${from('marketing', 'Marketing: is this post okay?')}${postBox(d)}
  <div class="acts">${button('draft.yes', d.id, 'Yes, use it', true)}<button class="b" data-ask="change:${esc(d.id)}">Ask for a change</button>${button('draft.no', d.id, 'Throw away')}</div>${changeForm('draft.change', d.id, ui, 'Marketing')}`;

export const readyCard = (d, v, ui) => `${from('marketing', `Ready to post: ${esc(d.title)}`)}<div class="ok">Copy the text and put it on your Facebook page when you have the video. Then press "I posted it".</div>
  <div class="note pre" style="margin-top:10px">${esc(d.text)}</div>
  <div class="acts"><button class="b go" data-copy="${esc(d.id)}">Copy the text</button><button class="b" data-ask="posted:${esc(d.id)}">I posted it</button>${button('draft.undo', d.id, 'Undo')}</div>
  ${ui.asking.has(`posted:${d.id}`) ? `<form class="ask" data-do="draft.posted" data-id="${esc(d.id)}" data-said="Good. Its numbers get checked after 3 days."><input type="date" name="day" aria-label="The day you posted it" data-key="draft.posted:${esc(d.id)}" value="${v.today}" max="${v.today}"><button class="b go">Save</button></form>` : ''}`;

export const frame = (i, v) => `<div class="frame"><div><iframe src="${v.previews}/${esc(i.id)}/?v=${i.version}" title="${esc(i.title)}" sandbox="allow-scripts allow-forms allow-same-origin" loading="lazy"></iframe></div></div>`;
export const ownTab = (i, v) => `<a class="b" href="${v.previews}/${esc(i.id)}/?v=${i.version}" target="_blank" rel="noopener noreferrer">Open in its own tab</a>`;

export const ideaCard = (i, v, ui) => `${from('prototypes', `Prototypes finished: ${esc(i.title)}`)}<p>${esc(i.purpose)}</p>${i.tryNote ? `<p class="note" style="margin:10px 0"><b>Try this yourself:</b> ${esc(i.tryNote)}</p>` : ''}${frame(i, v)}
  <div class="acts">${button('idea.keep', i.id, 'Keep it', true)}<button class="b" data-ask="change:${esc(i.id)}">Ask for a change</button>${button('idea.throw', i.id, 'Throw away')}${ownTab(i, v)}</div>${changeForm('idea.change', i.id, ui, 'Prototypes')}`;

const CARDS = {
  facts: () => `${from('manager', 'Manager: check the fact sheet first')}<p>Marketing and Prototypes only use what's written there. Correct what's wrong and fill in what's missing. Night work starts once you approve it.</p><div class="acts"><button class="b go" data-go="facts">Read the fact sheet</button></div>`,
  stuck: (c) => `${from(c.agent, `Stuck: ${esc(c.title)}`)}<p class="bad-box">${esc(c.error)}</p><div class="acts">${button('job.retry', c.id, 'Try again', true)}${button('job.drop', c.id, 'Forget this job')}</div>`,
  draft: (c, v, ui) => draftCard(c.draft, v, ui),
  idea: (c, v, ui) => ideaCard(c.idea, v, ui),
  pick: (c) => `${from('prototypes', 'Prototypes: which one next?')}<ul>${c.ideas.map((i) => `<li><span><b>${esc(i.title)}</b><br>${esc(i.purpose)}</span>${button('idea.pick', i.id, 'Pick')}</li>`).join('')}</ul><div class="acts">${button('idea.none', '', 'None of these')}</div>`,
  question: (c) => `${from(c.agent, `${c.agent === 'marketing' ? 'Marketing' : 'Prototypes'}: one question`)}${c.about ? `<p class="muted">About: ${esc(c.about)}</p>` : ''}<p>${esc(c.text)}</p>${ask({ act: 'question.answer', id: c.id, field: 'text', label: 'Your answer', said: 'Sent. It gets used in the next job.' })}`,
  answer: (c) => `${from(c.agent, esc(c.title))}<p class="note pre">${esc(c.text)}</p><div class="acts">${button('answer.read', c.id, 'Got it')}</div>`,
  numbers: (c) => `${from('marketing', `Marketing needs the numbers for: ${esc(c.title)}`)}<p>You posted it on ${longDay(c.postedOn)}.</p>`,
};

export function forYou(v, ui) {
  return {
    head: `<h1>For you</h1><p class="sub">${v.count ? 'Everything waiting for your answer, in one place.' : v.ready.length ? 'Nothing needs an answer right now. These posts are ready to go up.' : 'Nothing needs you right now. New drafts and questions will appear here.'}</p>`,
    cards: [...v.forYou.filter((c) => CARDS[c.type]).map((c) => [`${c.type}:${c.id ?? ''}`, CARDS[c.type](c, v, ui)]), ...v.ready.map((d) => [`ready:${d.id}`, readyCard(d, v, ui)])],
  };
}

// ---------- plan ----------
const STATUS = { waiting: ['Waiting for your yes', 'y'], ready: ['Ready to post', 'g'], changing: ['Being changed', ''], tonight: ['Draft tonight', ''], idea: ['Idea', ''] };
const WEEKS = ['In the next 7 days', 'The week after', 'Later'];
const mini = (act, id, name, stays = false) => `<span class="mini"><button data-do="${act}.move" data-id="${esc(id)}" data-by="-1" aria-label="Move up: ${esc(name)}">${UP}</button><button data-do="${act}.move" data-id="${esc(id)}" data-by="1" aria-label="Move down: ${esc(name)}">${DOWN}</button><button data-do="${act === 'idea' ? 'idea.throw' : 'topic.remove'}" data-id="${esc(id)}" aria-label="Remove: ${esc(name)}" ${stays ? 'disabled' : ''}>${CROSS}</button></span>`;

export function plan(v) {
  const weeks = WEEKS.map((name, w) => [name, v.plan.filter((p) => Math.min(p.week, 2) === w)]).filter(([, list]) => list.length);
  const ideas = v.ideas.filter((i) => ['current', 'paused', 'list'].includes(i.state)).sort((a, b) => ['current', 'paused', 'list'].indexOf(a.state) - ['current', 'paused', 'list'].indexOf(b.state));
  const step = (i) => i.steps.findIndex((s) => !s.done) + 1;
  return {
    head: `<h1>Plan</h1><p class="sub">What's coming. Marketing and Prototypes follow these lists from the top. A post you miss moves to the next Monday, Wednesday or Friday.</p>`,
    cards: [
      ['posts', weeks.map(([name, list]) => `<h2>${name}</h2><ul class="days">${list.map((p) => `<li><time>${shortDay(p.day)}</time><span>${esc(p.title)}</span><span class="st ${STATUS[p.status][1]}">${STATUS[p.status][0]}</span>${mini('topic', p.id, p.title, !!p.draftId)}</li>`).join('')}</ul>`).join('') || '<h2>Posts</h2><p class="muted">No topics yet. Add one, or Marketing will choose.</p>'],
      ['add-topic', ask({ act: 'topic.add', field: 'title', label: 'Add a post idea', button: 'Add' })],
      ['ideas', `<h2>Prototypes</h2>${ideas.length ? `<ul class="days">${ideas.map((i, k) => `<li><span class="when">${i.state === 'current' ? 'Now' : k === 0 ? 'Next' : i.state === 'paused' ? 'Paused' : 'After that'}</span><span>${esc(i.title)}${i.steps.length ? `, step ${step(i)} of ${i.steps.length}` : ''}</span><span class="st ${i.state === 'current' ? 'g' : ''}">${i.state === 'current' ? 'In progress' : 'Idea'}</span>${mini('idea', i.id, i.title)}</li>`).join('')}</ul>` : '<p class="muted">The list is empty. Add an idea, or Prototypes will suggest three.</p>'}`],
      ['add-idea', ask({ act: 'idea.add', field: 'title', label: 'Add a prototype idea', button: 'Add' })],
    ],
  };
}

// ---------- fact sheet ----------
export const facts = (v) => ({
  head: `<h1>Fact sheet</h1><p class="sub">Marketing and Prototypes use only what's written here, so correct it in your own words. Prices, your phone number and how far you travel are still missing. Leave anything blank that you don't want used.</p>`,
  cards: [['facts', `<textarea class="field facts" name="text" data-key="facts.save:text" aria-label="Fact sheet" spellcheck="false">${esc(v.facts)}</textarea><div class="acts">${v.settings.factsApproved ? '<button class="b go" data-act="savefacts">Save</button>' : '<button class="b go" data-act="approve">This is right, start the night work</button><button class="b" data-act="savefacts">Save for later</button>'}</div>`]],
});

// ---------- results ----------
export const results = (v) => ({
  head: '<h1>Results</h1><p class="sub">Which posts work, so Marketing writes more like them.</p>',
  cards: [['reels', `<h2>Reels so far</h2><p class="cap">Views on your Facebook Reels tab, ${longDay(v.reels.asOf)}.</p><ul class="days">${v.reels.items.map((r) => `<li><b>${n(r.plays)}</b><span>${esc(r.title)}</span></li>`).join('')}</ul>`]],
});

export const PAGES = { foryou: forYou, results, plan, facts };
