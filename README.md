# RAM Agent Office

Three Claude agents that work for RAM e-Solutions on this laptop, shown in a 3D model of the real workplace.

- **Marketing** drafts one Facebook post a night, around 1:00 AM.
- **Prototypes** builds small web pages, one step a night, around 2:00 AM.
- **The Manager** writes a short report around 6:00 AM, and passes on jobs you type.

Nothing is posted, sent or bought for you. Every draft waits for your yes, and you post it yourself.

## Opening it

Double-click **Start office**. A small window opens, then the page. Keep the small window open: closing it closes the office. Double-clicking again only opens the page.

To have it open by itself, click the Manager and switch on "Open the office with Windows".

The laptop has to be on for night work. If it was off or asleep, the missed work runs once when the office is open again.

## The first time

1. Read and correct the fact sheet (For you shows it first). Marketing and Prototypes use only what is written there. Night work starts after you press the button under it.
2. If you want post numbers to come in by themselves, connect Facebook from the Results page. It shows the steps. You need to be an admin of the page. Until then, you can type the numbers in.

## Your Claude plan

The office uses your own Claude login, one job at a time. It starts no new job once 60% of the 5-hour limit or 80% of the weekly limit is used. You can change both, and the number of jobs each night, in the Manager's panel.

If a job says "Sign in to Claude Code again", open Claude Code, sign in, then press Try again.

## Where things are kept

Everything is in the `data` folder here, as plain files you can open: drafts, reports, results, the fact sheet and the finished pages. To keep a copy, close the office and copy that folder. The Facebook key is in there too, locked so that only your Windows account on this laptop can read it.

To start over with nothing, close the office and delete the `data` folder.

## For whoever works on the code

Node.js 22 or newer. No packages and no build step.

    npm start     opens the office
    npm test      runs every test (about 2 minutes, needs Chrome or Edge)

To try things without touching the real records:

    OFFICE_HOME   a folder for the records
    OFFICE_PORT   another port (previews use the next one)
    OFFICE_CLOCK  a moved clock, like "2026-12-14 00:59"

The design is in `docs/superpowers/specs`, and the rules are in `CLAUDE.md`.
