// The pages beside the 3D office. Each returns pieces of HTML: [key, html].
import { bars, stillWatching } from './chart.js';
import { ask, esc, face, longDay, n, shortDay, when } from './ui.js';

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
  question: (c) => `${from(c.agent, `${c.agent === 'marketing' ? 'Marketing' : 'Prototypes'}: one question`)}${c.about ? `<p class="muted">About: ${esc(c.about)}</p>` : ''}<p>${esc(c.text)}</p>${ask({ act: 'question.answer', id: c.id, field: 'text', label: 'Your answer', said: 'Sent. It gets used in the next job.' })}<div class="acts">${button('question.skip', c.id, 'Skip this question')}</div>`,
  answer: (c) => `${from(c.agent, esc(c.title))}<p class="note pre">${esc(c.text)}</p><div class="acts">${button('answer.read', c.id, 'Got it')}</div>`,
  numbers: (c) => `${from('marketing', `Marketing needs the numbers for: ${esc(c.title)}`)}<p>You posted it on ${longDay(c.postedOn)}. Open the post on Facebook, look at its insights, and type what you see. Leave the rest blank.</p>${numbersForm(c.id)}`,
  confirm: (c) => pageCard(c.pages),
  reconnect: (c) => `${from('manager', 'Manager: Facebook needs to be connected again')}<p>${esc(c.why ?? 'The key stopped working.')} Post numbers wait until then. Everything else keeps working.</p><div class="acts"><button class="b go" data-go="connect">Show me how</button></div>`,
  match: (c) => `${from('marketing', 'Marketing: is this the same post?')}<p>This is on your Facebook page since ${longDay(c.postedOn)}:</p><p class="note pre">${esc(c.text)}</p><p>It looks like the draft <b>${esc(c.title)}</b>.</p>
    <div class="acts"><button class="b go" data-do="match.answer" data-id="${esc(c.id)}" data-same="true">Yes, same post</button><button class="b" data-do="match.answer" data-id="${esc(c.id)}" data-same="false">No, it's different</button></div>`,
};

// ---------- Facebook ----------
const NUMBERS = [['plays', 'Views'], ['watch', 'Average watch, in seconds'], ['follows', 'New followers'], ['shares', 'Shares'], ['comments', 'Comments']];
const numbersForm = (id) => `<form class="nums" data-do="result.type" data-id="${esc(id)}" data-said="Saved. Marketing uses these for the next posts.">${NUMBERS.map(([key, name]) => `<label>${name}<input name="${key}" data-key="result.type:${esc(id)}:${key}" inputmode="decimal" autocomplete="off"></label>`).join('')}<div class="acts"><button class="b go">Save the numbers</button>${button('result.skip', id, "I don't have them", false, 'type="button"')}</div></form>`;
const pageCard = (pages) => `${from('manager', pages.length > 1 ? 'Manager: which page is yours?' : 'Manager: is this your page?')}${pages.length > 1 ? `<p>The key works. It can see these pages:</p><ul>${pages.map((p) => `<li><b>${esc(p.name)}</b>${button('facebook.confirm', p.id, 'This one')}</li>`).join('')}</ul><div class="acts">${button('facebook.disconnect', '', 'None of these')}</div>`
  : `<p>The key works. It can see <b>${esc(pages[0].name)}</b>.</p><div class="acts">${button('facebook.confirm', pages[0].id, "Yes, that's mine", true)}${button('facebook.disconnect', '', 'No')}</div>`}`;

const away = (url, words) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${words}</a>`;
const PERMISSIONS = ['pages_show_list', 'pages_read_engagement', 'read_insights', 'pages_manage_engagement'];
const GUIDE = `<ol class="guide">
  <li><h3>Make an app on Facebook, only the first time</h3><p>Open ${away('https://developers.facebook.com/apps/creation/', 'Create an app')} and sign in with the Facebook account that manages your page. Call it anything, such as "RAM numbers". For the use case, choose <b>Manage everything on your Page</b>. It's only for you, so don't publish it and don't send it for review.</p></li>
  <li><h3>Get a key</h3><p>Open the ${away('https://developers.facebook.com/tools/explorer/', 'Graph API Explorer')}. Under <b>Meta App</b>, choose the app you just made. Under <b>Permissions</b>, add these four:</p><p class="codes">${PERMISSIONS.map((p) => `<code>${p}</code>`).join('')}</p><p>If one isn't in the list, open your app, press <b>Customize</b> on its use case, and add it there first. Then press <b>Generate Access Token</b>, and when Facebook asks which pages, tick only yours.</p></li>
  <li><h3>Make the key last</h3><p>That key stops after a few hours. Copy it, paste it into the ${away('https://developers.facebook.com/tools/debug/accesstoken/', 'Access Token Debugger')}, press <b>Debug</b>, then <b>Extend Access Token</b> at the bottom. Copy the new key it shows.</p></li>
  <li><h3>Paste it here</h3><p>The office checks it and shows the name of your page, so you can confirm it's the right one.</p></li></ol>`;

export function connect(v) {
  const fb = v.facebook, pages = v.forYou.find((c) => c.type === 'confirm')?.pages, on = fb.state === 'on';
  return {
    head: `<h1>${on ? 'Facebook' : 'Connect Facebook'}</h1><p class="sub">The office reads the numbers of each post three days after you post it, so Marketing learns what works. It can only read. It can't post, reply, change or delete anything.</p>`,
    cards: on ? [['on', `<div class="ok">Connected to ${esc(fb.page.name)}.${fb.checkedAt ? ` Last look: ${when(fb.checkedAt, v.today)}.` : ' Looking at your page now.'}</div><div class="acts">${button('facebook.disconnect', '', 'Disconnect')}</div><p class="muted" style="margin-top:8px">Disconnecting deletes the key. The numbers already here stay.</p>`]]
      : pages ? [['confirm', pageCard(pages)]]
        : [['why', fb.state === 'expired' ? `<p class="bad-box">${esc(fb.why ?? 'The key stopped working.')} Make a new one. You can skip the first step.</p>` : ''], ['guide', GUIDE],
          ['key', ask({ act: 'facebook.connect', field: 'key', label: 'Paste the key here', button: 'Check the key', extra: 'type="password" spellcheck="false"' })],
          ['safe', '<p class="cap" style="margin-top:10px">The key is locked to your Windows account and stays on this laptop. The agents never see it. One of the four permissions could also manage comments, because Facebook asks for it before it shows reel numbers. The office has no way to use that part.</p>']],
  };
}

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
const DETAILS = [['plays', 'Views', n], ['watch', 'Average watch', (v) => `${v} s`], ['shares', 'Shares', n], ['comments', 'Comments', n], ['follows', 'New followers', n]];
const days = (d) => `${d} day${d === 1 ? '' : 's'}`;

function resultCard(r) {
  const { numbers: x } = r;
  return `<div class="card${x.curve ? '' : ' slim'}"><div><h3>${esc(r.title)}</h3><p class="muted">Posted ${shortDay(r.postedOn)}. ${r.source === 'typed' ? 'You typed these in after' : 'Checked after'} ${days(r.days)}.</p>
    <table>${DETAILS.map(([key, name, show]) => `<tr><td>${name}</td><td>${x[key] === null ? '<span class="muted">not available</span>' : show(x[key])}</td></tr>`).join('')}</table></div>
    ${x.curve ? `<div><p class="cap">Who is still watching, from start to end</p>${stillWatching(x.curve, x.length, r.title)}</div>` : ''}
    ${r.note ? `<p class="take"><b>Marketing's note:</b> ${esc(r.note)}</p>` : x.plays === null ? '' : '<p class="take"><span class="muted">Marketing writes its note with the next draft.</span></p>'}</div>`;
}
const source = (fb, today) => (fb.state === 'on' ? `Numbers come from ${esc(fb.page.name)} on Facebook${fb.checkedAt ? `, last look ${when(fb.checkedAt, today)}` : ''}. <button class="b s" data-go="connect">Change</button>`
  : fb.state === 'expired' ? 'Facebook needs to be connected again. <button class="b s" data-go="connect">Show me how</button>'
    : fb.state === 'confirm' ? 'Facebook is almost connected. <button class="b s" data-go="connect">Confirm your page</button>'
      : 'For now you type the numbers in yourself. <button class="b s" data-go="connect">Connect Facebook to collect them automatically</button>');

export function results(v) {
  const { reels } = v, notes = reels.source === 'notes';
  return {
    head: '<h1>Results</h1><p class="sub">Which posts work, so Marketing writes more like them.</p>',
    cards: [
      ['source', `<p class="source">${source(v.facebook, v.today)}</p>`],
      ['reels', `<h2>${notes ? 'Reels with real people get about ten times the views' : 'Your latest reels'}</h2><p class="cap">${notes ? `Views on your Facebook Reels tab, from your own notes of ${longDay(reels.asOf)}.` : `Views so far, read from Facebook on ${longDay(reels.asOf)}.`}</p>${bars(reels.items, reels.range)}`],
      ['checked', `<h2>Checked after 3 days</h2>${v.results.length ? '' : '<p class="cap">No post has been checked yet. After you post one and press "I posted it", its numbers show here three days later.</p>'}`],
      ...v.results.map((r) => [`result:${r.id}`, resultCard(r)]),
      ['coming', v.coming.length ? `<h2>Coming up</h2><ul class="days">${v.coming.map((c) => `<li><time>${shortDay(c.checkOn)}</time><span>${esc(c.title)}</span><span class="st">${c.checkOn < v.today ? 'Waiting for its numbers' : '3-day check'}</span></li>`).join('')}</ul>` : ''],
    ],
  };
}

export const PAGES = { foryou: forYou, results, plan, facts, connect };
