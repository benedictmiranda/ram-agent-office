// The office's records: one plain JSON file each, in the data folder.
// Everything is kept in memory and written through store.update().
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import path from 'node:path';

const plain = (v) => v && typeof v === 'object' && !Array.isArray(v);

/** Saved values win; anything the saved file doesn't have yet gets its starting value. */
function withDefaults(saved, start) {
  if (!plain(saved) || !plain(start)) return saved;
  const out = { ...start };
  for (const [k, v] of Object.entries(saved)) out[k] = withDefaults(v, start[k]);
  return out;
}

function read(file) {
  for (const from of [file, file + '.bak']) {
    if (!existsSync(from)) continue;
    const text = readFileSync(from, 'utf8');
    try { return JSON.parse(text); } catch { if (from === file) renameSync(file, file + '.broken'); }
  }
  return undefined;
}

export function openStore(dir, seed = () => ({})) {
  mkdirSync(dir, { recursive: true });
  const start = seed(), data = {}, written = {}, listeners = new Set();
  const factsFile = path.join(dir, 'facts.md');
  const fileOf = (name) => path.join(dir, name + '.json');

  function save(name, text) {
    const file = fileOf(name);
    writeFileSync(file + '.tmp', text);
    if (existsSync(file)) copyFileSync(file, file + '.bak');
    renameSync(file + '.tmp', file);
    written[name] = text;
  }

  for (const name of Object.keys(start)) {
    const saved = read(fileOf(name));
    data[name] = saved === undefined ? start[name] : withDefaults(saved, start[name]);
    const text = JSON.stringify(data[name], null, 1);
    if (saved !== undefined && existsSync(fileOf(name))) written[name] = text;
    else save(name, text);
  }

  return {
    dir, data,
    update(fn) {
      const result = fn(data);
      let changed = false;
      for (const name of Object.keys(data)) {
        const text = JSON.stringify(data[name], null, 1);
        if (text !== written[name]) { save(name, text); changed = true; }
      }
      if (changed) for (const tell of listeners) tell();
      return result;
    },
    /** The fact sheet, a plain text file the owner can also open themselves. */
    facts() { return existsSync(factsFile) ? readFileSync(factsFile, 'utf8') : ''; },
    saveFacts(text) {
      writeFileSync(factsFile + '.tmp', text);
      if (existsSync(factsFile)) copyFileSync(factsFile, factsFile + '.bak');
      renameSync(factsFile + '.tmp', factsFile);
      for (const tell of listeners) tell();
    },
    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  };
}

let count = 0;
export const newId = (prefix) => `${prefix}-${Date.now().toString(36)}-${(count++).toString(36)}${randomBytes(2).toString('hex')}`;
