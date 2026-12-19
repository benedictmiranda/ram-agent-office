# Living Office Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (the owner wants no subagents) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Office page's fixed poses with people who walk, do things and talk on the owner's real lot, driven by the real agent states.

**Architecture:** Port the approved preview (`docs/mockups/living-office/src`) into `public/js/office/` as small modules: `walk.js` (path finding), `talk.js` (the lines), `life.js` (what each person does), `dog.js` (Kal), `site.js` (the lot), with `kit.js`, `house.js`, `people.js` updated and `outside.js` removed. `office.js` keeps the real tags, camera, panel and click handling, and tells `life` what each agent should be doing from the server's view: at the desk (typing only when Working), in bed, or free. Pure modules are tested in Node; the lot and the page are tested in the hidden browser.

**Tech Stack:** Plain JavaScript modules, Three.js already in `public/vendor`, `node:test`. No new packages, no build step.

**Spec:** `docs/superpowers/specs/2026-12-13-living-office-design.md` (and `2026-12-12-agent-office-design.md` for everything it doesn't change).

## Global Constraints

- No npm packages and no build step. Imports use `/vendor/...` paths in the page and `./x.js` between office modules.
- Failing test first; `npm test` uses a stand-in for Claude. `{ three: true }` only for tests about 3D.
- Animation costs no Claude tokens, draws about 30 pictures a second at most, and stops when the tab is hidden or another page is open.
- A laptop that can't draw 3D still gets the plain list of agents.
- On screen: tags, buttons and menus in plain English. Speech bubbles are Taglish small talk: no digits, no money, nothing about work done, customers or prices.
- Name tags show only the server's real state. Only the Working state shows typing or building.
- Don't touch `data/`. Don't merge into `main` without the owner's yes.
- Look at 1440×900, 1366×768 and a narrow window before calling it done.
- Git commits end with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.

## Review Focus

- A job (Working) arrives while the agent is walking, seated at the table, chatting, mid-slide onto a seat, or asleep: it must still reach the desk (Task 2 test).
- The page opens while an agent is already at its desk or in bed: they are there at once, no walk (Task 2 snap test).
- States flip quickly (Working, off, Working): no spot stays reserved and nobody shares a seat (Task 2 test).
- An agent waiting for the owner at night goes to bed, but a Stuck one stays at the desk (Task 4 mapping test).
- A tab hidden for a long time and shown again: nobody jumps (frame time is capped, Task 4).
- No 3D on the laptop: the plain list still works (existing test stays).

---

### Task 1: Walking and talking modules

**Files:**
- Create: `public/js/office/walk.js`, `public/js/office/talk.js` (from `docs/mockups/living-office/src/`)
- Test: `test/living.test.js`

**Interfaces:**
- Produces: `paths(solid, [x0, z0, x1, z1], cell = 0.16, body = 0.17) -> { find(x0, z0, x1, z1) -> [[x, z], ...] | null, open(x, z) -> boolean, clear(x0, z0, x1, z1) -> boolean }`; `talk.js` exports `CHATS, TABLE, GUARD, SOLO, EVENING, PET, HELLO, CALLED, BED`.

- [ ] **Step 1: Write the failing tests** in `test/living.test.js`: `walking goes round a wall and never into it` (solid `[[4,0,5,8]]` in bounds `[0,-1,10,9]`: `find(1,4,9,4)` is an array whose every segment is `clear`, no point is `!open`, and the path is longer than 8 m; `open(4.5,4)` is false; `find` into a closed cell lands on the nearest open one, not null); `every spoken line is small talk` (every string anywhere in `CHATS, TABLE, GUARD, SOLO, EVENING, PET, HELLO, CALLED, BED` has no digit, no `₱` or `$`, and no word from `/customer|kliyente|client|presyo|order|benta|bayad|natapos|tapos na|na-?deploy|na-?post/i`).
- [ ] **Step 2: Run** `node --test test/living.test.js`. Expected: FAIL, modules not found.
- [ ] **Step 3: Copy** both files; change `import ... from 'talk'` style imports to relative; in `talk.js` reword the `books` line "Nasaan na nga ba ako... page 12?" to "Nasaan na nga ba ako... sa huling pahina?".
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Commit** `feat: walking and small talk modules for the living office`.

### Task 2: Life and Kal follow the real states

**Files:**
- Create: `public/js/office/life.js`, `public/js/office/dog.js` (from the preview, then changed as below)
- Test: `test/living.test.js`

**Interfaces:**
- Consumes: `paths`, `talk.js` (Task 1).
- Produces: `createLife({ agents, guard, spots, way, height }) -> { step(dt), setMode(m: 'day'|'evening'|'night'), set(a, want: 'free'|'desk'|'bed', typing: boolean, snap?: boolean), everyone, note, chats }`. Agent fields used: `x z y rot pace likes desk(spot) sleep(spot) bed({full, flat})`. After `set`, `a.want` and `a.typing` hold the values, `a.doing` is `desk.doing` only when seated at the desk with `typing`, and `a.asleep` is true in bed. `createDog({ way, height, people, area, bed, x, z })` as in the preview, but it only visits people with `want === 'free'`.
- The preview's `job(a)` and per-job pretend-work are removed.

- [ ] **Step 1: Write failing tests** with a small synthetic world (open ground `[0,0,20,20]`, one wall, three spots, a desk and a bed spot per agent, `height = () => 0`). Tests: `a person told to go to bed ends up asleep in bed`; `a person told to work sits at the desk and only types when typing is true` (run 60 s: `a.doing === desk.doing` only while typing; after `set(a,'desk',false)`, never `type`); `a job reaches the desk from anywhere` (loop over 40 random start moments and seeds, including during a chat, while seated at a table spot, mid-slide and asleep: after 90 s the agent is within 0.05 of the desk); `snap puts them there at once` (`set(a,'bed',false,true)` then no `step`: `a.asleep` and position equals bed; same for desk); `no seat is shared and no spot stays held` (200 random want changes over 20 minutes: no two agents seated within 0.2 of each other, and after everyone is `free` for 60 s every `spot.by` is null or belongs to someone at or heading to it); `nobody at the desk talks` (60 s of `desk`: `saying` null for all seated agents after the first 5 s; no chat contains a desk agent); `Kal only visits free people`.
- [ ] **Step 2: Run** `node --test test/living.test.js`. Expected: FAIL (`set` is not a function).
- [ ] **Step 3: Implement.** In `life.js`: remove `job`/`work`, and the global night-sleep branch of `live`; add `want` and `typing` per agent; `free(a)` becomes `a.want === 'free' && !a.asleep && !a.chat && !a.busy`; `live(a)` loops: `bed` goes to `a.sleep`, sleeps while `want === 'bed'`, then leaves; `desk` drops any chat, finishes `slideTo`, leaves, says a `CALLED` line only when it was `free` and typing, `goTo(a, a.desk)` (return true at once if `a.at === a.desk`), then idles on the seat with `a.doing = typing ? desk.doing : 'idle'` until `want` changes; `free` is the preview's free-time behaviour. `set` ends any chat the agent is in, releases reservations (`s.by === a`), sets `a.cut = true` when `want` actually changes, and with `snap` puts them straight into the spot (`a.at`, `a.sitting`, `spot.by`, bed `full/flat` visibility, `asleep`) and skips their walk. `setMode` only changes talk tone now. `dog.js`: filter visited people by `want === 'free'`.
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Commit** `feat: people live by the agent's real state`.

### Task 3: The lot, the house and the people models

**Files:**
- Create: `public/js/office/site.js`
- Modify: `public/js/office/kit.js`, `house.js`, `people.js`
- Delete: `public/js/office/outside.js`
- Test: `test/living.test.js` (browser part)

**Interfaces:**
- Consumes: `walk.js`, `life.js`, `dog.js`.
- Produces: `buildSite() -> { group, top, solid, spots, animate(t), night(on) }`, `height(x, z)`, `GROUND`; `buildHouse() -> { group, seats, beds, solid, width, depth, plan(x, z) }`; `person(parent, { skin, hair, shirt, style, id })` returning the body parts, `animate(a, t, dt)`, `dog(parent)`, `animateDog(d, t, dt)`.
- `kit.js` keeps `/logo.png` and `/vendor/...` imports; `house.js` no longer puts people in; `people.js` takes `SKIN` from `../ui.js` and no longer keeps a global `people` list.

- [ ] **Step 1: Write failing browser tests** (own helper: `startOffice` as in `test/ui.test.js`, `openBrowser({ graphics: true })`, page at the office URL, `page.eval` with dynamic `import('/js/office/...')`): `every place people go can be reached on foot` (each spot in `site.spots` plus each agent's desk and bed, open and reachable from the front door); `no spot kind lacks speech` (every `spot.kind` has a `SOLO` entry); `twenty minutes of life stays out of walls and does not jump` (three agents, guard and Kal with random `set` calls every 5 to 60 s, 20 minutes at 1/30 s: no moving person inside a solid rectangle and no step above 0.12 m except while sliding); `the four empty desks still have seats` (`house.seats` has `shop scout stock tester`).
- [ ] **Step 2: Run** `node --test test/living.test.js`. Expected: FAIL (site.js not found).
- [ ] **Step 3: Implement** by copying `site.js` and the updated `kit.js`, `house.js` and `people.js` from the preview with imports rewritten (`'three'` becomes `/vendor/three.module.min.js`, bare module names become `./x.js`; keep the real `logoTex` path). Delete `outside.js`. In `site.js` the raised pond, plant box with sprinklers and everything else the owner asked for stay as in the preview.
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Commit** `feat: the real lot, the finished house and the new little people`.

### Task 4: The Office page uses it

**Files:**
- Modify: `public/js/office/office.js`, `public/index.html`, `public/css/app.css`, `test/ui.test.js`
- Test: `test/ui.test.js`, `test/living.test.js`

**Interfaces:**
- Consumes: everything above; `createOffice(stage, on)` keeps its return `{ update(view, now), whole(), open(id), setActive(is) }`.
- Produces: `wantOf(state, place, hour) -> 'free'|'desk'|'bed'` exported from `office.js` (pure): `place === 'bed'` gives `bed`; state `working`, `stuck` or `line` gives `desk`; state `needs` or `report` gives `free` by day and evening and `bed` from 22:00 to 06:00; everything else `free`.

- [ ] **Step 1: Write failing tests.** In `test/living.test.js`: `wantOf maps every state` (all seven states, day and night, per the table above). In `test/ui.test.js`, replace the court and bed test with `3D: tags keep their real state while people live` (marketing waiting for a yes shows its tag; `data-place` stays `desk`), `3D: at the desk with work, in bed at night, walking by day` (a Working agent's screen position is within 30 px of its desk seat after 12 s; at 23:30 an off-duty agent is in bed; at 10:20 an off-duty agent is somewhere other than the desk after 20 s), `3D: clicking a person opens the panel and the view follows them`, `3D: the roof button and Kal's tag`, and a size check at 1440×900, 1366×768 and 390×780 that every agent tag is inside the window.
- [ ] **Step 2: Run** `node --test test/ui.test.js test/living.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement** `office.js`: build `buildSite()` and `buildHouse()`, agents as `{ id, p: person(...), x z y rot pace likes desk sleep bed }` from the preview's table (positions from `docs/mockups/living-office/src/main.js`), `createLife`, `createDog`; `update(view, now)` sets the light from the hour (day 6 to 18, evening 18 to 22, night 22 to 6; `body.night` for evening and night), calls `life.setMode`, and for each agent `life.set(a, wantOf(...), state === 'working', firstTime)`; the frame loop draws at about 30 pictures a second with `dt` capped at 0.08, running `life.step`, `kal.step`, `animate`, `site.animate`; `whole()` fits the lot (x -7.6 to 39.2, z -10.4 to 11.6) in the free part of the screen, with the preview's tall view for narrow windows; `open(id)` follows the agent until the owner drags; clicking a body or a tag opens the panel; bubbles only for people on screen; reduced motion places everyone and shows no bubbles. `index.html`: a `#roof` button. `app.css`: `.bub` like the preview (with the `.self` look), `.tag.dog`, `#roof` beside `#whole`.
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Commit** `feat: the Office page shows the living office`.

### Task 5: Whole suite, looks, docs

**Files:**
- Modify: `docs/superpowers/specs/2026-12-13-living-office-design.md`, and `README.md` or `CLAUDE.md` only if they name the court or `outside.js`

- [ ] **Step 1: Run** `npm test`. Expected: all tests pass (173 before, plus the new ones). Fix any failure by its cause.
- [ ] **Step 2: Look** with the hidden browser at 1440×900, 1366×768 and 390×780, day and night, with a Working agent: save screenshots in the scratchpad, view them, fix overlaps.
- [ ] **Step 3: Update** the design status to "built on branch living-office" and the section 4 table to the owner's choice (agents only waiting for the owner may walk).
- [ ] **Step 4: Commit** `docs: living office built`. Do not merge into `main`.
