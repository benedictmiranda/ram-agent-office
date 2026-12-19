// What everyone does: pick something, walk there, do it for a while, meet people, talk, mumble.
import { BED, CALLED, CHATS, EVENING, GUARD, HELLO, SOLO, TABLE } from './talk.js';

const between = (a, b) => a + Math.random() * (b - a), pick = (list) => list[Math.floor(Math.random() * list.length)];
const bags = new Map(); // goes through a whole list in a random order before it repeats anything
const draw = (list) => { let bag = bags.get(list); if (!bag?.length) bags.set(list, bag = [...list].sort(() => Math.random() - 0.5)); return bag.pop(); };
const SUNNY = /\b(araw|init|naiinitan|ilaw ngayon|langit|panahon|painting)\b/i;
const turn = (d) => Math.atan2(Math.sin(d), Math.cos(d));

/** @param spots the places they can go: { x, z, rot, kind, doing, from?, y?, sitting? } */
export function createLife({ agents, guard, spots, way, height }) {
  const everyone = [...agents, guard], chats = []; let mode = 'day';
  const fresh = (list) => { let line = draw(list); for (let i = 0; i < 40 && mode !== 'day' && SUNNY.test(JSON.stringify(line)); i++) line = draw(list); return line; }; // no sunshine talk in the dark
  const alone = (a, kind) => fresh(mode === 'evening' && a.y < -0.3 && Math.random() < 0.35 ? EVENING : SOLO[kind]);
  const note = { chats: 0, hellos: 0, solo: 0, visits: {}, together: 0 };
  const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), free = (a) => a.want === 'free' && !a.asleep && !a.chat && !a.busy && mode !== 'night';

  function say(a, text, self = false) { a.saying = { text, self, left: 1.1 + text.length * 0.055 }; if (self) note.solo++; }
  function begin(a, b, lines, after) { const c = { who: [a, b], lines, i: -1, pause: 0.25, after }; a.chat = b.chat = c; chats.push(c); note.chats++; return c; }
  function end(c, cut) { if (c.over) return; c.over = true; chats.splice(chats.indexOf(c), 1); for (const p of c.who) { p.chat = null; p.lookAt = null; p.tired = between(9, 20); if (cut) p.saying = null; } if (!cut) c.after?.(); }
  function startChat(a, b) {
    if (a === guard) [a, b] = [b, a];
    if (b === guard) return begin(a, b, fresh(GUARD));
    const list = CHATS.filter(([who]) => who === 'any' || who === a.id);
    let chat = fresh(CHATS); for (let i = 0; i < 40 && !list.includes(chat); i++) chat = fresh(CHATS);
    const [, lines, then] = chat;
    return begin(a, b, lines, then && (() => together(a, b, then)));
  }
  function together(a, b, kind) { // "Tara!" and then they really go there, if there's room for two
    const seats = spots.filter((s) => s.kind === kind && !s.by); if (seats.length < 2 || a.next || b.next) return;
    seats[0].by = a; seats[1].by = b; a.next = seats[0]; b.next = seats[1]; a.cut = b.cut = true; note.together++;
  }

  // ---------- one person, one step at a time ----------
  function* tick(a) { // every pause goes through here, so anyone can be stopped for a chat
    const dt = yield;
    if (a.chat && !a.listening) { a.listening = true; const was = a.moving; a.moving = false; while (a.chat) { const d = yield; face(a, a.chat?.who.find((p) => p !== a), d); } a.moving = was; a.listening = false; }
    return dt;
  }
  function face(a, b, dt) { if (!b) return; a.lookAt = b; if (!a.sitting) a.rot += turn(Math.atan2(b.x - a.x, b.z - a.z) - a.rot) * (1 - Math.exp(-dt * 6)); }
  function* wait(a, s) { while (s > 0 && !a.cut) s -= yield* tick(a); }
  function* slide(a, to, time) { // the last small step: onto a chair, into bed, or back out
    const was = [a.x, a.z, a.y, a.rot], d = turn(to.rot - a.rot); a.busy = true; a.sliding = true; a.slideTo = to;
    for (let t = 0; t < 1;) { t = Math.min(1, t + (yield) / time); const e = t * t * (3 - 2 * t); a.x = was[0] + (to.x - was[0]) * e; a.z = was[1] + (to.z - was[1]) * e; a.y = was[2] + (to.y - was[2]) * e; a.rot = was[3] + d * e; }
    a.busy = false; a.sliding = false; a.slideTo = null;
  }
  function* walk(a, x, z, { near = 0, after } = {}) {
    let path = way.find(a.x, a.z, x, z), i = 1; if (!path) { note.lost = (note.lost ?? 0) + 1; return false; }
    if (path.length > 1 && near === 0) path[path.length - 1] = way.open(x, z) ? [x, z] : path.at(-1);
    a.moving = true; let again = 0, hum = between(4, 14), lost = 0;
    while (i < path.length && !a.cut) {
      const dt = yield* tick(a); a.moving = true;
      if (after && (again += dt) > 0.7) { again = 0; if (gap(a, after) < near && way.clear(a.x, a.z, after.x, after.z)) break; const p = way.find(a.x, a.z, after.x, after.z); if (p) { path = p; i = 1; if (i >= path.length) break; } }
      const [tx, tz] = path[i], d = Math.hypot(tx - a.x, tz - a.z), step = a.pace * dt;
      if (d <= step) { a.x = tx; a.z = tz; i++; continue; }
      let dx = (tx - a.x) / d, dz = (tz - a.z) / d;
      const other = everyone.find((o) => o !== a && gap(a, o) < 0.62 && (o.x - a.x) * dx + (o.z - a.z) * dz > 0); // keep right when someone is in the way
      if (other) { const rx = dx - dz * 0.9, rz = dz + dx * 0.9, n = Math.hypot(rx, rz); if (way.open(a.x + rx / n * step, a.z + rz / n * step)) { dx = rx / n; dz = rz / n; } }
      if (!way.open(a.x + dx * step, a.z + dz * step) && way.open(a.x, a.z)) { const p = way.find(a.x, a.z, ...path.at(-1)); if (p && (lost = lost + 1) < 40) { path = p; i = 1; continue; } }
      a.rot += turn(Math.atan2(dx, dz) - a.rot) * (1 - Math.exp(-dt * 9));
      a.x += dx * step; a.z += dz * step; a.stride += step;
      if ((hum -= dt) < 0) { hum = between(14, 30); if (!a.saying && a.want === 'free' && Math.random() < 0.4) say(a, alone(a, 'walk'), true); }
    }
    a.moving = false; return !a.cut;
  }
  function* leave(a) { // get up from wherever they are
    const s = a.at; a.at = null; a.doing = 'stand'; a.asleep = false; if (a.bed) { a.bed.full.visible = false; a.bed.flat.visible = true; }
    if (s?.from) { a.sitting = false; yield* slide(a, { x: s.from[0], z: s.from[1], y: height(...s.from), rot: a.rot }, 0.45); }
    a.sitting = false; if (s) s.by = null;
  }
  function* goTo(a, s) {
    s.by = a;
    if (a.at === s) { a.sitting = !!s.sitting; return true; } // snapped here already
    if (!(yield* walk(a, ...(s.from ?? [s.x, s.z])))) { if (s.by === a) s.by = null; return false; }
    if (s.from) { a.at = s; yield* slide(a, { x: s.x, z: s.z, y: s.y ?? height(s.x, s.z), rot: s.rot }, 0.5); } else { a.at = s; const d = turn(s.rot - a.rot), from = a.rot; for (let t = 0; t < 1;) { t = Math.min(1, t + (yield) * 3); a.rot = from + d * t; } }
    a.sitting = !!s.sitting; return true;
  }
  function* busyWith(a, s) {
    a.doing = s.doing; a.since = 0; note.visits[s.kind] = (note.visits[s.kind] ?? 0) + 1;
    let left = between(9, 20), hum = between(1, 4), company = between(1, 2.5);
    while (left > 0 && !a.cut) {
      const dt = yield* tick(a); left -= dt; a.doing = s.doing; if (!a.sitting) a.rot += turn(s.rot - a.rot) * Math.min(1, dt * 4);
      const b = s.kind === 'table' && everyone.find((p) => p !== a && p.at?.kind === 'table' && free(p)); // two at the table will talk
      if (b && free(a) && (company -= dt) < 0 && a.lastTable !== b.at) { a.lastTable = b.at; b.lastTable = a.at; begin(a, b, fresh(TABLE)); left = Math.max(left, 4); }
      if ((hum -= dt) < 0 && !a.saying && !a.chat) { hum = between(8, 16); if (Math.random() < 0.6) say(a, alone(a, s.kind), true); }
    }
    a.lastTable = null;
  }
  function* live(a) {
    for (;;) {
      a.cut = false;
      if (a.want === 'bed') { yield* sleep(a); continue; }
      if (a.want === 'desk') { yield* work(a); continue; }
      let s = a.next; a.next = null;
      if (!s) {
        const r = Math.random(), others = everyone.filter((p) => p !== a && free(p) && gap(a, p) > 1.5);
        if (r < 0.34 && others.length && a.tired <= 0) { const b = pick(others); if (yield* walk(a, b.x, b.z, { near: 1.05, after: b })) if (free(a) && free(b) && gap(a, b) < 1.7) { startChat(a, b); yield* tick(a); } continue; }
        if (r < 0.44) { a.doing = pick(['phone', 'stretch', 'think']); a.since = 0; yield* wait(a, 0.6); if (!a.saying) say(a, fresh(SOLO[a.doing]), true); yield* wait(a, a.doing === 'stretch' ? 2.8 : between(5, 9)); a.doing = 'stand'; continue; }
        const open = spots.filter((p) => !p.by && !a.lately.includes(p.kind) && (mode === 'day' || p.kind !== 'solar')), total = open.reduce((n, p) => n + (a.likes[p.kind] ?? 1) / spots.filter((q) => q.kind === p.kind).length, 0);
        let roll = Math.random() * total; s = open.find((p) => (roll -= (a.likes[p.kind] ?? 1) / spots.filter((q) => q.kind === p.kind).length) <= 0) ?? pick(open); if (!s) { yield* wait(a, 1); continue; }
      }
      a.lately = [s.kind, ...a.lately].slice(0, 4);
      if (yield* goTo(a, s)) yield* busyWith(a, s);
      if (a.at) yield* leave(a); else if (s.by === a) s.by = null;
      a.doing = 'stand'; yield* wait(a, between(0.2, 1.2));
    }
  }
  function* settle(a, here) { // finish sitting down or standing up first, then get out of wherever they are, unless that's the place they want
    if (a.slideTo) yield* slide(a, a.slideTo, 0.3);
    if (a.at && a.at !== here) yield* leave(a);
  }
  function* work(a) { // at the desk for as long as they are told to be, typing only when there is a job
    yield* settle(a, a.desk);
    while (a.want === 'desk') {
      if (a.at !== a.desk && !(yield* goTo(a, a.desk))) { a.cut = false; yield; continue; }
      a.doing = a.typing ? a.desk.doing : 'idle';
      yield;
    }
    if (a.at) yield* leave(a);
  }
  function* sleep(a) { // into bed, and asleep until told to get up
    yield* settle(a, a.sleep);
    if (a.at !== a.sleep && !a.saying) say(a, fresh(BED), true);
    if (yield* goTo(a, a.sleep)) {
      a.asleep = true; a.doing = 'sleep'; a.bed.full.visible = true; a.bed.flat.visible = false;
      for (let z = between(1, 9); a.want === 'bed';) if ((z -= yield) < 0) { z = between(9, 18); say(a, 'Zzz...', true); }
      a.asleep = false;
    }
    if (a.at) yield* leave(a);
  }
  function* watch(a) { // the guard walks up and down by the gate
    for (;;) for (const [x, z, rot] of a.beat) {
      a.cut = false; yield* walk(a, x, z); a.doing = 'look'; a.guardRot = rot;
      for (let left = between(9, 18), hum = between(4, 12); left > 0;) { const dt = yield* tick(a); left -= dt; a.rot += turn(rot - a.rot) * Math.min(1, dt * 4); if ((hum -= dt) < 0) { hum = between(30, 60); if (!a.saying && !a.chat && mode !== 'night') say(a, alone(a, 'guard'), true); } }
      a.doing = 'stand';
    }
  }

  for (const a of agents) { Object.assign(a, { doing: 'stand', want: 'free', typing: false, lately: [], tired: between(0, 2), stride: 0, waving: 0, y: height(a.x, a.z), run: live(a) }); a.run.next(); }
  Object.assign(guard, { doing: 'stand', want: 'free', tired: 5, stride: 0, waving: 0, y: height(guard.x, guard.z) }); guard.run = watch(guard); guard.run.next();

  { const [a, b] = agents; let first = 1.2; a.tired = b.tired = 3; note.open = (dt) => { if (first > 0 && (first -= dt) <= 0 && free(a) && free(b)) { const [, lines, then] = CHATS.find(([, l]) => l.at(-1) === 'Tara!'); begin(a, b, lines, () => together(a, b, then)); } }; } // it opens on a small scene: two of them decide to sit under the tree
  const met = new Map();
  function place(a, want) { // straight to the desk or the bed, with no walk and nothing left over from before
    if (a.chat) end(a.chat, true);
    for (const s of spots) if (s.by === a) s.by = null;
    if (a.at) a.at.by = null;
    Object.assign(a, { want, next: null, at: null, sitting: false, asleep: false, moving: false, listening: false, sliding: false, busy: false, slideTo: null, cut: false, doing: 'stand', saying: null });
    if (a.bed) { a.bed.full.visible = false; a.bed.flat.visible = true; }
    const s = want === 'desk' ? a.desk : want === 'bed' ? a.sleep : null;
    if (s) { s.by = a; Object.assign(a, { at: s, x: s.x, z: s.z, y: s.y ?? height(s.x, s.z), rot: s.rot, sitting: !!s.sitting }); }
    a.run = live(a); a.run.next();
  }
  function step(dt) {
    note.open(dt);
    for (const c of [...chats]) { // whose turn it is to talk
      const [a, b] = c.who; if (c.who.some((p) => p.saying)) continue;
      if ((c.pause -= dt) > 0) continue;
      if (++c.i >= c.lines.length) { end(c); continue; }
      say(c.i % 2 ? b : a, c.lines[c.i]); c.pause = 0.28;
    }
    for (const a of everyone) {
      a.tired -= dt; a.waving -= dt; a.since = (a.since ?? 0) + dt;
      if (a.saying && (a.saying.left -= dt) <= 0) a.saying = null;
      a.run.next(dt);
      if (!a.at && !a.sliding) a.y += (height(a.x, a.z) - a.y) * (1 - Math.exp(-dt * 14));
    }
    for (let i = 0; i < everyone.length; i++) for (let j = i + 1; j < everyone.length; j++) { // bumping into each other
      const a = everyone[i], b = everyone[j], key = i * 9 + j, near = gap(a, b) < 1.35; if (!near) { met.set(key, false); continue; }
      if (met.get(key) || !free(a) || !free(b) || !(a.moving || b.moving) || !way.clear(a.x, a.z, b.x, b.z)) continue;
      met.set(key, true); if (a.next || b.next) continue;
      if (a.tired <= 0 && b.tired <= 0 && Math.random() < 0.6) startChat(a, b);
      else if (!a.saying && !b.saying) { const w = a.moving ? a : b; w.waving = 1.1; say(w, fresh(HELLO)); note.hellos++; }
    }
  }
  return {
    step, everyone, note, chats,
    setMode(m) { mode = m; }, // only changes what they talk about
    /** What this person should be doing: 'free', 'desk' (typing only if `typing`) or 'bed'. `snap` puts them there at once. */
    set(a, want, typing = false, snap = false) {
      const changed = a.want !== want; a.typing = typing;
      if (snap) return place(a, want);
      if (!changed) return;
      if (want === 'desk' && typing && a.want === 'free' && !a.saying) say(a, fresh(CALLED), true);
      a.want = want; if (a.chat) end(a.chat, true);
      a.next = null; for (const s of spots) if (s.by === a && s !== a.at) s.by = null;
      a.cut = true;
    },
  };
}
