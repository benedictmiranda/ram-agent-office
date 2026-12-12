// Drives the installed Chrome (or Edge) without showing it. Used to check prototypes, and by the tests.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export class NoBrowser extends Error {}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function findBrowser() {
  const roots = [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA].filter(Boolean);
  for (const exe of ['Google/Chrome/Application/chrome.exe', 'Microsoft/Edge/Application/msedge.exe']) for (const root of roots) {
    const file = path.join(root, exe);
    if (existsSync(file)) return file;
  }
  return null;
}

export async function openBrowser({ graphics = false } = {}) {
  const exe = findBrowser();
  if (!exe) throw new NoBrowser('Neither Chrome nor Edge is installed');
  const profile = mkdtempSync(path.join(os.tmpdir(), 'agent-office-browser-'));
  const child = spawn(exe, [
    '--headless=new', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
    '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1', // nothing but this laptop can be reached
    ...(graphics ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--disable-gpu']), 'about:blank',
  ], { windowsHide: true, stdio: 'ignore' });
  const gone = new Promise((r) => { child.on('exit', r); child.on('error', r); });

  const tidy = async () => {
    await Promise.race([gone, wait(3000)]);
    if (child.exitCode === null) child.kill();
    await Promise.race([gone, wait(2000)]);
    try { rmSync(profile, { recursive: true, force: true, maxRetries: 8, retryDelay: 150 }); } catch { /* Windows clears its temp folder later */ }
  };

  let socket;
  try {
    const portFile = path.join(profile, 'DevToolsActivePort');
    let lines = [];
    for (let i = 0; i < 200 && lines.length < 2; i++) { await wait(50); if (existsSync(portFile)) lines = readFileSync(portFile, 'utf8').trim().split('\n'); }
    if (lines.length < 2) throw new Error('The hidden browser did not start');
    socket = new WebSocket(`ws://127.0.0.1:${lines[0]}${lines[1]}`);
    await new Promise((ok, no) => { socket.onopen = ok; socket.onerror = () => no(new Error('The hidden browser did not answer')); });
  } catch (e) { child.kill(); await tidy(); throw e; }

  let last = 0;
  const waiting = new Map(), sessions = new Map();
  socket.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id) { const w = waiting.get(d.id); waiting.delete(d.id); if (d.error) w?.no(new Error(d.error.message)); else w?.ok(d.result); } else sessions.get(d.sessionId)?.(d.method, d.params);
  };
  socket.onclose = () => { for (const w of waiting.values()) w.no(new Error('The hidden browser closed')); waiting.clear(); };
  const send = (method, params = {}, sessionId) => new Promise((ok, no) => {
    if (socket.readyState !== 1) return no(new Error('The hidden browser closed'));
    waiting.set(++last, { ok, no }); socket.send(JSON.stringify({ id: last, method, params, sessionId }));
  });

  async function page({ width = 1280, height = 800 } = {}) {
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const call = (method, params) => send(method, params, sessionId);
    const errors = [], requests = new Map(); let loaded = () => {};
    sessions.set(sessionId, (method, p) => {
      if (method === 'Page.loadEventFired') loaded();
      if (method === 'Page.javascriptDialogOpening') call('Page.handleJavaScriptDialog', { accept: true }).catch(() => {});
      if (method === 'Runtime.exceptionThrown') errors.push((p.exceptionDetails.exception?.description ?? p.exceptionDetails.text).split('\n')[0]);
      if (method === 'Network.requestWillBeSent') requests.set(p.requestId, p.request.url);
      if (method === 'Network.responseReceived' && p.response.status >= 400 && !p.response.url.endsWith('/favicon.ico')) errors.push(`${p.response.url} was not found (${p.response.status})`);
      if (method === 'Network.loadingFailed' && !p.canceled) errors.push(`${requests.get(p.requestId) ?? 'A file'} could not be loaded${p.blockedReason ? ' (blocked)' : ''}`);
    });
    const size = (w, h) => call('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    await Promise.all([call('Page.enable'), call('Runtime.enable'), call('Network.enable'), size(width, height)]);
    return {
      errors, size, call,
      /** Opens an address and waits for it to load. Resolves to false when it never finishes. */
      async goto(url, patience = 15000) {
        const done = new Promise((r) => { loaded = () => r(true); });
        call('Page.navigate', { url }).catch(() => {});
        return Promise.race([done, wait(patience).then(() => false)]);
      },
      async eval(js) {
        const r = await call('Runtime.evaluate', { expression: js, returnByValue: true, awaitPromise: true });
        if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
        return r.result.value;
      },
      type: (text) => call('Input.insertText', { text }),
      async shot(file) { const { data } = await call('Page.captureScreenshot', { format: 'png' }); writeFileSync(file, Buffer.from(data, 'base64')); },
      close: () => send('Target.closeTarget', { targetId }),
    };
  }

  return { page, async close() { send('Browser.close').catch(() => {}); await tidy(); } };
}
