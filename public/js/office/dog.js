// Kal, the dog: trots about the lot, sniffs, sits, naps, and goes to see people.
import { PET } from './talk.js';

const between = (a, b) => a + Math.random() * (b - a), pick = (list) => list[Math.floor(Math.random() * list.length)];
const turn = (d) => Math.atan2(Math.sin(d), Math.cos(d));

export function createDog({ way, height, people, area: [X0, Z0, X1, Z1], bed, x, z }) {
  const d = { id: 'kal', x, z, y: height(x, z), rot: 0, stride: 0, moving: false, doing: 'sit', saying: null, run: false };
  let mode = 'day', path = null, i = 0, wait = 1.5, friend = null, snore = 0;
  const say = (who, text) => { who.saying = { text, self: true, left: 1.1 + text.length * 0.055 }; };
  function go(tx, tz) { const p = way.find(d.x, d.z, tx, tz); if (!p || p.length < 2) return false; path = p; i = 1; d.moving = true; d.doing = 'walk'; return true; }
  function choose() {
    d.run = Math.random() < 0.22;
    const free = people.filter((p) => p.want === 'free' && !p.asleep);
    if (free.length && Math.random() < 0.28) { friend = pick(free); if (go(friend.x, friend.z)) return; friend = null; }
    for (let n = 0; n < 30; n++) { const tx = between(X0, X1), tz = between(Z0, Z1); if (way.open(tx, tz) && go(tx, tz)) return; }
    wait = 2;
  }
  function arrive() {
    d.moving = false; path = null;
    if (mode === 'night') { d.doing = 'sleep'; wait = 1e9; friend = null; return; }
    if (friend && Math.hypot(friend.x - d.x, friend.z - d.z) < 1.5) {
      d.doing = 'sit'; d.rot = Math.atan2(friend.x - d.x, friend.z - d.z); wait = between(4, 8);
      if (!friend.saying && !friend.chat && friend.want === 'free' && !friend.asleep) say(friend, pick(PET)); say(d, 'Aw! Aw!');
    } else {
      const r = Math.random(); d.doing = r < 0.35 ? 'sniff' : r < 0.62 ? 'sit' : r < 0.82 ? 'lie' : 'stand';
      wait = d.doing === 'lie' ? between(8, 15) : between(2.5, 6); if (Math.random() < 0.18) say(d, 'Aw!');
    }
    friend = null;
  }
  d.step = (dt, now) => {
    if (now !== mode) { const was = mode; mode = now; if (mode === 'night') { friend = null; d.run = false; if (!go(...bed)) arrive(); } else if (was === 'night') { d.doing = 'stand'; wait = 1; path = null; d.moving = false; } }
    if (d.saying && (d.saying.left -= dt) <= 0) d.saying = null;
    if (path) {
      const speed = d.run ? 2.7 : 1.15, [tx, tz] = path[i], far = Math.hypot(tx - d.x, tz - d.z), step = speed * dt;
      if (far <= step) { d.x = tx; d.z = tz; if (++i >= path.length) arrive(); }
      else { d.x += (tx - d.x) / far * step; d.z += (tz - d.z) / far * step; d.stride += step; d.rot += turn(Math.atan2(tx - d.x, tz - d.z) - d.rot) * (1 - Math.exp(-dt * 10)); }
    } else if (mode === 'night') { if ((snore -= dt) < 0) { snore = between(9, 18); say(d, 'Zzz...'); } }
    else if ((wait -= dt) <= 0) choose();
    d.y += (height(d.x, d.z) - d.y) * (1 - Math.exp(-dt * 14));
  };
  return d;
}
