// Serves the page, the live picture of the office, and the owner's actions. Only this laptop, only this page.
import http from 'node:http';
import { findFile, notFound, sendFile } from './files.js';

export const APP = 'ram-agent-office';
const MAX_BODY = 200_000;

const say = (res, status, value) => { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(value)); };

function readBody(req) {
  return new Promise((done, no) => {
    const parts = []; let size = 0;
    req.on('data', (d) => { size += d.length; if (size <= MAX_BODY) parts.push(d); });
    req.on('end', () => done(size > MAX_BODY ? null : Buffer.concat(parts).toString('utf8')));
    req.on('error', no);
  });
}

/**
 * @param picture gives the current view
 * @param watch calls back whenever the picture may have changed
 * @param press runs one of the owner's actions
 */
export function createHttp({ publicDir, picture, watch, press, previewPort }) {
  const pages = new Map(); // each open page, and the last picture it got
  let planned = null;

  const server = http.createServer(async (req, res) => {
    const { port } = server.address(), url = req.url.split('?')[0];
    const here = [`127.0.0.1:${port}`, `localhost:${port}`];
    const site = req.headers['sec-fetch-site'];

    if (!here.includes(req.headers.host)) return say(res, 403, { say: 'Not allowed' });
    if (url === '/api/hello' && req.method === 'GET') return say(res, 200, { app: APP });

    if (url.startsWith('/api/')) {
      if (site && site !== 'same-origin') return say(res, 403, { say: 'Not allowed' });
      if (url === '/api/live' && req.method === 'GET') return join(req, res);
      if (url === '/api/do' && req.method === 'POST') return act(req, res);
      return notFound(res);
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') return notFound(res);
    const file = findFile(publicDir, url);
    if (!file) return notFound(res);
    const preview = previewPort();
    sendFile(res, file, {
      'Content-Security-Policy': [
        "default-src 'self'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", `frame-src http://127.0.0.1:${preview} http://localhost:${preview}`,
        "frame-ancestors 'none'", "base-uri 'none'", "form-action 'self'", "object-src 'none'",
      ].join('; '),
      'Referrer-Policy': 'no-referrer',
    });
  });

  async function act(req, res) {
    if (req.headers.origin !== `http://${req.headers.host}`) return say(res, 403, { say: 'Not allowed' });
    if (!req.headers['content-type']?.startsWith('application/json')) return say(res, 415, { say: 'Not allowed' });
    const text = await readBody(req).catch(() => null);
    if (text === null) return say(res, 413, { ok: false, say: 'That is too long.' });
    let body; try { body = JSON.parse(text); } catch { /* handled below */ }
    if (!body || typeof body.name !== 'string') return say(res, 400, { ok: false, say: 'The office did not understand that.' });
    try { say(res, 200, await press(body.name, body.input ?? {})); } catch (e) {
      console.error(e);
      say(res, 500, { ok: false, say: `Something went wrong in the office: ${e.message}` });
    }
  }

  // ---------- live picture ----------
  const draw = () => JSON.stringify(picture());
  const withoutTime = (text) => text.replace(/^\{"now":"[^"]*"/, '{');
  function join(req, res) {
    res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
    const now = draw();
    res.write(`data: ${now}\n\n`);
    pages.set(res, withoutTime(now));
    req.on('close', () => pages.delete(res));
  }
  function send() {
    planned = null;
    if (!pages.size) return;
    const now = draw(), same = withoutTime(now);
    for (const [page, last] of pages) if (same !== last) { pages.set(page, same); page.write(`data: ${now}\n\n`); }
  }
  const stopWatching = watch(() => { planned ??= setTimeout(send, 60); });
  let minute, beat;
  server.once('listening', () => { // not before: if the port is taken, nothing may keep this program open
    minute = setInterval(send, 15e3); // "Off duty until" and the place change with the clock
    beat = setInterval(() => { for (const page of pages.keys()) page.write(': here\n\n'); }, 5e3);
  });

  server.on('close', () => { stopWatching(); clearInterval(minute); clearInterval(beat); clearTimeout(planned); });
  server.shut = () => new Promise((done) => { for (const page of pages.keys()) page.end(); server.close(done); server.closeAllConnections(); });
  return server;
}
