import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { act } from '../server/actions.js';
import { collect, connection, createFacebook, matchPost } from '../server/facebook.js';
import { buildView, forYou } from '../server/view.js';
import { PAGE_KEY, PASTED, fail, fakeFacebook } from './fake-facebook.js';
import { at, draft, testStore } from './helpers.js';

const now = at('2026-12-12 10:00'), ago = (hours) => new Date(+now - hours * 36e5).toISOString().replace('.000Z', '+0000');
const TEXT = 'Gabi na at tumataas ang tubig sa ilog. Paano mo malalaman kung kailan dapat lumikas? May sensor kaming nagbabantay, 24 oras.';
const reel = (id, hours, description = TEXT) => ({ id, description, created_time: ago(hours), length: 30.5, permalink_url: `/reel/${id}/` });
const NUMBERS = { fb_reels_total_plays: 2140, post_video_avg_time_watched: 7400, post_video_followers: 12, post_video_social_actions: { COMMENT: 4, SHARE: 9 }, post_video_retention_graph: { 0: 1, 1: 0.8, 10: 0.2, 2: 0.6 } };
const onPage = (change = () => {}) => testStore((d) => { Object.assign(d.facebook, { state: 'on', page: { id: '100', name: 'RAM e-Solutions' } }); change(d); });
const approved = (more = {}) => draft({ id: 'd1', title: 'AquaLert', text: TEXT, state: 'ready', ...more });
const run = (store, fb, time = now) => collect({ store, facebook: createFacebook({ fetch: fb.fetch, key: PAGE_KEY, page: '100' }), now: time });
const types = (store, time = now) => forYou(store.data, time).map((c) => c.type);

test('it only ever reads, only from the allowed addresses, with the key in a header', async () => {
  const fb = fakeFacebook({ reels: [reel('1', 80)], posts: [{ id: '100_5', message: 'Promo', created_time: ago(90), permalink_url: 'https://www.facebook.com/100/posts/5' }], numbers: { 1: NUMBERS, '100_5': { post_media_view: 300 } } });
  await run(onPage(), fb);
  await createFacebook({ fetch: fb.fetch, key: PASTED }).whoAmI();
  assert.ok(fb.asked.length > 5);
  for (const a of fb.asked) {
    assert.deepEqual([a.method, a.host, a.redirect, a.body], ['GET', 'graph.facebook.com', 'error', undefined]);
    assert.match(a.what, /^(me|me\/accounts|\d+\/video_reels|\d+\/posts|\d+\/video_insights|\d+_\d+\/insights)$/);
    assert.ok(!a.query.includes('EAA') && a.key.startsWith('EAA'));
  }
  assert.deepEqual(Object.keys(createFacebook({ fetch: fb.fetch, key: PASTED })).sort(), ['postNumbers', 'posts', 'reelNumbers', 'whoAmI']);
  await assert.rejects(createFacebook({ fetch: fb.fetch, key: PAGE_KEY, page: '100' }).reelNumbers('1/comments?x='), /not allowed/i);
});

test('a reel is checked once, three days after posting, and its numbers are kept', async () => {
  const store = onPage((d) => d.drafts.push(approved())), fb = fakeFacebook({ reels: [reel('1', 71)], numbers: { 1: NUMBERS } });
  await run(store, fb);
  assert.deepEqual([store.data.drafts[0].state, store.data.drafts[0].postId, store.data.results.length], ['posted', '1', 0]);
  assert.deepEqual(buildView(store, null, now).coming, [{ title: 'AquaLert', checkOn: '2026-12-12' }]);
  const later = new Date(+now + 2 * 36e5); await run(store, fb, later);
  const [r] = store.data.results;
  assert.deepEqual([r.draftId, r.postId, r.title, r.source, r.postedOn, r.checkedOn], ['d1', '1', 'AquaLert', 'facebook', '2026-12-09', '2026-12-12']);
  assert.deepEqual(r.numbers, { plays: 2140, watch: 7.4, follows: 12, shares: 9, comments: 4, curve: [1, 0.8, 0.6, 0.2], length: 30.5 });
  await run(store, fb, new Date(+later + 864e5)); assert.equal(store.data.results.length, 1);
  assert.deepEqual(buildView(store, null, later).coming, []);
});

test('a late check shows its real age', async () => {
  const store = onPage(), fb = fakeFacebook({ reels: [reel('1', 5 * 24 + 1)], numbers: { 1: NUMBERS } });
  await run(store, fb);
  const [r] = buildView(store, null, now).results; assert.equal(r.days, 5); assert.equal(r.draftId, null); assert.match(r.title, /^Gabi na at tumataas/);
});

test('a missing number is null, never 0, and a retired one does not spoil the rest', async () => {
  const store = onPage(), { post_video_followers: _, ...some } = NUMBERS, fb = fakeFacebook({ reels: [reel('1', 80)], numbers: { 1: some }, retired: ['post_video_retention_graph'] });
  await run(store, fb);
  assert.deepEqual(store.data.results[0].numbers, { plays: 2140, watch: 7.4, follows: null, shares: 9, comments: 4, curve: null, length: 30.5 });
});

test('a photo post gets the numbers it has, and a reel shared to the feed is not counted twice', async () => {
  const posts = [{ id: '100_5', message: 'Bagong CCTV sa palengke', created_time: ago(75), permalink_url: 'https://www.facebook.com/100/posts/5', shares: { count: 3 } }, { id: '100_1', message: TEXT, created_time: ago(80), permalink_url: 'https://www.facebook.com/reel/1/' }];
  const store = onPage(), fb = fakeFacebook({ reels: [reel('1', 80)], posts, numbers: { 1: NUMBERS, '100_5': { post_media_view: 310, post_activity_by_action_type: { comment: 2 } }, '100_1': {} } });
  await run(store, fb);
  assert.deepEqual(store.data.results.map((r) => r.postId).sort(), ['1', '100_5']);
  assert.deepEqual(store.data.results.find((r) => r.postId === '100_5').numbers, { plays: 310, watch: null, follows: null, shares: 3, comments: 2, curve: null, length: null });
});

test('a post is matched to its draft by the words', () => {
  const drafts = [approved(), approved({ id: 'd2', text: 'Mabagal ang Wi-Fi sa opisina? Subukan munang ilipat ang router sa gitna ng bahay, malayo sa pader at microwave.' })];
  assert.deepEqual(matchPost(TEXT, drafts), { draftId: 'd1', sure: true });
  assert.deepEqual(matchPost(`${TEXT.toUpperCase()} 🌊\n\n#AquaLert #RAM`, drafts), { draftId: 'd1', sure: true });
  assert.deepEqual(matchPost('Gabi na at tumataas ang tubig sa ilog. Handa ba kayo? May sensor kaming nagbabantay. Mag-message lang po sa amin para sa presyo at schedule.', drafts), { draftId: 'd1', sure: false });
  assert.equal(matchPost('Salamat sa lahat ng dumalo sa seminar kahapon!', drafts), null); assert.equal(matchPost('', drafts), null); assert.equal(matchPost(null, drafts), null);
  assert.equal(matchPost(TEXT, [approved({ id: 'a' }), approved({ id: 'b' })]).sure, false, 'two drafts with the same words');
});

test('a sure match marks the draft posted once, even after "I posted it" and typed numbers', async () => {
  const store = onPage((d) => d.drafts.push(approved({ state: 'posted', postedOn: '2026-12-08' }))), fb = fakeFacebook({ reels: [reel('1', 80)], numbers: { 1: NUMBERS } });
  assert.deepEqual(await act(store, 'result.type', { id: 'd1', plays: '2,100', watch: '', shares: '4', comments: '', follows: '' }, now), { ok: true });
  await run(store, fb);
  assert.deepEqual([store.data.drafts[0].postId, store.data.drafts[0].postedOn], ['1', '2026-12-09']);
  assert.equal(store.data.results.length, 1); assert.equal(store.data.results[0].source, 'typed');
});

test('an unsure match asks, and the answer is kept', async () => {
  const words = 'Gabi na at tumataas ang tubig sa ilog. Handa ba kayo? May sensor kaming nagbabantay. Mag-message lang po sa amin para sa presyo at schedule.';
  for (const same of [true, false]) {
    const store = onPage((d) => d.drafts.push(approved())), fb = fakeFacebook({ reels: [reel('1', 80, words)], numbers: { 1: NUMBERS } });
    await run(store, fb); await run(store, fb);
    assert.deepEqual(types(store), ['match']); assert.equal(store.data.results.length, 1);
    assert.deepEqual(await act(store, 'match.answer', { id: '1', same }, now), { ok: true });
    await run(store, fb);
    assert.deepEqual(types(store), []); assert.equal(store.data.drafts[0].state, same ? 'posted' : 'ready'); assert.equal(store.data.results[0].draftId, same ? 'd1' : null);
    assert.equal((await act(store, 'match.answer', { id: '1', same }, now)).ok, false);
  }
});

test('a post put up before the owner pressed yes is still found afterwards', async () => {
  const store = onPage((d) => d.drafts.push(approved({ state: 'waiting' }))), fb = fakeFacebook({ reels: [reel('1', 5)] });
  await run(store, fb); assert.equal(store.data.drafts[0].state, 'waiting');
  await act(store, 'draft.yes', { id: 'd1' }, now); await run(store, fb);
  assert.deepEqual([store.data.drafts[0].state, store.data.drafts[0].postId], ['posted', '1']);
});

test('a post the owner marked as posted but Facebook does not show asks for typed numbers', async () => {
  const store = onPage((d) => d.drafts.push(approved({ state: 'posted', postedOn: '2026-12-09' })));
  await run(store, fakeFacebook()); assert.deepEqual(types(store), ['numbers']);
  assert.deepEqual(await act(store, 'result.skip', { id: 'd1' }, now), { ok: true });
  assert.deepEqual(types(store), []); assert.deepEqual(buildView(store, null, now).results, []);
});

test('posts that never were a draft also show when their numbers come', async () => {
  const store = onPage(); await run(store, fakeFacebook({ reels: [reel('1', 5, 'Bagong gawa namin\nsa Talavera'), reel('2', 20, '')] }));
  assert.deepEqual(buildView(store, null, now).coming, [{ title: 'Reel with no text', checkOn: '2026-12-14' }, { title: 'Bagong gawa namin', checkOn: '2026-12-15' }]);
});

test('a deleted post stops being checked', async () => {
  const store = onPage((d) => d.drafts.push(approved())), fb = fakeFacebook({ reels: [reel('1', 80)] });
  await run(store, fb); const asked = fb.asked.length; fb.world.reels = [];
  await run(store, fb); assert.ok(!fb.asked.slice(asked).some((a) => a.what.includes('insights')));
  assert.deepEqual([types(store), buildView(store, null, now).coming, buildView(store, null, now).results], [[], [], []]);
});

test('an expired key asks to reconnect; no internet just waits', async () => {
  const store = onPage((d) => d.drafts.push(approved())), fb = fakeFacebook({ reels: [reel('1', 80)], numbers: { 1: NUMBERS }, offline: true });
  await run(store, fb); assert.deepEqual([store.data.facebook.state, types(store)], ['on', []]);
  fb.world.offline = false; fb.world.error = fail(4); await run(store, fb); assert.equal(store.data.facebook.state, 'on');
  fb.world.error = fail(190); await run(store, fb); assert.deepEqual([store.data.facebook.state, types(store)], ['expired', ['reconnect']]);
  fb.world.error = null; await run(store, fb); assert.equal(store.data.results.length, 0, 'it waits for a new key');
  store.update((d) => { d.facebook.state = 'on'; }); fb.world.error = fail(200); await run(store, fb);
  assert.equal(store.data.facebook.state, 'expired'); assert.match(store.data.facebook.why, /permission/i);
});

test('recent reels and their views replace the numbers from the notes, once a day', async () => {
  const store = onPage(), fb = fakeFacebook({ reels: [reel('1', 80, 'Soil sensor'), reel('2', 24 * 60, 'Lab workbench\nsecond line'), reel('3', 24 * 70, '')], numbers: { 1: NUMBERS, 2: { fb_reels_total_plays: 3400 }, 3: {} } });
  await run(store, fb);
  assert.deepEqual(store.data.reels, { asOf: '2026-12-12', source: 'facebook', range: null, items: [{ title: 'Lab workbench', plays: 3400 }, { title: 'Soil sensor', plays: 2140 }] });
  assert.equal(store.data.results.length, 1, 'old reels are not checked again');
  const before = fb.asked.length; await run(store, fb); assert.ok(fb.asked.length - before <= 2);
});

test('connecting: the pasted key is checked, the page is confirmed, and the key stays sealed', async () => {
  const store = testStore(), fb = fakeFacebook({ accounts: [{ id: '7', name: 'Other page', access_token: 'EAAother' }, { id: '100', name: 'RAM e-Solutions', access_token: PAGE_KEY }] });
  const said = [], log = console.error; console.error = (...a) => said.push(a.join(' '));
  try {
    const link = connection({ store, fetch: fb.fetch, now: () => now }), press = (name, input) => act(store, name, input, now, link.actions);
    const bad = await press('facebook.connect', { key: 'EAAwrong00000000000000000000000000000000000000' });
    assert.equal(bad.ok, false); assert.match(bad.say, /does ?n.t accept/i); assert.ok(!bad.say.includes('EAA')); assert.equal(store.data.facebook.state, 'off');
    assert.equal((await press('facebook.connect', { key: 'not a key\r\nX: y' })).ok, false);

    assert.deepEqual(await press('facebook.connect', { key: `  ${PASTED}\n` }), { ok: true });
    assert.deepEqual(types(store), ['confirm']); assert.deepEqual(forYou(store.data, now)[0].pages, [{ id: '100', name: 'RAM e-Solutions' }, { id: '7', name: 'Other page' }]);
    assert.equal((await press('facebook.confirm', { id: '55' })).ok, false);
    fb.world.reels = [reel('1', 80)]; fb.world.numbers = { 1: NUMBERS };
    assert.deepEqual(await press('facebook.confirm', { id: '100' }), { ok: true }); await link.idle();
    assert.deepEqual([store.data.facebook.state, store.data.facebook.page, store.data.results.length], ['on', { id: '100', name: 'RAM e-Solutions' }, 1]);
    assert.equal(fb.asked.at(-1).key, PAGE_KEY, 'the page key is used, not the pasted one');

    const everything = [JSON.stringify(buildView(store, null, now)), ...said, ...readdirSync(store.dir).map((f) => readFileSync(path.join(store.dir, f), 'utf8'))].join('\n');
    for (const secret of [PASTED, PAGE_KEY, 'EAAother', 'EAAwrong']) assert.ok(!everything.includes(secret), secret); assert.ok(readdirSync(store.dir).includes('facebook.key'));

    assert.deepEqual(await press('facebook.disconnect', {}), { ok: true });
    assert.equal(store.data.facebook.state, 'off'); assert.ok(!readdirSync(store.dir).some((f) => f.startsWith('facebook.key')));
    assert.equal(store.data.results.length, 1, 'numbers already in are kept');
  } finally { console.error = log; }
});

test('a page key pasted straight from Facebook works too, and a key with no pages is explained', async () => {
  const store = testStore(), fb = fakeFacebook(), link = connection({ store, fetch: fb.fetch, now: () => now });
  assert.deepEqual(await act(store, 'facebook.connect', { key: PAGE_KEY }, now, link.actions), { ok: true });
  assert.deepEqual(store.data.facebook.pages, [{ id: '100', name: 'RAM e-Solutions' }]);
  fb.world.accounts = []; const r = await act(store, 'facebook.connect', { key: PASTED }, now, link.actions);
  assert.equal(r.ok, false); assert.match(r.say, /any page/i);
});

test('typed numbers: commas and K are fine, blanks stay unknown, nonsense is refused', async () => {
  const store = testStore((d) => d.drafts.push(approved({ state: 'posted', postedOn: '2026-12-09' }))), press = (input) => act(store, 'result.type', { id: 'd1', plays: '', watch: '', follows: '', shares: '', comments: '', ...input }, now);
  for (const bad of [{}, { plays: 'marami' }, { plays: '-5' }]) assert.equal((await press(bad)).ok, false);
  assert.deepEqual(await press({ plays: '4.3K', watch: '7.5', shares: '1,204' }), { ok: true });
  const [r] = store.data.results;
  assert.deepEqual([r.numbers, r.source, r.checkedOn, r.postedOn], [{ plays: 4300, watch: 7.5, follows: null, shares: 1204, comments: null, curve: null, length: null }, 'typed', '2026-12-12', '2026-12-09']);
  assert.equal((await press({ plays: '5' })).ok, false, 'already answered');
});
