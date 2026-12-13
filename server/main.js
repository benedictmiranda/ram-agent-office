// Opens the office: records, job line, page and previews. Double-clicking "Start office" runs this.
import { spawn } from 'node:child_process';
import { readFileSync, rmSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { seed } from '../starter/seed.js';
import { act } from './actions.js';
import { createClaude } from './claude.js';
import { connection } from './facebook.js';
import { APP, createHttp } from './http.js';
import { manager } from './manager.js';
import { marketing } from './marketing.js';
import { createOffice } from './office.js';
import { checkPage } from './pagecheck.js';
import { createPreview } from './preview.js';
import { prototypeDir, prototypes } from './prototypes.js';
import { openStore } from './store.js';
import { buildView } from './view.js';
import { startWithWindows } from './windows.js';

const HOME = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

const listen = (server, port) => new Promise((done, no) => { server.once('error', no); server.listen(port, '127.0.0.1', () => { server.off('error', no); done(server.address().port); }); });

/** Asks whatever is on this port whether it is the office. */
const isOffice = (port) => new Promise((done) => {
  const req = http.get({ host: '127.0.0.1', port, path: '/api/hello', timeout: 3000 }, (res) => { let text = ''; res.on('data', (d) => { text += d; }); res.on('end', () => { try { done(JSON.parse(text).app === APP); } catch { done(false); } }); });
  req.on('error', () => done(false)); req.on('timeout', () => { req.destroy(); done(false); });
});

const openPage = (url) => spawn('cmd', ['/c', 'start', '', url], { windowsHide: true, stdio: 'ignore', detached: true }).unref();

export async function startOffice({ port = 4310, dataDir = path.join(HOME, 'data'), workDir = path.join(HOME, 'work'), claude = createClaude(), now = () => new Date(), open = openPage, fetch = globalThis.fetch, startupDir } = {}) {
  // The page's port is also the lock: only one office can hold it.
  let store, office, preview, facebook;
  const watchers = new Set(), tell = () => { for (const fn of watchers) fn(); };
  const windows = startWithWindows({ folder: startupDir, home: HOME }), press = { 'windows.set': (_, { on }) => { windows.set(!!on); tell(); } };
  const server = createHttp({
    publicDir: path.join(HOME, 'public'), previewPort: () => preview?.address()?.port,
    picture: () => ({ ...buildView(store, office.running, now()), previews: `http://127.0.0.1:${preview.address().port}`, startsWithWindows: windows.on() }),
    press: (name, input) => act(store, name, input, now(), { ...facebook.actions, ...press }),
    watch: (tell) => { watchers.add(tell); return () => watchers.delete(tell); },
  });

  try { await listen(server, port); } catch (e) {
    if (e.code !== 'EADDRINUSE') throw e;
    if (!(await isOffice(port))) throw new Error(`Another program is using port ${port}, so the office can't open. Restart the laptop and try again.`);
    const url = `http://127.0.0.1:${port}/`; open(url);
    return { already: true, url };
  }

  const real = server.address().port, url = `http://127.0.0.1:${real}/`;
  try { await openUp(); } catch (e) { preview?.close(); await server.shut(); throw e; } // never leave it half open

  async function openUp() {
    store = openStore(dataDir, seed);
    if (!store.facts()) store.saveFacts(readFileSync(path.join(HOME, 'starter', 'facts.md'), 'utf8'));
    // Unfinished work from a shutdown. The job itself goes back in line.
    try { rmSync(workDir, { recursive: true, force: true }); } catch { /* still in use by a leftover program; every job gets a new folder, so it does no harm */ }

    preview = createPreview((id) => { const idea = store.data.ideas.find((i) => i.id === id && i.version); return idea ? prototypeDir(store, idea) : null; });
    await listen(preview, port ? port + 1 : 0).catch(() => listen(preview, 0)); // the page is told which port it is
    office = createOffice({ store, claude, checkPage, now, workDir, agents: { marketing, prototypes, manager } });
    store.onChange(tell); office.onActivity(tell);
    facebook = connection({ store, fetch, now });
    office.start(); facebook.start();
    open(url);
  }

  return {
    url, store, office, port: real, previewPort: preview.address().port, address: server.address().address,
    async close() { await facebook.stop(); await office.stop(); await server.shut(); preview.close(); preview.closeAllConnections(); },
  };
}

/** OFFICE_CLOCK="2026-12-13 00:59" moves the office's clock, to try a night during the day. */
function officeClock() {
  const set = process.env.OFFICE_CLOCK && Date.parse(process.env.OFFICE_CLOCK.replace(' ', 'T'));
  if (!set) return undefined;
  const shift = set - Date.now();
  return () => new Date(Date.now() + shift);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const { OFFICE_PORT, OFFICE_HOME } = process.env;
    const office = await startOffice({
      ...(OFFICE_PORT ? { port: Number(OFFICE_PORT) } : {}), ...(OFFICE_HOME ? { dataDir: path.join(OFFICE_HOME, 'data'), workDir: path.join(OFFICE_HOME, 'work') } : {}),
      now: officeClock(), ...(process.argv.includes('--quiet') ? { open() {} } : {}),
    });
    if (office.already) console.log('The office is already open. Here is the page again.');
    else {
      console.log(`The RAM Agent Office is open at ${office.url}\n\nKeep this window open. Closing it closes the office.`);
      let closing = false;
      for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, async () => { if (closing) return; closing = true; console.log('Closing the office...'); await office.close(); process.exit(0); });
    }
  } catch (e) { console.error(`\nThe office could not open.\n${e.message}\n`); process.exitCode = 1; }
}
