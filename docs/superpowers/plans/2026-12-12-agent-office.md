# RAM Agent Office Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A hub on the owner's laptop where three Claude agents (Manager, Marketing, Prototypes) do nightly work for RAM e-Solutions, shown as characters in a 3D model of their real workplace.

**Architecture:** One local Node.js server keeps plain-file records, runs a clock and a one-at-a-time job line, and starts the installed Claude Code program once per job. A plain JavaScript page gets one live view of the state from the server and sends actions back. The 3D office only draws that state; it never decides it.

**Tech Stack:** Node.js 22 (no packages), plain ES modules, Three.js r170 (a local copy), Claude Code 2.1.346, the installed Chrome for checking pages.

**Spec:** `docs/superpowers/specs/2026-12-12-agent-office-design.md`

**How it's built:** the owner approved the design and said "go ahead and build it", so it's built in one session, task by task, without helper agents (they would use up the Pro plan).

## Global Constraints

- Runs only on this laptop: listen on `127.0.0.1` only. Office on port `4310`, prototype previews on port `4311`.
- Pro plan only: remove every `ANTHROPIC_*` and `CLAUDE*` variable before starting Claude. Never use `--bare` or an API key.
- Agents get `Read,Write,Edit` at most, inside their own job folder. No commands, internet or connectors.
- Nothing is posted, sent, published or changed for the owner. Facebook requests are GET only, to a fixed list of addresses.
- Never touch floodwatch, any server, or any other project. Never open `.env` files.
- Don't start a job at 60% or more of the 5-hour limit or 80% or more of the weekly limit (both adjustable).
- One job at a time. 20-minute limit. One more try, then Stuck.
- Nightly number 3 by default, 0 to 9. Marketing 1:00 AM, Prototypes 2:00 AM, Manager 6:00 AM.
- Models: `sonnet` for Marketing and Prototypes, `haiku` for Manager.
- No npm packages. No build step.
- Plain words on screen, taken from `docs/mockups/hub.html`. Navy `#2d4688`, Archivo.
- Never show an example or estimated number as real.

## Review Focus

1. **The owner is typing when a live update arrives:** the text, cursor and focus stay (Task 10).
2. **The laptop sleeps or shuts down mid-job:** the job goes back in line, and the last good prototype is untouched (Task 5).
3. **Claude answers with something empty, or of the wrong kind:** one more try, then Stuck in plain words. It never becomes an empty draft (Tasks 3, 6).
4. **The owner answers the same card twice, or answers while a revision is running:** the second action is refused with a plain message and nothing is lost (Task 6).
5. **Text with `<`, quotes, ₱, ñ, emoji and line breaks,** from the owner, Claude or Facebook: it shows and copies exactly, and never runs as code (Tasks 9, 10).

## Files

```
server/main.js        starts everything, opens the browser, refuses a second office
server/store.js       records as plain JSON files, saved safely
server/time.js        posting days, night slots
server/limits.js      may a job start now?
server/routines.js    which nightly routines are due
server/claude.js      runs Claude Code once and reads its answer
server/office.js      the job line
server/marketing.js   server/prototypes.js   server/manager.js    what each agent is told, and what happens with its answer
server/actions.js     everything the owner can press
server/browser.js     drives a hidden Chrome     server/pagecheck.js   checks a prototype page
server/preview.js     serves prototypes on their own port
server/facebook.js    reads post numbers         server/secret.js      locks the key to this Windows account
server/view.js        the one picture of the state that the page gets
server/http.js        page, live updates, actions, request checks
starter/facts.md      first fact sheet           starter/seed.js       starting topics, ideas and reel views
public/               index.html, css/app.css, js/{app,ui,pages,panel}.js, js/office/*.js, vendor/
test/                 *.test.js, fake-claude.js
data/  work/          records and job folders (not in git)
```

## Records (in `data/`, one JSON file each)

Times are ISO strings. Days are `YYYY-MM-DD` in local time.

```
settings   { nightly: 3, routines: {marketing: true, prototypes: true, manager: true}, limits: {five: 60, week: 80},
             models: {marketing: 'sonnet', prototypes: 'sonnet', manager: 'haiku'}, factsApproved: null | time, startWithWindows: false }
usage      { five: {pct, resetsAt}, week: {pct, resetsAt}, readAt }
routines   { marketing: time, prototypes: time, manager: time, skipped: [{agent, at, why}] }   last slot handled
topics     [{ id, title, line, from: 'start'|'owner'|'marketing', gone: false }]               in order
drafts     [{ id, topicId, title, line, text, film, why, check: [], state: 'waiting'|'ready'|'posted'|'thrown',
              changes: [{note, at}], earlier: [{text, film, why}], createdAt, decidedAt, postedOn, postId }]
ideas      [{ id, title, purpose, steps: [{title, done, note}], state: 'list'|'current'|'paused'|'review'|'kept'|'thrown'|'suggested',
              tryNote, version, from, createdAt, decidedAt }]
jobs       [{ id, agent, kind: 'routine'|'task'|'change'|'answer', title, text, ref, state: 'waiting'|'running'|'done'|'stuck'|'skipped',
              tries, notBefore, createdAt, startedAt, endedAt, error, subject, tokens, result }]
questions  [{ id, agent, ref, text, answer, at }]
answers    [{ id, agent, jobId, title, text, read, at }]
reports    [{ id, day, needs: [], done: [], stuck: [], tonight: [], tokens, summary, opened, at }]
results    [{ id, draftId, postId, title, postedOn, checkedOn, source: 'facebook'|'typed', numbers: {plays, watch, follows, shares, comments, curve}, note, noNumbers }]
reels      { asOf, source: 'notes'|'facebook', items: [{title, plays}], range: {title, low, high} }
facebook   { state: 'off'|'confirm'|'on'|'expired', page: {id, name}, seen: [postId], unsure: [{postId, text, postedOn, draftId}], checkedAt }
```

Prototypes live in `data/prototypes/<idea id>/v<number>/index.html`. The fact sheet is `data/facts.md`.

---

### Task 1: Project, records and days

**Files:** Create `package.json`, `.gitignore`, `server/store.js`, `server/time.js`, `starter/seed.js`, `test/store.test.js`, `test/time.test.js`.

**Produces:**
- `openStore(dir, seed) → store` with `store.data` (the records above), `store.update(fn)` (runs `fn(data)`, writes only the files that changed, then tells listeners), `store.onChange(fn) → stop`, `store.dir`
- `newId(prefix) → string`
- `dayOf(date) → 'YYYY-MM-DD'`, `addDays(day, n) → day`, `weekday(day) → 0..6`
- `nextPostingDays(today, count, skipToday) → day[]` (Mon, Wed, Fri)
- `lastSlot(agent, now) → Date` (latest 1:00, 2:00 or 6:00 at or before `now`), `nextSlot(agent, now) → Date`
- `seed() → data`

- [ ] **Step 1:** Write failing tests:
  - a saved record is there after reopening; a half-written `.tmp` file is ignored; a broken JSON file falls back to its `.bak` and the broken one is kept as `.broken`
  - `update` writes only the changed file and calls listeners once
  - `nextPostingDays('2026-12-12', 3, false)` is `['2026-12-14','2026-12-16','2026-12-18']`; from a Monday it includes that Monday, unless `skipToday`
  - `lastSlot('marketing', 00:59)` is yesterday 1:00 AM and at `01:00` it's today
- [ ] **Step 2:** `node --test` fails. **Step 3:** Implement (save = write `.tmp`, copy the old file to `.bak`, rename). **Step 4:** `node --test` passes.
- [ ] **Step 5:** `git init`, first commit on `main` (design, mockups), then work on branch `build` and commit.

### Task 2: Plan limits and night routines

**Files:** Create `server/limits.js`, `server/routines.js`, `test/limits.test.js`, `test/routines.test.js`.

**Produces:**
- `gate(usage, limits, now) → { open: true } | { open: false, until: time|null, which: 'five'|'week' }`
- `dueJobs(data, now) → { jobs: [{agent, kind: 'routine', title}], skipped: [{agent, why}], slots: {agent: time} }`
- `tonight(nightly, day) → { marketing, prototypes, manager }` (how many jobs each)

- [ ] **Step 1:** Write failing tests:
  - 59% open; 60% closed until its reset time; a reset time in the past counts as clear; both over → the later time; no reading yet → open
  - `tonight`: 0 → none; 1 → report only; 2 → report plus Marketing and Prototypes on alternating days; 3 → one each; 4 → 2 Prototypes; 5 → 2 and 2; 9 → 4 Marketing, 4 Prototypes, 1 report
  - fact sheet not approved → nothing due; three nights missed → each routine due once, Marketing, Prototypes, Manager in that order; a routine switched off isn't due; 3 drafts waiting or ready → Marketing skipped with the reason "3 posts are already waiting"
- [ ] **Step 2–4:** fail, implement, pass. **Step 5:** commit.

### Task 3: Running Claude

**Files:** Create `server/claude.js`, `test/fake-claude.js`, `test/claude.test.js`.

**Produces:**
- `createClaude({ command, args }) → claude`
- `claude.run({ cwd, system, prompt, schema, model, files: boolean, onActivity, onUsage, timeoutMs }) → Promise<{ output, tokens }>`
- `claude.stop()` ends only the program it started
- `class JobError extends Error { kind: 'signed-out'|'missing'|'limit'|'timeout'|'stopped'|'bad-answer'|'failed', until }`

Options, in this order: `-p --output-format stream-json --verbose --no-session-persistence --restricted --strict-mcp-config --disable-slash-commands --permission-mode acceptEdits --model <model> --tools <"Read,Write,Edit" or ""> --json-schema <schema> --system-prompt <system>`. The prompt goes in through standard input. The answer is the `StructuredOutput` tool input (or `structured_output` on the `result` line).

- [ ] **Step 1:** Write failing tests against `fake-claude.js`, a stand-in that prints recorded lines chosen by a word in the prompt: good answer with ₱, ñ, emoji and line breaks; usage lines reach `onUsage` as `{five: {pct: 55, resetsAt}, week: {pct: 39, resetsAt}}`; signed out → `signed-out`; rejected by the limit → `limit` with `until`; no answer → `bad-answer`; hanging → `timeout`; unknown program → `missing`; no `ANTHROPIC_*` or `CLAUDE*` variable reaches the program
- [ ] **Step 2–4:** fail, implement, pass. **Step 5:** commit.

### Task 4: Hidden browser, page check and previews

**Files:** Create `server/browser.js`, `server/pagecheck.js`, `server/preview.js`, `test/pagecheck.test.js`.

**Produces:**
- `openBrowser() → { page(size) → page, close() }`, where `page` has `goto(url)`, `eval(js)`, `errors`, `shot(file)`, `size(w, h)`, `close()`. Throws `NoBrowser` if neither Chrome nor Edge is installed
- `checkPage(dir) → { ok, problem: string|null, checked: boolean }`
- `createPreview(findDir: (id) => dir|null) → http.Server` serving `/<id>/…` files only

Preview headers: `Content-Security-Policy: default-src 'self' 'unsafe-inline' data: blob:; connect-src 'none'; form-action 'none'; frame-ancestors http://127.0.0.1:4310 http://localhost:4310`.

- [ ] **Step 1:** Write failing tests: a good page passes; a script error, an empty page, a missing `index.html` and a missing script file each fail with a problem that names the error; a page can't reach the internet; `/../` paths and encoded ones get 404
- [ ] **Step 2–4:** fail, implement, pass. **Step 5:** commit.

### Task 5: The job line

**Files:** Create `server/office.js`, `test/office.test.js`.

**Consumes:** Tasks 1–4. **Produces:**
- `createOffice({ store, agents, claude, checkPage, now, workDir }) → office`
- `agents` is `{ marketing, prototypes, manager }`, each with `run(ctx, job) → Promise<{ done: string }>`. `ctx` is `{ store, now, dir, claude(options), checkPage, activity(text) }`
- `office.tick()` (adds due routines, starts the next job if allowed), `office.start()` (a tick every 15 seconds and after each change), `office.stop()`, `office.running → { id, agent, title, activity } | null`
- `addJob(data, { agent, kind, title, text, ref }, now) → job`

Order: `change` and `answer`, then `task`, then `routine`; oldest first in each. A waiting manager routine runs without Claude when the gate is closed.

- [ ] **Step 1:** Write failing tests: order and one at a time; gate closed → nothing starts except the report without a summary; first failure waits 5 minutes and tries again, second → `stuck` with a plain reason; `signed-out` and `missing` → `stuck` at once with "Sign in to Claude Code again"; `limit` → back in line, not counted as a try, usage marked full until the reset; `running` jobs found at start go back to `waiting`; a typed job runs by day; tokens are recorded
- [ ] **Step 2–4:** fail, implement, pass. **Step 5:** commit.

### Task 6: Marketing, drafts and the Plan

**Files:** Create `server/marketing.js`, `server/actions.js`, `test/marketing.test.js`, `test/actions.test.js`.

**Produces:**
- `marketing.run(ctx, job)`
- `planDays(data, today) → [{ day, topic, draft|null }]`
- `unknownNumbers(text, sources: string[]) → string[]` (numbers in a draft that aren't in anything the agent was given, so the owner can check them)
- `act(store, name, input, now) → { ok: true } | { ok: false, say: string }`, with names `draft.yes|no|undo|change|posted`, `topic.add|remove|move`, `question.answer`, `answer.read`, `job.add|retry|drop`, `routine.set`, `settings.set`, `facts.save|approve`, `report.open`

Answer format: `{ kind: 'draft'|'answer', draft: {title, line, text, film, why}|null, answer: string|null, newTopics: [{title, line}], notes: [{id, note}], question: string|null }`.

- [ ] **Step 1:** Write failing tests:
  - a nightly job drafts the first topic without a draft; the prompt holds the fact sheet, the last 10 titles, the last 20 answers and the latest results
  - new topics are kept only when fewer than 3 are left; an answer with no text → `bad-answer`; a typed job can return a plain answer, which is kept in `answers`
  - a change keeps the earlier text and puts the draft back to `waiting`
  - yes, throw away, undo and "I posted it" move the draft and the Plan days as the spec says; a second yes, or a yes while a revision is waiting, is refused with a message
  - `unknownNumbers('50% off, ₱1,500', ['costs 1500'])` is `['50']`
- [ ] **Step 2–4:** fail, implement, pass. **Step 5:** commit.

### Task 7: Prototypes

**Files:** Create `server/prototypes.js`, `test/prototypes.test.js`. Modify `server/actions.js` (`idea.keep|throw|undo|change|add|remove|move|pick`).

**Produces:** `prototypes.run(ctx, job)`. Answer format: `{ kind: 'step'|'change'|'new'|'suggest'|'answer', title, purpose, steps: [string], did: string, tryNote: string|null, ideas: [{title, purpose}], answer: string|null, question: string|null }`. Files go in `site/` inside the job folder.

- [ ] **Step 1:** Write failing tests: the first job on an idea stores 3 to 6 steps and finishes the first; a page that fails its check gets one repair run with the error text, and a second failure leaves the last good version in place and the job stuck; the last step moves the idea to `review` and the next night starts the next idea; a typed new idea pauses the open one, which comes next; an empty list gives 3 `suggested` ideas and no further job until one is picked
- [ ] **Step 2–4:** fail, implement, pass. **Step 5:** commit.

### Task 8: Manager

**Files:** Create `server/manager.js`, `test/manager.test.js`.

**Produces:** `manager.run(ctx, job)`, `buildReport(data, now) → report`.

- [ ] **Step 1:** Write failing tests: the four lists match the records since the last report; a failed or blocked summary still saves the report; token totals add up; a typed job is handed to the right agent as a `task`, or answered with "Nobody here can do that yet" in `answers`
- [ ] **Step 2–4:** fail, implement, pass. **Step 5:** commit.

### Task 9: The server

**Files:** Create `server/view.js`, `server/http.js`, `server/main.js`, `starter/facts.md`, `test/view.test.js`, `test/http.test.js`.

**Produces:**
- `buildView(data, running, now) → view` with `agents.<id> = { state: 'working'|'stuck'|'needs'|'report'|'line'|'saving'|'off', text, place: 'desk'|'court'|'bed' }`, `forYou: []`, `count`, `plan`, `usage`, `lastJobs`, `results`, `panels`
- `createHttp({ store, office, publicDir, port })`: `GET /`, static files, `GET /api/live` (server-sent events), `POST /api/do` with `{ name, input }`

- [ ] **Step 1:** Write failing tests:
  - states follow the spec's order (working beats stuck beats needs you, and so on); off duty is `court` at 10:20 AM and `bed` at 11 PM
  - a usage reading whose reset time has passed isn't shown as a live percentage
  - refused: a wrong `Host`, another website's `Origin`, `Sec-Fetch-Site: cross-site` or `same-site`, a body that isn't JSON, anything outside `public/`
  - a second start finds the first and only opens the page
  - a title with `<script>` and ₱ comes back unchanged
- [ ] **Step 2–4:** fail, implement, pass.
- [ ] **Step 5:** Write `starter/facts.md` from the four sources in spec section 10, with the gaps marked "Not known yet". Commit.

### Task 10: Plain pages

**Files:** Create `public/index.html`, `public/css/app.css`, `public/js/{app,ui,pages,panel}.js`, `public/vendor/` (Archivo, Three.js r170 with their licences), `test/ui.test.js`.

**Produces:** `paint(element, html)` (does nothing when the HTML is the same; otherwise keeps typed text, cursor and focus by `data-key`), `esc(text)`, `send(name, input)`, `go(page)`, `openPanel(agentId|null)`.

- [ ] **Step 1:** Write failing tests that drive the hidden browser against a real server with test records: typing in "Your answer" survives a live update; `<b>` and emoji show as typed; Yes on a draft changes For you, the menu count and the Plan; "I posted it" offers today; Copy gives the text with its line breaks; stopping the server shows "The office is closed"
- [ ] **Step 2–4:** fail, implement For you, Plan, the three panels, limits, the fact sheet editor and the closed screen, pass.
- [ ] **Step 5:** Look at screenshots at 1440×900, 1366×768 and 390×844. Commit.

### Task 11: First real jobs

- [ ] **Step 1:** Start the office with a temporary data folder. Type one Marketing job and one Prototypes job. Expected: both finish on the real plan, results appear in For you, and the tokens are recorded.
- [ ] **Step 2:** Run an agent told to write and read outside its folder. Expected: refused, and nothing outside changes.
- [ ] **Step 3:** Read the results as the owner would. Fix the instructions until the Taglish, "What to film" and the page are good. Commit.

### Task 12: Facebook numbers

**Files:** Create `server/secret.js`, `server/facebook.js`, `test/secret.test.js`, `test/facebook.test.js`. Modify `server/actions.js` (`facebook.connect|confirm|disconnect`, `match.answer`, `result.type`, `result.skip`), `server/office.js` (collect on its own timer).

**Produces:**
- `seal(text) → Promise<string>`, `unseal(sealed) → Promise<string>` (Windows DPAPI, current user; the text goes through standard input, never the command line)
- `createFacebook({ fetch, key }) → { whoAmI(), posts(since), reelNumbers(id), postNumbers(id) }`
- `matchPost(text, drafts) → { draftId, sure: boolean } | null`
- `collect({ store, facebook, now })`

- [ ] **Step 1:** Write failing tests with a stand-in Facebook: only GET is ever sent, only to the allowed addresses, with the key in a header; a check happens once at 3 days, and a late one shows its real age; a missing number is `null`, not 0; an expired key → `expired` and a card in For you; a sure match marks the draft posted once even after "I posted it"; an unsure match asks; the key isn't in any file except the sealed one, nor in the view or logs
- [ ] **Step 2–4:** fail, implement, pass.
- [ ] **Step 5:** Read Meta's current steps for getting a page key and write the connect guide into the page. Commit. The test on the real page waits for the owner.

### Task 13: The 3D office

**Files:** Create `public/js/office/{kit,people,house,outside,office}.js`. Modify `public/js/app.js`.

**Produces:** `createOffice(stage, { onOpen }) → { update(agents), open(id|null), setActive(boolean) }`.

- [ ] **Step 1:** Write failing UI tests: tags show the text from the view; a working agent is at the desk and an off-duty one on the court or in bed; clicking a tag opens its panel; drawing stops when another page is open or the tab is hidden; the guard and players have no tags
- [ ] **Step 2–4:** fail, move the mockup's code into the modules (measured plan × 1.6, third bed), pass.
- [ ] **Step 5:** Look at screenshots by day and night at the three sizes. Commit.

### Task 14: Results

**Files:** Modify `public/js/pages.js`, `public/css/app.css`, `server/view.js`.

- [ ] **Step 1:** Write failing UI tests: the 6 December reel views show with their date; a checked post shows numbers, graph and note; a missing number says "not available"; a late check shows its real age; without Facebook, the typing form saves a result; a table version of the graph exists
- [ ] **Step 2–4:** fail, implement, pass. **Step 5:** screenshots, commit.

### Task 15: Opening it, and the whole-night check

**Files:** Create `Start office.cmd`, `CLAUDE.md`, `README.md`. Modify `server/main.js`, `server/actions.js` (`startWithWindows`).

- [ ] **Step 1:** `Start office.cmd` opens the office and the page. A second double-click opens only the page. The Start-with-Windows switch adds and removes one file in the Startup folder, and is off by default. A notice shows on battery.
- [ ] **Step 2:** Run a whole night with the clock moved forward (`OFFICE_CLOCK`) on the real plan when the limits allow: draft, prototype step, report.
- [ ] **Step 3:** Go through spec sections 9 and 12 line by line with evidence. Run all tests. Merge `build` into `main`.
- [ ] **Step 4:** Hand over: how to open it, the fact sheet to correct, and how to connect Facebook.
