// Reads post numbers from Facebook. Plain code: no agent and no Claude tokens.
// It can only read. There is one way out, get() below, and it only sends GET to the addresses on the list.
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { No } from './no.js';
import { seal, unseal } from './secret.js';
import { newId } from './store.js';
import { addDays, dayOf } from './time.js';
import { CHECK_AFTER, titleOf } from './view.js';

const HOME = 'https://graph.facebook.com/v27.0/';
const ALLOWED = /^(me|me\/accounts|\d+\/video_reels|\d+\/posts|\d+\/video_insights|\d+_\d+\/insights)$/;
const HOUR = 36e5, DAY = 24 * HOUR;
const LOOK_BACK = 14 * DAY, KEEP = 90 * DAY, RECENT_REELS = 8;

const SAY = {
  expired: "Facebook doesn't accept that key. Copy the whole key and try again. A key that is a few hours old may have run out, so make a new one.",
  forbidden: 'That key is missing a permission. Make it again with all four permissions added.',
  gone: 'Facebook does not know that post.',
  busy: 'Facebook is busy right now. Try again in a few minutes.',
  offline: "Facebook didn't answer. Check the internet connection and try again.",
};
/** Facebook's own messages can repeat the key, so they are never kept, shown or logged. */
export class FacebookError extends Error { constructor(kind) { super(SAY[kind]); this.kind = kind; } }
const kindOf = (code) => (code === 190 || code === 102 ? 'expired' : code === 100 || code === 803 ? 'gone' : code === 10 || code === 3 || (code >= 200 && code < 300) ? 'forbidden' : 'busy');

// ---------- asking ----------
const REEL = { fb_reels_total_plays: 'plays', post_video_avg_time_watched: 'watch', post_video_followers: 'follows', post_video_social_actions: 'social', post_video_retention_graph: 'curve' };
const POST = { post_media_view: 'plays', post_activity_by_action_type: 'social' };
const amount = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

/** Who is still watching, from start to end, as parts of 1. */
function curveOf(v) {
  if (!v || typeof v !== 'object') return null;
  const points = Object.entries(v).map(([k, y]) => [Number(k), Number(y)]).filter(([k, y]) => Number.isFinite(k) && Number.isFinite(y)).sort((a, b) => a[0] - b[0]).map(([, y]) => y);
  if (points.length < 2) return null;
  const scale = Math.max(...points) > 2 ? 100 : 1; // some answers count to 100
  return points.map((y) => Math.round(y / scale * 1000) / 1000);
}
function tidy(found) {
  const social = found.social && typeof found.social === 'object' ? Object.fromEntries(Object.entries(found.social).map(([k, v]) => [k.toLowerCase(), amount(v)])) : null;
  const watch = amount(found.watch);
  // When Facebook lists comments and shares at all, one that isn't listed is a real 0.
  const part = (name) => (social && Object.keys(social).length ? social[name] ?? null : null);
  return { plays: amount(found.plays), watch: watch === null ? null : Math.round(watch / 100) / 10, follows: amount(found.follows), shares: part('share'), comments: part('comment'), curve: curveOf(found.curve) };
}

/** @param key the key to read with @param page the page's id */
export function createFacebook({ fetch = globalThis.fetch, key, page }) {
  const retired = new Set(); // numbers Facebook no longer has

  async function get(what, query = {}) {
    if (!ALLOWED.test(what)) throw new Error('That Facebook address is not allowed');
    let body;
    try {
      const r = await fetch(`${HOME}${what}?${new URLSearchParams(query)}`, { method: 'GET', redirect: 'error', headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(30e3) });
      body = await r.json();
    } catch { throw new FacebookError('offline'); }
    if (body?.error) throw new FacebookError(kindOf(body.error.code));
    return body ?? {};
  }

  async function numbers(what, names) {
    const ask = async (metrics) => Object.fromEntries(((await get(what, { metric: metrics.join(','), period: 'lifetime' })).data ?? []).map((m) => [names[m.name], m.values?.[0]?.value]));
    const metrics = Object.keys(names).filter((m) => !retired.has(m));
    try { return tidy(await ask(metrics)); } catch (e) { if (e.kind !== 'gone') throw e; }
    // One number that Facebook retired makes the whole question fail, so ask one at a time.
    const found = {}, missing = [];
    for (const m of metrics) try { Object.assign(found, await ask([m])); } catch (e) { if (e.kind !== 'gone') throw e; missing.push(m); }
    if (missing.length === metrics.length) throw new FacebookError('gone');
    for (const m of missing) retired.add(m);
    return tidy(found);
  }

  return {
    /** The pages this key can read: [{ id, name, key }]. */
    async whoAmI() {
      try { return ((await get('me/accounts', { fields: 'id,name,access_token', limit: 50 })).data ?? []).map((p) => ({ id: String(p.id), name: p.name, key: p.access_token })); } catch (e) { if (e.kind !== 'gone') throw e; }
      const me = await get('me', { fields: 'id,name' }); // a page's own key has no list of pages
      return [{ id: String(me.id), name: me.name, key }];
    },
    /** The newest reels and posts, without counting a reel again when it is also in the feed. */
    async posts() {
      const reels = ((await get(`${page}/video_reels`, { fields: 'id,description,created_time,length,permalink_url', limit: 50 })).data ?? []).filter((r) => r.created_time)
        .map((r) => ({ id: String(r.id), kind: 'reel', text: r.description ?? '', at: new Date(r.created_time), length: amount(r.length), shares: null }));
      const posts = ((await get(`${page}/posts`, { fields: 'id,message,created_time,permalink_url,shares', limit: 50 })).data ?? []).filter((p) => p.created_time)
        .map((p) => ({ id: String(p.id), kind: 'post', text: p.message ?? '', at: new Date(p.created_time), length: null, shares: amount(p.shares?.count), link: p.permalink_url ?? '' }))
        .filter((p) => !reels.some((r) => p.link.split(/[/?=&_]/).includes(r.id) || (p.text && p.text === r.text && Math.abs(p.at - r.at) < 10 * 60e3)));
      return [...reels, ...posts].sort((a, b) => b.at - a.at);
    },
    reelNumbers: (id) => numbers(`${id}/video_insights`, REEL),
    postNumbers: (id) => numbers(`${id}/insights`, POST),
  };
}

// ---------- which draft is this? ----------
const wordsOf = (text) => (text ?? '').normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
function alike(post, draft) {
  const left = new Map(); for (const w of draft) left.set(w, (left.get(w) ?? 0) + 1);
  let both = 0; for (const w of post) if (left.get(w)) { left.set(w, left.get(w) - 1); both++; }
  return { score: 2 * both / (post.length + draft.length), whole: draft.length >= 8 && both / draft.length >= 0.95 };
}
/** @returns {{draftId: string, sure: boolean} | null} */
export function matchPost(text, drafts) {
  const post = wordsOf(text); if (!post.length) return null;
  const close = drafts.map((d) => { const words = wordsOf(d.text); if (!words.length) return null; const { score, whole } = alike(post, words); return { draftId: d.id, score: whole ? Math.max(score, 0.9) : score }; }).filter((m) => m && m.score >= 0.45).sort((a, b) => b.score - a.score);
  if (!close.length) return null;
  const [best, second] = close;
  return { draftId: best.draftId, sure: best.score >= 0.8 && !(second && best.score - second.score < 0.1) };
}

// ---------- collecting ----------
function link(d, post, draftId) {
  const draft = d.drafts.find((x) => x.id === draftId);
  post.draftId = draftId; Object.assign(draft, { state: 'posted', postedOn: dayOf(new Date(post.at)), postId: post.id });
  d.facebook.unsure = d.facebook.unsure.filter((u) => u.postId !== post.id && u.draftId !== draftId);
  const result = d.results.find((r) => r.postId === post.id);
  if (result) Object.assign(result, { draftId, title: draft.title });
  else if (d.results.some((r) => r.draftId === draftId)) post.checked = true; // the owner already typed the numbers
}
/** The owner says whether an unsure post is the draft. Used by the action on the page. */
export function settle(d, postId, same) {
  const asked = d.facebook.unsure.find((u) => u.postId === postId), post = d.facebook.posts.find((p) => p.id === postId);
  d.facebook.unsure = d.facebook.unsure.filter((u) => u !== asked);
  if (same) link(d, post, asked.draftId); else post.not.push(asked.draftId);
}

/** One look at the page: finds new posts, checks the ones that are three days old. Safe to repeat. */
export async function collect({ store, facebook, now }) {
  const { data } = store; if (data.facebook.state !== 'on') return;
  try {
    const listed = await facebook.posts();
    store.update((d) => {
      const fb = d.facebook, waiting = d.drafts.filter((x) => x.state === 'posted' && !x.postId).map((x) => +new Date(addDays(x.postedOn, -1)));
      const since = Math.min(+now - LOOK_BACK, fb.checkedAt ? +new Date(fb.checkedAt) - DAY : Infinity, ...waiting);
      for (const p of listed) if (+p.at >= since && p.at <= now && !fb.posts.some((x) => x.id === p.id)) fb.posts.push({ id: p.id, kind: p.kind, text: p.text.slice(0, 4000), at: p.at.toISOString(), length: p.length, draftId: null, not: [], checked: false });
      fb.posts = fb.posts.filter((p) => !p.checked || +now - new Date(p.at) < KEEP).sort((a, b) => new Date(a.at) - new Date(b.at));
      for (const p of fb.posts) {
        if (p.draftId || fb.unsure.some((u) => u.postId === p.id)) continue;
        const m = matchPost(p.text, d.drafts.filter((x) => (x.state === 'ready' || x.state === 'posted') && !x.postId && !p.not.includes(x.id)));
        if (m?.sure) link(d, p, m.draftId); else if (m) fb.unsure.push({ postId: p.id, text: p.text, postedOn: dayOf(new Date(p.at)), draftId: m.draftId });
      }
    });

    for (const { id, kind, length } of data.facebook.posts.filter((p) => !p.checked && +now - new Date(p.at) >= CHECK_AFTER * DAY)) {
      let found = null;
      try { found = await (kind === 'reel' ? facebook.reelNumbers(id) : facebook.postNumbers(id)); } catch (e) { if (e.kind !== 'gone') throw e; } // it was deleted
      store.update((d) => {
        const p = d.facebook.posts.find((x) => x.id === id), draft = d.drafts.find((x) => x.id === p.draftId);
        if (!p || p.checked) return;
        p.checked = true;
        if (d.results.some((r) => r.postId === id || (draft && r.draftId === draft.id))) return;
        const numbers = found && { ...found, shares: found.shares ?? listed.find((x) => x.id === id)?.shares ?? null, length };
        if (numbers || draft) d.results.push({ id: newId('result'), draftId: draft?.id ?? null, postId: id, title: draft?.title ?? titleOf(p), postedOn: dayOf(new Date(p.at)), checkedOn: dayOf(now), source: 'facebook', numbers, note: null, noNumbers: !numbers });
      });
    }

    if (data.reels.source !== 'facebook' || data.reels.asOf !== dayOf(now)) {
      const items = [];
      for (const r of listed.filter((p) => p.kind === 'reel').slice(0, RECENT_REELS)) try { const { plays } = await facebook.reelNumbers(r.id); if (plays !== null) items.push({ title: titleOf(r), plays }); } catch (e) { if (e.kind !== 'gone') throw e; }
      if (items.length) store.update((d) => { d.reels = { asOf: dayOf(now), source: 'facebook', items: items.sort((a, b) => b.plays - a.plays), range: null }; });
    }
    store.update((d) => { d.facebook.checkedAt = now.toISOString(); });
  } catch (e) {
    if (!(e instanceof FacebookError)) throw e;
    if (e.kind === 'expired' || e.kind === 'forbidden') store.update((d) => { Object.assign(d.facebook, { state: 'expired', why: e.kind === 'expired' ? 'The key ran out, or Facebook cancelled it.' : "The key is missing a permission, or the person who made it can't see the page's numbers anymore." }); });
    // busy or offline: the next look tries again
  }
}

// ---------- connecting ----------
/** The owner's side: connect, confirm, disconnect, and a look at the page every half hour. */
export function connection({ store, fetch = globalThis.fetch, now = () => new Date(), every = HOUR / 2 }) {
  const file = path.join(store.dir, 'facebook.key');
  let timer = null, looking = null;
  const clean = (p) => ({ id: p.id, name: p.name });
  const keep = async (value) => writeFileSync(file, await seal(value));
  const key = async () => (existsSync(file) ? unseal(readFileSync(file, 'utf8')) : null);
  const pages = async (k) => { try { return await createFacebook({ fetch, key: k }).whoAmI(); } catch (e) { if (e instanceof FacebookError) throw new No(e.message); throw e; } };

  async function once() {
    if (store.data.facebook.state !== 'on') return;
    let k = null; try { k = await key(); } catch { /* sealed on another account or computer */ }
    if (!k) return store.update((d) => { Object.assign(d.facebook, { state: 'expired', why: "This Windows account can't open the saved key." }); });
    await collect({ store, facebook: createFacebook({ fetch, key: k, page: store.data.facebook.page.id }), now: now() });
  }
  const look = () => { looking ??= once().catch((e) => console.error('Reading Facebook failed:', e.message)).finally(() => { looking = null; }); return looking; };

  return {
    look, idle: async () => { await looking; },
    start() { look(); timer = setInterval(look, every); },
    async stop() { clearInterval(timer); await looking; },
    actions: {
      async 'facebook.connect'(_, { key: pasted }) {
        const k = typeof pasted === 'string' ? pasted.trim() : '';
        if (!/^[\w|.-]{30,2000}$/.test(k)) throw new No("That doesn't look like a key. It's one long line of letters and numbers, usually starting with EAA.");
        const found = await pages(k);
        if (!found.length) throw new No("That key can't see any page. Make it again, and tick your page when Facebook asks which pages to allow.");
        await keep(k);
        const ours = (p) => (/\bram\b/i.test(p.name) ? 0 : 1);
        store.update((d) => { Object.assign(d.facebook, { state: 'confirm', pages: found.map(clean).sort((a, b) => ours(a) - ours(b)), why: null }); });
      },
      async 'facebook.confirm'(_, { id }) {
        if (store.data.facebook.state !== 'confirm') throw new No('You already answered this one.');
        const k = await key().catch(() => null); if (!k) throw new No("The key isn't there anymore. Paste it again.");
        const page = (await pages(k)).find((p) => p.id === id); if (!page) throw new No("That key can't see this page. Paste a new key.");
        await keep(page.key); // only this page's own key is kept from here on
        store.update((d) => {
          const fb = d.facebook; if (fb.page && fb.page.id !== id) Object.assign(fb, { posts: [], unsure: [], checkedAt: null });
          Object.assign(fb, { state: 'on', page: clean(page), pages: [], why: null });
        });
        look();
      },
      async 'facebook.disconnect'() {
        rmSync(file, { force: true });
        store.update((d) => { Object.assign(d.facebook, { state: 'off', pages: [], unsure: [], why: null }); });
      },
    },
  };
}
