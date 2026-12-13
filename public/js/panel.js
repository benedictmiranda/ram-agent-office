// The panel that opens when you click an agent.
import { draftCard, frame, ideaCard, ownTab, readyCard } from './pages.js';
import { EMPTY, clock, esc, face, longDay, n, toggle, when } from './ui.js';

const CROSS = '<svg viewBox="0 0 18 18"><path d="M4 4l10 10M14 4L4 14"/></svg>', TICK = '<svg viewBox="0 0 12 12"><path d="M2.500 6.300l2.400 2.400 4.600-5"/></svg>';
const close = `<button class="x" data-act="close" aria-label="Close">${CROSS}</button>`;
const list = (items, none) => (items.length ? `<ul>${items.join('')}</ul>` : `<p class="muted">${none}</p>`);
const row = (title, small, control) => `<div class="row"><p>${title}<small>${small}</small></p>${control}</div>`;
const number = (key, value, shown, low, high, less, more) => `<span class="num"><button data-act="less" data-set="${key}" aria-label="${less}" ${value <= low ? 'disabled' : ''}>−</button><output>${shown}</output><button data-act="more" data-set="${key}" aria-label="${more}" ${value >= high ? 'disabled' : ''}>+</button></span>`;

function line(v, agent) {
  const jobs = v.line.filter((j) => j.agent === agent);
  return ['line', jobs.length ? `<h3>Waiting in line</h3><ul>${jobs.map((j) => `<li><span>${esc(j.title)}</span><button class="b s" data-do="job.drop" data-id="${esc(j.id)}">Remove</button></li>`).join('')}</ul>` : ''];
}
const now = (v, agent) => ['now', v.agents[agent].state === 'working' ? `<p class="note"><b>${esc(v.agents[agent].text)}</b><br>${esc(v.agents[agent].activity ?? 'Reading the job')}</p>` : ''];
const stuck = (v, agent) => ['stuck', v.forYou.filter((c) => c.type === 'stuck' && c.agent === agent).map((c) => `<h3>Stuck: ${esc(c.title)}</h3><p class="bad-box">${esc(c.error)}</p><div class="acts"><button class="b go" data-do="job.retry" data-id="${esc(c.id)}">Try again</button><button class="b" data-do="job.drop" data-id="${esc(c.id)}">Forget this job</button></div>`).join('')];
const questions = (v, agent) => { const q = v.forYou.filter((c) => c.agent === agent && ['question', 'answer', 'pick', 'numbers', 'match'].includes(c.type)); return ['asks', q.length ? `<h3>Also waiting for you</h3><ul>${q.map((c) => `<li><span>${esc(c.line)}</span></li>`).join('')}</ul><button class="b" data-go="foryou">Open For you</button>` : '']; };

const PANELS = {
  manager(v) {
    const r = v.reports.at(-1), { settings: s } = v;
    return [
      now(v, 'manager'), stuck(v, 'manager'),
      ['report', r ? `<h3>Report for ${longDay(r.day)}</h3>${r.summary ? `<p>${esc(r.summary)}</p>` : ''}` : '<p class="muted">The first morning report comes at 6:00 AM, after the first night of work.</p>'],
      ['needs', `<h3>Needs you</h3>${list(v.forYou.map((c) => `<li><span>${esc(c.line)}</span></li>`), 'Nothing right now.')}${v.count ? '<button class="b go" data-go="foryou">Open For you</button>' : ''}`],
      ['lists', r ? `<h3>Done</h3>${list(r.done.map((d) => `<li><span>${esc(d.text)}</span><small>${clock(d.at)}</small></li>`), 'Nothing was finished.')}${r.stuck.length ? `<h3>Stuck</h3>${list(r.stuck.map((t) => `<li><span>${esc(t)}</span></li>`))}` : ''}<h3>Tonight</h3>${list(r.tonight.map((t) => `<li><span>${esc(t)}</span></li>`), 'No night work is planned.')}<p class="muted" style="margin-top:8px">Claude tokens used: ${n(r.tokens)}</p>` : ''],
      line(v, 'manager'),
      ['limits', `<h3>Limits</h3>${row('Jobs each night', 'The report counts as one. 0 turns night work off.', number('nightly', s.nightly, s.nightly, 0, 9, 'Fewer jobs', 'More jobs'))}
        ${row('Wait at this much of the 5-hour limit', 'The rest of your Claude plan stays yours.', number('five', s.limits.five, s.limits.five + '%', 10, 100, 'Wait earlier', 'Wait later'))}
        ${row('Wait at this much of the weekly limit', 'Work goes on after it resets.', number('week', s.limits.week, s.limits.week + '%', 10, 100, 'Wait earlier', 'Wait later'))}`],
      ['routine', `<h3>Every morning</h3>${row('Write the report', 'Around 6:00 AM, if the laptop is on', toggle(s.routines.manager, 'routine.set', 'manager', 'Write a report every morning'))}`],
      ['windows', `<h3>This laptop</h3>${row('Open the office with Windows', 'It starts in a small window and works by itself. Double-click Start office to see this page.', toggle(v.startsWithWindows, 'windows.set', '', 'Open the office when Windows starts'))}`],
      ['settings', `<h3>About the business</h3><button class="b" data-go="facts">Open the fact sheet</button>`],
    ];
  },
  marketing(v, ui) {
    const mine = v.drafts.filter((d) => d.state === 'waiting'), past = v.drafts.filter((d) => ['posted', 'thrown'].includes(d.state)).reverse().slice(0, 8);
    return [
      now(v, 'marketing'), stuck(v, 'marketing'),
      ...mine.filter((d) => !d.changing).map((d) => [`draft:${d.id}`, draftCard(d, v, ui)]),
      ...mine.filter((d) => d.changing).map((d) => [`changing:${d.id}`, `<h3>${esc(d.title)}</h3><p class="note">Being changed: ${esc(d.changes.at(-1)?.note ?? 'putting your answer in')}</p>`]),
      ...v.ready.map((d) => [`ready:${d.id}`, readyCard(d, v, ui)]),
      questions(v, 'marketing'), line(v, 'marketing'),
      ['routine', `<h3>Every night</h3>${row('Draft one Facebook post', 'Around 1:00 AM, if the laptop is on', toggle(v.settings.routines.marketing, 'routine.set', 'marketing', 'Draft a post every night'))}`],
      ['past', past.length ? `<h3>Before this</h3><ul>${past.map((d) => `<li><span>${esc(d.title)}</span>${d.state === 'posted' ? `<small>Posted ${when(d.postedOn + 'T00:00', '')}</small>` : `<button class="b s" data-do="draft.undo" data-id="${esc(d.id)}">Thrown away. Undo</button>`}</li>`).join('')}</ul>` : ''],
    ];
  },
  prototypes(v, ui) {
    const idea = v.ideas.find((i) => i.state === 'current') ?? v.ideas.find((i) => i.state === 'paused'), busy = v.agents.prototypes.state === 'working', next = idea?.steps.findIndex((s) => !s.done);
    const kept = v.ideas.filter((i) => ['kept', 'thrown'].includes(i.state) && i.version), list_ = v.ideas.filter((i) => i.state === 'list');
    return [
      now(v, 'prototypes'), stuck(v, 'prototypes'),
      ...v.ideas.filter((i) => i.state === 'review' && !i.changing).map((i) => [`review:${i.id}`, ideaCard(i, v, ui)]),
      ['idea', idea ? `<h3>${esc(idea.title)}</h3><p>${esc(idea.purpose)}</p><ul class="steps" style="margin-top:12px">${idea.steps.map((s, k) => `<li class="${s.done ? 'd' : k === next ? `n${busy ? ' w' : ''}` : 'l'}"><i>${s.done ? TICK : ''}</i>${esc(s.title)}</li>`).join('')}</ul>` : ''],
      ['look', idea?.version ? `<h3>How it looks so far</h3>${frame(idea, v)}<div class="acts">${ownTab(idea, v)}</div>` : ''],
      questions(v, 'prototypes'), line(v, 'prototypes'),
      ['routine', `<h3>Every night</h3>${row('Move one idea forward a step', 'Around 2:00 AM, if the laptop is on', toggle(v.settings.routines.prototypes, 'routine.set', 'prototypes', 'Build one step every night'))}`],
      ['next', list_.length ? `<h3>Ideas waiting</h3><ul>${list_.map((i) => `<li><span>${esc(i.title)}</span></li>`).join('')}</ul><button class="b" data-go="plan">Change the order</button>` : ''],
      ['kept', kept.length ? `<h3>Finished</h3><ul>${kept.map((i) => `<li><span>${esc(i.title)}</span>${i.state === 'kept' ? `<a class="b s" href="${v.previews}/${esc(i.id)}/?v=${i.version}" target="_blank" rel="noopener noreferrer">Open</a>` : `<button class="b s" data-do="idea.undo" data-id="${esc(i.id)}">Thrown away. Undo</button>`}</li>`).join('')}</ul>` : ''],
    ];
  },
};

/** @returns {{head: string, body: [string, string][], foot: string}} */
export function panel(id, v, ui) {
  const a = v.agents[id];
  if (!a) return { head: `<div><h2>${EMPTY[id][0]}</h2><p>Nobody works here yet</p></div>${close}`, body: [['empty', `<p>${EMPTY[id][1]}</p><p class="muted" style="margin-top:10px">You can hire this one later, once the first three are doing good work.</p>`]], foot: '' };
  const label = `Give ${id === 'manager' ? 'the Manager' : a.name} a job`;
  return {
    head: `${face(id)}<div><h2>${a.name}</h2><p>${esc(a.text)}</p></div>${close}`,
    body: PANELS[id](v, ui).filter(([, html]) => html),
    foot: `<input name="text" data-key="job.add:${id}" aria-label="${label}" placeholder="${label}" autocomplete="off"><button class="b go">Send</button>`,
  };
}
