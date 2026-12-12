# RAM Agent Office: design

Date: 12 December 2026. Status: checked by a reviewer, waiting for the owner's approval. Nothing is built yet.

Each point is marked by where it came from:
- **[Owner]** the owner said it or chose it.
- **[Shown]** it was in a description or mockup the owner has seen. The owner asked for no changes to mockup 2. Mockup 3 (the hub) has been shown but not explicitly approved.
- **[My call]** decided by Claude. The owner can overrule it.
- **[Tested]** checked on this laptop on 12 December 2026.
- **[Docs]** read in official documentation on 12 December 2026, not yet tried.

## 1. What this is and why

A hub on the owner's laptop where AI agents do real work for RAM e-Solutions, with a 3D office on the floorplan of their real workplace as its front page. Characters sit at their desks and name tags show what each one is doing. The owner wakes up to a short report, a post draft to approve, a prototype that moved forward one step, and numbers showing which posts worked.

**Where the idea comes from** [Owner]
- A Facebook post about "skapHQ": a tilted 3D office with characters, name tags and 24/7 routines.
- A TikTok video by @duekneel (`C:\Users\bjm77\Downloads\ai agents office.mp4`): a "Content Automation Hub" with Office, For you, Results and Plan pages. Its core is a loop: post, let the hub collect the numbers after three days, learn, post better. The office adds life: a street, a basketball court, a receptionist and a guard.

**RAM e-Solutions** is an engineering service firm in Talavera, Nueva Ecija. It sells capstone and thesis systems, IoT devices, smart farming equipment, networks and Wi-Fi, CCTV, fire alarms, websites, chatbots and workflow automation. Facebook and Messenger are its sales channel.

## 2. Goals, non-goals and what would make it a failure

**Goals**
1. Three working agents: Manager, Marketing and Prototypes. [Shown]
2. Each night the laptop is on: a post draft (until enough are waiting, see section 5), a prototype step and a morning report. [Owner]
3. Post numbers collected from Facebook automatically, three days after posting, and used for the next drafts. [Owner]
4. The owner sees at a glance who is working, what needs an answer and what's coming. [Shown]
5. The owner can give any of the three a job at any time. [Shown]
6. It runs on the owner's laptop and uses only their Claude Pro plan, with no extra bill. [Owner]

**Not in this version**
- Posting, replying, messaging or deleting anything on any platform. [Shown]
- Numbers from Instagram, TikTok or YouTube. Results leaves room for them. [My call: Facebook is the only account in the owner's notes]
- Using the office from a phone or another computer. [Shown]
- The other four agents (Shop, Scout, Stock keeper, Tester). Their desks are there, empty. [Shown]
- A furniture editor, extra rooms, sound, and agents talking to each other. [My call]

**It has failed if**
- An agent looks busy when no real work is running.
- The agents use up the Pro plan and the owner can't use Claude when they need it.
- Anything is published or changed, on Facebook or in any other project, without the owner doing it.
- A draft contains an invented review, customer, number, price or promise.
- An example or estimated number is shown as if it were real.

## 3. The hub

The reference for layout, colours, wording and camera is `docs/mockups/hub.html`. [Shown]

A menu on the left has the four pages, the number of things needing an answer, how much of the Claude plan is used, and the last jobs with failures in red.

| Page | What it's for |
|---|---|
| **Office** | Opens first. The 3D view. Click an agent or its tag to open its panel. |
| **For you** | Everything waiting for an answer: drafts, finished prototypes, questions from agents. An agent's question gets a text box, and the answer goes back into its job. |
| **Results** | Views of recent reels side by side, then a card per post checked after three days: the numbers, the graph of who is still watching, and Marketing's one-line note. Then "Coming up". |
| **Plan** | Post topics by day (Monday, Wednesday, Friday) and prototype ideas in order. The owner can add, remove and reorder. [Shown: list and add. Remove and reorder are My call] |

**How the Plan's days work** [My call]
- Post topics are one ordered list. The days are worked out from the order: the first topic gets the next free Monday, Wednesday or Friday, and so on. Reordering moves the topics, not the days.
- If a day passes and its post isn't up yet, that post moves to the next posting day and the rest shift after it. Nothing is lost or marked late.
- If the owner throws a draft away, its topic leaves the Plan and the next one moves up. Undo puts it back.

### The office
- The measured floorplan stretched 1.6 times ("Same plan, more space"), with the same rooms, doors and windows in the same places. [Owner]
- Low walls seen from above at an angle, tinted glass partitions, rounded characters with large heads, dark name tags, the RAM logo on the front wall. [Shown]
- Outside: a street with a tricycle and cars, trees, a sari-sari store, rice fields behind, and a basketball court beside the house. [Shown]
- Manager at the curved desk in the living room, Marketing by the south-west window, Prototypes at the workbench in Room 2. Empty desks: Scout, Shop, Stock keeper (inventory room, with the blue cabinets and crates) and Tester. The restroom is decoration. [Shown]
- **Off duty:** by day an agent joins the basketball court; from 10 PM to 6 AM it lies in bed in the sleeping quarters. There are two beds in the mockup, so add a third. [Shown: court and beds. The hours are My call]
- **Extras:** the guard and the basketball players are scenery. They never get a name tag, so nobody mistakes them for working agents. [Shown]
- Drag to turn, scroll to zoom, "See the whole office" to go back. Animation costs no tokens, and stops when the tab is hidden or another page is open. [Shown, stopping is My call]

### What the name tags mean
The tag always shows real state held by the local server, never a guess by the page. If several apply, show the first in this order. [My call]

| State | Tag | Where the character is |
|---|---|---|
| Working | Green dot, "Working on …" | At the desk, typing or building |
| Stuck | Red square, "Stuck", with a plain reason in the panel | At the desk, still |
| Needs you | Yellow "!", what it needs | At the desk, still |
| Report ready | Blue dot (Manager only, until opened) | At the desk |
| Waiting in line | Grey dot, "Next in line" | At the desk, still |
| Saving your plan | Grey dot, "Waiting until 3:00 PM" | Off duty |
| Off duty | Grey dot, "Off duty until 1:00 AM" | Off duty |

If the server isn't running, the page says the office is closed and how to open it. It must not show old state as if it were live. [My call]

## 4. The three agents

### Marketing
- **Nightly job (about 1:00 AM):** draft the next post on the Plan page for RAM e-Solutions. [Shown]
- **A draft has:** the post text in Taglish; "What to film" (a short, doable idea with real people, a real place and the real device); and "Why" (one honest reason). [Shown]
- **Use the results:** each job gets the latest results. If a post was checked since the last job, the same job also writes its one-line note, so there's no extra run. [My call]
- **Known so far:** the owner's page notes from 6 December 2026 found reels with real people got about 2K to 4.5K views, while six polished product ads got 141 to 359.
- **Tone:** teach or show something. At most one short closing line invites a message, because the same notes found constant selling limits reach. [My call]
- **Variety:** rotate between the lines of business. Don't repeat a topic from the last 10 drafts. When the Plan has fewer than 3 topics without a draft, add new ones in the same job. [My call]
- **Owner's answers:** "Yes, use it" marks it ready, with a Copy button and an "I posted it" button, and the owner posts it themselves. "Ask for a change" takes a typed note and makes a revision job at the front of the line. "Throw away" drops it. Yes and Throw away can be undone. [Shown] The "I posted it" button is My call.
- **Knowing it's posted:** "I posted it" asks for the day, with today filled in. It always works, so drafting and the 3-day check never depend on Facebook being connected. When Facebook is connected, the office marks posts it recognises by itself, and the same post is never counted twice. [My call]
- **Learning:** the last 20 answers, including change notes, go with each new job. [My call]

### Prototypes
- **Nightly job (about 2:00 AM):** move the current idea forward by one step. [Shown]
- **An idea has:** a name, one sentence on what it's for, and 3 to 6 small steps, written in the first job on that idea. Each step must fit in one job and end with something that opens. [My call] Steps only the owner can do, such as trying it on a real phone, aren't steps; they go in a short "Try this yourself" note at the end. [My call]
- **Checking a step:** agents can't open what they build, so the server does. It opens the page in a hidden browser with no internet access, and checks that it loads, isn't blank and has no errors. If it fails, the agent gets one repair try with the error text. If it still fails, the step is Stuck and the last good version stays. Whether it's any good is the owner's decision. [My call]
- **One idea at a time.** The only exception is a new idea the owner types in (section 5). [My call]
- **What it can build:** small web pages made of plain HTML, CSS and JavaScript that open with no installing. An idea that needs hardware gets a written plan, parts list and wiring notes instead. [My call]
- **In the panel:** the idea, its steps, and a live preview that can also open in its own tab. [Shown, live preview is My call]
- **When the last step is done:** it goes to For you: keep it, ask for a change, or throw it away. Meanwhile the next night starts the next idea. [My call]
- **Starting ideas, in order:** Wi-Fi checker, booking page for CCTV site visits, price list that updates from a spreadsheet. [Shown]
- **When the list is empty:** suggest 3 ideas and wait for the owner to pick. [My call]
- A prototype uses clearly marked sample data and never claims to be a live RAM service. [My call]

### Manager
- **Nightly job (about 6:00 AM):** one short report: Needs you, Done last night, Stuck, Tonight. [Shown]
- The four lists come from the server's own records, so they can't be wrong. Claude only writes two or three sentences at the top. If that fails or the plan is low, the report appears without them. [My call]
- **A job typed to the Manager** goes to Marketing or Prototypes, whichever fits. If neither does, the Manager says so. [My call]
- The panel holds the limits from section 7.

## 5. Jobs

- **One at a time,** always. Order: the owner's change requests and answers, then jobs the owner typed, then nightly routines. [Shown: one at a time. The order is My call]
- **Jobs the owner types** run as soon as it's their turn, day or night. They don't count toward the nightly number, but they obey the plan limits. [My call]
- **What a typed job gives back:** [My call]
  - **Marketing:** a post draft, or a plain text answer, such as five opening lines for a CCTV reel.
  - **Prototypes:** a change to a finished prototype, more work on the current idea, or a new idea. A new idea starts right away: the job writes its steps and builds the first one. The idea that was open is paused with its work kept, and comes next.
  - **Finished means** the result is saved, shows in the agent's panel, and appears in For you. Drafts and finished prototypes wait there for an answer. Text answers and single steps stay there only until opened.
- **When an agent has a question,** the work doesn't stop. It leaves the unknown out, or uses a clearly marked sample value, and carries on. It never guesses a fact about the business. The question waits in For you, and the answer becomes a job that puts the real value in. [My call]
- **Nightly number:** 3 by default, from 0 to 9, set in the Manager's panel. The report counts as one. With 2, Marketing and Prototypes take turns night by night. Above 3, extra jobs alternate between Prototypes and Marketing. 0 turns the routines off. [Shown: the control and default. The rest is My call]
- **Enough drafts:** Marketing skips the night when 3 drafts are waiting for an answer or approved but not yet posted. The report says so. [My call]
- Each routine has its own on/off switch. [Shown for Marketing]
- **Missed nights:** if the laptop was off or asleep, each missed routine runs once, not once per night missed, after the office opens. [Shown: they wait in line. Once only is My call]
- **A job that fails:** try again once, then mark it Stuck with a plain reason and a "Try again" button. A job stops after 20 minutes. [My call]
- **If the laptop or office shuts down mid-job,** the job goes back in line, and half-finished files don't replace the last good version. [My call]

## 6. Post numbers from Facebook

Collecting numbers is ordinary code in the local server. It uses no Claude tokens, and the agents have no part in it.

**What Facebook offers for a page's reels** [Docs]: plays (`fb_reels_total_plays`, `blue_reels_play_count`), average watch time (`post_video_avg_time_watched`), the graph of who is still watching (`post_video_retention_graph`), follows (`post_video_followers`), and comments and shares (`post_video_social_actions`). History goes back two years. Numbers for photo and text posts are different, and some were retired in June 2026, so the first test decides what those cards show.

**What it needs** [Docs]: a person who can see the page's insights (an admin can); a Facebook app they have a role on; a page key with `read_insights`, `pages_read_engagement`, `pages_show_list` and `pages_manage_engagement`. App review isn't needed while only people with a role on the app use it. Keys can expire, often after about 60 days.

**How it works**
1. **Connect once.** A step-by-step guide in plain words, with a place to paste the key. The office checks the key, shows the page's name and asks the owner to confirm. [My call]
2. **On connecting,** load recent reels and their plays, to replace the 6 December numbers on Results. [My call]
3. **Find new posts** whenever the office is open. Match each to an approved draft by its text. If it isn't clear, ask in For you. Posts not made from a draft are tracked too. [My call]
4. **Three days after posting,** collect the numbers once and keep them. If the laptop was off, collect them when it opens and show the real age, such as "checked after 5 days". [Owner: three days, automatic. Catch-up is My call]
5. **Missing numbers** show as "not available", never as zero or a guess. [My call]
6. **When the key expires,** say so in For you, with the steps to reconnect. Everything else keeps working. [My call]

**Read only.** The key could also manage comments, because Facebook ties that permission to reading reel numbers. The server may only make read (GET) requests, to a fixed list of Facebook addresses. Nothing in the code can post, reply, edit or delete. [Shown]

**If it can't be connected** (the owner isn't an admin, or Facebook refuses): Results has a small form for typing the numbers in, and For you shows a reminder three days after the day given in "I posted it". The rest of the office doesn't depend on Facebook. [My call]

**Open question for the owner:** are you an admin of the RAM e-Solutions page? If not, an admin would have to add you or do the connecting.

## 7. Protecting the Pro plan

- Every run of Claude Code reports how much of the 5-hour and weekly limits is used and when each resets. [Tested] Show both in the menu, with the time they were read. [Shown, time is My call]
- Don't start a job when the 5-hour use is at 60% or more, or the weekly use is at 80% or more. Both can be changed in the Manager's panel. A running job may finish. [My call]
- Readings only arrive during a run, so use the latest. Once its reset time has passed, treat that limit as clear and let the next run refresh it.
- Record the tokens used by each job and show the nightly total in the report, so the limits can be set from real use. [Shown]
- Start agents light. A normal start on this laptop reads about 45,700 tokens, because of 11 plugins, 264 skills and 9 connectors. A stripped-down start reads about 2,900. [Tested]
- Models: Sonnet for Marketing and Prototypes, Haiku for the Manager. Make this a setting. [My call]
- Extra paid usage is switched off on this account, so hitting the limit means waiting, not a bill. [Tested]

## 8. How it's made

- **Place:** its own folder, `C:\Users\bjm77\Downloads\RAM AGENT OFFICE`, with its own git history. Not inside any other project. [Owner: separate folder. The name is My call]
- **Two parts:** a small local server in Node.js (version 22 is installed) that keeps the records, runs the clock, starts jobs and reads Facebook; and a page in plain JavaScript with Three.js. No build step, and as few dependencies as possible. [My call]
- **Running an agent:** the server starts the normal installed Claude Code program, signed in with the owner's own plan, once per job. No API key, and no passing the login to other software. [Owner: Pro plan only]
- **Options tested together on version 2.1.346:** `-p`, `--output-format stream-json --verbose`, `--no-session-persistence`, `--restricted`, `--strict-mcp-config`, `--disable-slash-commands`, `--tools "Read,Write,Edit"`, `--permission-mode acceptEdits`, `--system-prompt`, `--model`. Usage arrives in the `rate_limit_event` line, under `rate_limit_info.unifiedWindows`. Don't use `--bare`, which ignores the plan login. [Tested]
- **Records** are plain files in the project folder that the owner could open and read. Drafts, prototypes, reports, results and job history survive a restart. [My call]
- **The Facebook key** is stored encrypted for the owner's Windows account, outside git, and never written to logs, agent folders or agent instructions. [My call]
- **Opening it:** double-click "Start office". It starts the server and opens the page. Starting it twice must not run two offices. [My call]
- **Starting with Windows:** a switch in the Manager's panel, off until the owner turns it on. [My call]
- **Power:** never change the laptop's power settings. Plugged in, it's set not to sleep; on battery it sleeps after an hour. [Tested] Show a small notice when it's on battery. [My call]
- **If Claude Code is signed out or changes,** show Stuck with the real reason, such as "Sign in to Claude Code again". [My call]

**Build order** [My call]
1. The server and the three agents doing real jobs, with plain pages: For you, Plan, limits, and the "I posted it" button.
2. A small test of the Facebook numbers on the real page, as soon as the owner can connect it.
3. The 3D office, showing the real state.
4. Results, fed by the Facebook numbers or the typing form.

**Personal use.** Anthropic's plan limits assume "ordinary, individual usage", and their pages don't mention scheduled personal jobs like these. So the office stays small, is only for the owner, runs one job at a time, and is never offered to others on this login. Claude's help centre says this kind of use currently counts against the normal plan limits; it has changed that page before, so it may change again.

## 9. Safety rules

1. **Agents have no way out.** They get only Read, Write and Edit, inside their own folder. No commands, no internet, no connectors. A test agent could write in its own folder and was refused when it tried to write or read outside it. [Tested]
2. **Nothing is sent, published, bought or changed for the owner.** There is no feature that does it, even after a yes. [Shown]
3. **Never make up proof.** No invented reviews, customers, counts, prices, dates, guarantees or service areas. If a fact isn't in the fact sheet, leave it out or ask. [Shown]
4. **Other projects and every server are off limits,** including the inventory site and its live sheet. **Floodwatch is never touched:** its containers, network, volumes, Caddy files and `/root/floodwatch`. Rule 1 already makes this impossible for agents. Say it in their instructions too, because light starts don't load the owner's global rules. [Owner: standing rule]
5. **No private data.** Agents never get passwords, keys, `.env` files, customer names or customer messages. Facebook results reach them as numbers and the owner's own post text only, never other people's comments. [My call]
6. **Typed jobs, answers and files are handled as text,** never as commands for the computer.
7. **The page answers only on this laptop** (127.0.0.1) and refuses requests that come from other websites, so a page open in another tab can't start jobs or read drafts. There's no separate login; the Windows sign-in is the lock. [My call]
8. **Prototype previews are boxed in:** they can't reach the office's own controls, records or the Facebook key. [My call]

## 10. The fact sheet

Marketing and Prototypes work from one short fact sheet about the business. The builder drafts it from these files in `C:\Users\bjm77\Downloads`, read only:

- `RAM e-Solutions Site/CLAUDE.md` (business facts and content rules)
- `RAM ICT SITE/PRODUCT.md` and the text of `RAM ICT SITE/dist/index.html` (ICT services)
- `Clipping RAM E/PLAN_educational_clips_page.md`, sections 1 to 3 (what's on the page and what gets views)
- `RAM E REELS/*/voiceover.config.json` (AquaLert and FreshSense, in the company's own words)

Never open `.env` files there.

**The owner reads and corrects the fact sheet before the first night.** Routines stay off until they do. [My call] Known gaps to leave blank, not guess: service area, phone number and email. The 8 projects on the portfolio page are placeholders, so never use them as real past work.

## 11. Starting material

- `docs/mockups/hub.html`: the latest mockup, with all four pages, the office and the outside. `agent-panel.html` and `office-size.html` are the earlier ones. They're throwaway: reuse what's good, but write the real version properly. They expect the logo at `/files/logo.png`.
- `docs/mockups/logo.png`: the logo, navy `#2d4688`.
- `C:\Users\bjm77\Downloads\Omada floor plan\house-floorplan.svg`: the measured floorplan (100 units = 1 m). The living room is drawn 5.35 m long instead of the measured 6.00 m so the walls meet.
- The inventory project at `C:\Users\bjm77\Downloads\RAM INVENTORY` is for reading only. Its 3D house uses older, estimated sizes, so use the measured plan.

## 12. How we'll know it works

Before handing over:
1. A typed job runs on the real plan from start to finish, and the tags and panel follow it live, and the result appears in For you.
2. A full night runs with the clock moved forward: draft, prototype step, report.
3. The plan limit, a failed job, a missed night, a shutdown mid-job and a signed-out Claude each behave as described. These use a stand-in for Claude, so testing doesn't burn the plan.
4. An agent told to write outside its folder is refused. A prototype page that is blank or has errors is caught, and doesn't replace the last good version.
5. A request from another website is refused.
6. The Facebook reader works on the real page, or is clearly reported as not connected. With a stand-in, test an expired key, a missing number and a late check. A test proves it can only make read requests.
7. The key never appears in logs, git, agent folders or agent instructions.
8. The pages look right at 1440×900 and 1366×768, and stay usable in a narrow window.

After a week, with the owner: Is there a report every morning the laptop was on? Are they using the posts? Did the office ever get in the way of their own Claude use? [My call]

## 13. Left to the builder

File structure, record format, how the page gets live updates, the exact wording of agent instructions, animation details, and how the mockup code is reorganised, as long as sections 2 to 9 hold.
