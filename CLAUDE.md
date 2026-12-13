# RAM Agent Office

A small local program: a Node.js server (`server/`), a plain JavaScript page with Three.js (`public/`), and starting records (`starter/`). The design, and the reasons behind it, are in `docs/superpowers/specs/2026-12-12-agent-office-design.md`. When this file and the design disagree, the design wins.

## Rules that must hold

- **Only this laptop.** The server listens on 127.0.0.1 and refuses requests from other websites. Never put it online or offer it to others on this login.
- **Only the owner's Pro plan.** Jobs run the installed Claude Code. Never add an API key, never use `--bare`, and keep stripping `ANTHROPIC_*` and `CLAUDE*` from its environment (`server/claude.js`).
- **Agents have no way out.** At most Read, Write and Edit, inside their own job folder. No commands, internet or connectors.
- **Nothing is posted, sent, published or changed for the owner.** Facebook requests are GET only, to the fixed list in `server/facebook.js`.
- **Never make up proof:** no invented reviews, customers, counts, prices or service areas. Never show an example or estimated number as real. A missing number is `null` and shows as "not available", never 0.
- **The Facebook key** lives only in `data/facebook.key`, locked to this Windows account. Never log it, commit it, or let it near an agent. That includes Facebook's own error text, which can repeat it.
- **Floodwatch, every server and every other project are off limits.** The inventory project may be read, never changed. Never open `.env` files.
- **One job at a time,** 20 minutes at most, one retry, then Stuck with a plain reason. No job starts at or over the limits in the Manager's panel.
- Don't touch `data/`. It's the owner's real work.

## How it fits together

- `server/main.js` starts everything. The page's port is also the lock that stops two offices running.
- `server/office.js` is the line of jobs and the nightly clock. `marketing.js`, `prototypes.js` and `manager.js` say what each agent does in a job. `claude.js` runs Claude once per job.
- `server/store.js` keeps the records as plain JSON. Change them only through `store.update()`.
- `server/actions.js` is everything the owner can press. `server/view.js` turns the records into what the page shows.
- `server/browser.js` and `pagecheck.js` open a prototype in a hidden browser before it replaces the last good version. `preview.js` serves prototypes from another port, so they can't reach the office.
- `server/windows.js` is the "Open with Windows" file. `server/secret.js` locks the Facebook key.
- `public/js/app.js` runs the page, `pages.js` and `panel.js` are the screens, `office/` is the 3D.

## Working on it

- No npm packages and no build step.
- Write the failing test first. `npm test` runs everything, and uses a stand-in for Claude, so it never spends the plan. Tests that draw the 3D office are slow without a graphics chip, so only use `{ three: true }` where the test is about it.
- Try things on throwaway records with `OFFICE_HOME`, `OFFICE_PORT` and `OFFICE_CLOCK`. Real jobs use the owner's plan, so check the limits first.
- Text on screen is plain English for a busy owner who isn't technical. Posts are Taglish.
- Look at the page at 1440×900, 1366×768 and a narrow window before calling a change done.
- Meta renames and retires numbers often. Check the names in `server/facebook.js` against Meta's documentation when a number goes missing.
