// Shows prototypes on their own port, boxed in: no internet, and no way to reach the office's controls.
import http from 'node:http';
import { findFile, notFound, sendFile } from './files.js';

const HEADERS = {
  'Content-Security-Policy': [
    "default-src 'self' 'unsafe-inline' data: blob:", "connect-src 'none'", "form-action 'none'", "object-src 'none'", "frame-src 'none'",
    'frame-ancestors http://127.0.0.1:* http://localhost:*',
  ].join('; '),
  'Referrer-Policy': 'no-referrer',
};

/** @param findDir gives the folder of a prototype by its id, or null */
export function createPreview(findDir) {
  return http.createServer((req, res) => {
    const [, id, rest] = req.url.split('?')[0].match(/^\/([\w-]+)(\/.*)?$/) ?? [];
    const dir = id && findDir(id);
    if (!dir || (req.method !== 'GET' && req.method !== 'HEAD')) return notFound(res);
    if (!rest) { res.writeHead(302, { Location: `/${id}/` }); return res.end(); }
    const file = findFile(dir, rest);
    if (file) sendFile(res, file, HEADERS); else notFound(res);
  });
}
