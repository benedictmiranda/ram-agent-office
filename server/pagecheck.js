// Opens a prototype the way a person would, and says what's wrong with it, if anything.
import { existsSync } from 'node:fs';
import path from 'node:path';
import { NoBrowser, openBrowser } from './browser.js';
import { createPreview } from './preview.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const LOOK = `(() => {
  const seen = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 4 && r.height > 4 && s.visibility !== 'hidden' && s.opacity !== '0'; };
  return (document.body?.innerText ?? '').trim().length >= 10 || [...document.querySelectorAll('canvas,svg,img,button,input,select,textarea')].some(seen);
})()`;

/** @returns {Promise<{ok: boolean, problem: string|null, checked: boolean}>} */
export async function checkPage(dir, { patience = 15000 } = {}) {
  const fail = (problem) => ({ ok: false, problem, checked: true });
  if (!existsSync(path.join(dir, 'index.html'))) return fail('There is no index.html, so there is nothing to open.');

  let browser;
  try { browser = await openBrowser(); } catch (e) {
    if (e instanceof NoBrowser) return { ok: true, problem: null, checked: false };
    throw e;
  }
  const server = createPreview(() => dir).listen(0, '127.0.0.1');
  try {
    await new Promise((r) => server.on('listening', r));
    const origin = `http://127.0.0.1:${server.address().port}`;
    const page = await browser.page();
    if (!(await page.goto(`${origin}/check/`, patience))) return fail('The page froze: it did not finish loading.');
    await wait(700);
    const something = await Promise.race([page.eval(LOOK), wait(patience).then(() => 'froze')]);
    if (something === 'froze') return fail('The page froze after loading.');
    if (page.errors.length) return fail(`The page has errors: ${[...new Set(page.errors)].slice(0, 5).join(' | ').replaceAll(origin + '/check/', '')}`);
    return something ? { ok: true, problem: null, checked: true } : fail('The page opens, but it is blank.');
  } finally {
    server.close(); server.closeAllConnections();
    await browser.close();
  }
}
