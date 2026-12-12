// Serves files from one folder, and nothing outside it.
import { createReadStream, statSync } from 'node:fs';
import path from 'node:path';

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif',
  '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8',
};

/** The file a web address points to inside root, or null. */
export function findFile(root, urlPath) {
  let name;
  try { name = decodeURIComponent(urlPath); } catch { return null; }
  if (/[\0\\:]/.test(name)) return null;
  const base = path.resolve(root);
  let file = path.resolve(base, '.' + path.posix.resolve('/', name));
  if (file !== base && !file.startsWith(base + path.sep)) return null;
  if (name.split('/').includes('..')) return null;
  try {
    if (statSync(file).isDirectory()) file = path.join(file, 'index.html');
    return statSync(file).isFile() ? file : null;
  } catch { return null; }
}

export function sendFile(res, file, headers = {}) {
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-cache', ...headers });
  createReadStream(file).on('error', () => res.destroy()).pipe(res);
}

export function notFound(res) {
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Not found');
}
