# A living office on the real lot: design

Date: 13 December 2026. Status: approved by the owner on 19 December 2026 ("now apply that to our current office"). Built on the branch `living-office`, not merged into `main`.

Each point is marked by where it came from, as in the first design:
- **[Owner]** the owner said it or chose it.
- **[Shown]** it's in the preview the owner has seen.
- **[My call]** decided by Claude. The owner can overrule it.

This changes two things in `2026-12-12-agent-office-design.md`: "The office" in section 3, and "agents talking to each other" under "Not in this version". Everything else there still holds, including the name tag states and the safety rules.

The reference for how it looks and moves is `docs/mockups/living-office/office-preview.html` (double-click it). Its code is beside it. Like the other mockups it's throwaway: reuse what's good, but write the real version properly.

## 1. What and why

The people in the 3D office should act like people: walk anywhere, do things, talk to each other and to themselves. The surroundings should be the owner's real lot, with the parts that aren't finished yet shown finished. **[Owner]**

## 2. Goals, non-goals and what would make it a failure

**Goals**
1. The Office page looks and moves like the preview. **[Owner]**
2. Name tags still show only real state. **[My call, kept from the first design]**
3. The other pages, the jobs and the records work as before. **[My call]**

**Not in this version** **[My call]**
- New agents, sound, or talk written by Claude.
- Changing the place from inside the page.
- The hoop frame with ducks from the photos.

**It has failed if**
- An agent looks busy when no real work is running.
- A speech bubble says work was done, or gives a customer, price or number.
- Name tags get covered or hard to read.
- The office makes the laptop noticeably slow.
- The page stops working on a laptop that can't draw 3D.

## 3. The place

- The house stays as built from the measured floorplan, stretched 1.6 times. **[Owner, earlier]**
- The made-up surroundings go: basketball court and players, sari-sari store, the old street. In their place is the real lot: railing fence and sliding gate, covered walk with its work table, back patio, solar panel, bananas and garden beds, the round table under the big tree, motorcycles, the second house, rice fields around, and the farm road. **[Shown]**
- The second house is the middle house in Sir Robert's 3D plan (`land plano.stl`, 19 December 2026). **[Owner]** One big roof that slopes down to the east and hangs over the front and the east side; a roof deck on the west half with a wooden railing, a slatted shade and an open stair up the west wall; a covered porch with a slatted screen, a column and three low steps; glass doors at the front. It replaces the old gable house completely. **[Owner]**
- A small raised L-shaped fish pond in front of the office. **[Owner]** It stays and moves with the office. The square pond to the right of the second house is gone: trees stand there now, as in the plan. **[Owner]**
- **The lot is the plan's.** **[Owner, 19 December 2026]** Its walls are the plan's inner faces, 49.5 m by 18 m, with the five-metre gate in the south wall where the plan has it. The one exception is the west wall, which is 2.6 m further out than the plan's, so the lot is 52.1 m wide. **[Owner, 19 December 2026]** The office house keeps our size (9.65 by 11.2 m, the measured plan times 1.6) and stands in the plan's left-house spot, nudged so it clears the west wall and the pool. Everything else that belongs to the office (the L pond, the plant box with its sprinklers, the motorcycles, the round table, the string lights, the covered back patio) moved with it and was nudged where it met a wall or the pool. The covered walk down the west side of the office, with its work table, stays: the plan's wall would leave only 0.6 m there, so the west wall moved out to make room. **[Owner]** The back patio keeps its roof, the solar panel stands beside the pool's back wall. **[My call]**
- **One conversion, in `lot.js`.** The plan's x is east and y is north, in metres. The lot's x is the plan's x minus 5.68, and the lot's z (south) is 10.2 minus the plan's y. Every plan number goes through those two lines, so the tests and the 3D agree.
- **From the plan, chosen by the owner:** the pool between the office and the second house (raised, 2 m walls, planters, alcove, four steps); the curved shed (2.9 m high, slatted ends, with a small hutch inside); the five big trees, the two tall flat ones, the small trees and the sapling grove where the plan has them; the hut at the back right; the sloping corrugated roof along the east wall; the round table with the umbrella in front of the second house, and the two paved strips in front of the shed; palms along the back wall. **[Owner]** The trees are drawn at 0.85 of the plan's height so they don't hide the office. **[My call]** The palm positions are spaced evenly along the back wall, not measured one by one. **[My call]**
- A plant box with sprinklers, one straight line along the front fence from the gate to the first corner **[Owner]**, on the second house's side **[Shown]**.
- No small house in the middle, no kitchen, no blue frame house. **[Owner]**
- A dog named Kal wanders around. **[Owner]** Light brown, floppy ears, red collar. **[My call: a guess at the real dog]**
- The four empty desks stay, with their tags. **[My call, kept from the first design]**

## 4. What the agents do

| Real state | What the character does |
|---|---|
| Working | Walks to the desk, then types or builds. Only this state shows typing or building. |
| Stuck, Next in line | At the desk, not typing and not talking. |
| Needs you, Report ready | Free to walk about by day and evening, like an off-duty agent, since the tag already says what it needs. From 10 PM to 6 AM in bed. **[Owner: yes to this, 19 December]** |
| Off duty or saving the plan, 6 AM to 10 PM | Lives: walks, sits at the table, feeds the fish, waters the garden, wipes a motorcycle, reads, stretches, chats. **[Shown]** |
| Off duty or saving the plan, 10 PM to 6 AM | Walks to bed and sleeps. **[Shown]** |

- Nobody walks through walls, furniture, water or the fence. Doors and the gate are the ways through. **[Shown]**
- When work arrives, the agent drops what it's doing, says a short line and walks to the desk. The tag says "Working on …" at once, because the job really has started. **[My call]**
- If the work ends before the agent sits down, it carries on with its own day. **[My call]**
- When the page opens, or comes back after being hidden, everyone is already where their state puts them. No replaying walks. **[My call]**

## 5. Talking

- The lines are written into the page, so talking costs nothing from the Claude plan. **[Shown]**
- They're Taglish, as in the preview. Tags, buttons and menus stay plain English. **[My call]** `CLAUDE.md` says text on screen is plain English, so it gets this one exception.
- Small talk only. Nothing about work done, customers, prices or numbers. The one preview line with a page number is reworded. **[My call]**
- Bubbles show only for people in view, and never cover a name tag. **[Shown]**

## 6. Looking around

- It opens on the whole place. Drag to turn, scroll to zoom. **[Shown]**
- Clicking an agent or its tag opens its panel, and the view follows the agent as it walks. "See the whole office" goes back. **[My call]**
- One new button: "Put the roof on" / "Take the roof off". **[Shown]**
- The preview's Day, Evening, Night and pretend-job buttons don't come across. The light follows the laptop's clock: day 6 AM to 6 PM, evening 6 to 10 PM, night 10 PM to 6 AM. **[My call]**
- Kal has a tag saying "Dog". Clicking it follows Kal, and opens no panel. The guard walks by the gate and has no tag. **[My call]**
- If Windows is set to reduce motion: people stand or sit where their state puts them, with no walking and no bubbles. **[My call]**

## 7. Rules that don't change

- Animation uses no Claude tokens, draws about 30 pictures a second at most, and stops when the tab is hidden or another page is open.
- A laptop that can't draw 3D gets the plain list of agents.
- No packages and no build step.
- The preview's files are never used by the running office, and nothing is put online.

## 8. How we'll know it works

Tests are written first. Before handing over:
1. Every place people go can be reached on foot, and no walk crosses anything solid.
2. A job that arrives while an agent is anywhere (walking, seated, in bed) gets it to its desk.
3. No agent types or builds unless its state is Working, and none at a desk is talking.
4. No speech line has a number or a money sign.
5. The tags match the records, and the empty desks keep theirs.
6. It stops drawing on other pages, and the plain list still works without 3D.
7. It looks right at 1440×900, 1366×768 and a narrow window.

The old test that expects an off-duty agent on the basketball court is rewritten.

**Left to the builder:** how the files are split, the names inside the code, exact positions (take them from the preview) and animation details.

It's built on a new branch from `build`, and isn't merged without the owner's yes.

## 9. Decided

An agent that is only waiting for the owner may walk about. The owner agreed when they told Claude to apply this design. A Stuck agent, and one that is next in line, stay at the desk.

## 10. Finishing touches to the 3D (asked for on 2026-12-19: "1 to 7")

All of this is drawn on the laptop and costs no Claude tokens. None of it shows a real number or sign: no house numbers, no invented signs.

1. **Sky and light.** A gradient sky and haze that matches the office clock (day, evening, night, with stars at night). The sun moves across the sky with the hour, warm in the morning and evening. Lamps and string lights glow at night.
2. **Water.** The ponds and the pool ripple, and the pool has tile lines. It stands still when the laptop asks for less motion.
3. **Less clutter.** The grey tags on empty desks show as a small dot, and open into words when you point at them or tab to them. The words stay in the page for screen readers.
4. **Trees and plants.** The five big trees differ in size, shape and green. Crowns of trees, palms and banana plants sway a little in the wind.
5. **People and Kal.** The little people have ears, a nose, brows (they rise when someone talks), a neck, a collar, cuffs, a belt, a pocket, a badge on a strap, and shoes with soles. Kal has a muzzle, floppy ears that move when he walks, a tongue when he runs, a saddle patch, a pale tail tip and toe pads.
6. **Surfaces.** A faint grain on the lawn, ridges on the second house's roofs and the east lean-to, clay tiles on the hut, and a gutter on the second house.
7. **Life around the lot.** Birds by day and evening, butterflies by day, soft cloud shadows drifting over the ground, two workers walking the rice rows, and a tricycle on the farm road now and then. All of it rests at night.

Not asked for, so not built: a quality switch (Low, Normal, High).
