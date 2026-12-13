// A stand-in for Facebook. It answers like the real one and remembers what it was asked.
export const PASTED = 'EAApastedUserKey0000000000000000000000000000', PAGE_KEY = 'EAApageKey11111111111111111111111111111111111';

const list = (data) => ({ data, paging: { cursors: { before: 'x', after: 'y' }, next: `https://graph.facebook.com/next?access_token=${PAGE_KEY}` } });
export const fail = (code, message = `Malformed access token ${PAGE_KEY}`) => ({ error: { message, type: 'OAuthException', code } });

/** @param world { accounts, reels, posts, numbers: { [id]: { metric: value } }, error, offline } - change it between calls */
export function fakeFacebook(world = {}) {
  const asked = [];
  Object.assign(world, { accounts: [{ id: '100', name: 'RAM e-Solutions', access_token: PAGE_KEY }], reels: [], posts: [], numbers: {}, ...world });
  async function fetch(address, options = {}) {
    const url = new URL(address), key = options.headers?.Authorization?.replace('Bearer ', ''), [, version, ...rest] = url.pathname.split('/'), what = rest.join('/');
    asked.push({ method: options.method ?? 'GET', host: url.host, version, what, query: url.search, key, redirect: options.redirect, body: options.body });
    if (world.offline) throw new TypeError('fetch failed');
    const answer = (value) => ({ ok: !value.error, status: value.error ? 400 : 200, json: async () => structuredClone(value) });
    if (world.error) return answer(world.error);
    if (key !== PASTED && key !== PAGE_KEY) return answer(fail(190));
    if (what === 'me/accounts') return answer(key === PASTED ? list(world.accounts) : fail(100, 'nonexisting field (accounts)'));
    if (what === 'me') return answer({ id: '100', name: 'RAM e-Solutions' });
    if (what === '100/video_reels') return answer(list(world.reels));
    if (what === '100/posts') return answer(list(world.posts));
    const m = /^([\d_]+)\/(video_insights|insights)$/.exec(what);
    if (m) {
      const metrics = url.searchParams.get('metric').split(','), known = world.numbers[m[1]];
      if (!known) return answer(fail(100, 'Object does not exist'));
      if (metrics.some((x) => world.retired?.includes(x))) return answer(fail(100, 'The value must be a valid insights metric'));
      return answer(list(metrics.filter((x) => x in known).map((name) => ({ name, period: 'lifetime', values: [{ value: known[name] }] }))));
    }
    return answer(fail(100));
  }
  return { fetch, asked, world };
}
