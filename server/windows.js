// Opening the office when Windows starts: one small file in the owner's own Startup folder, and nothing else.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { no } from './no.js';

export const startupFolder = () => path.join(process.env.APPDATA ?? '', 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Startup');

/** The file itself is the switch, so the office and Windows can't disagree. */
export function startWithWindows({ folder = startupFolder(), home }) {
  const file = path.join(folder, 'RAM Agent Office.cmd'), start = path.join(home, 'Start office.cmd').replaceAll('%', '%%');
  const text = `@echo off\r\nchcp 65001 >nul\r\nstart "RAM Agent Office" /min cmd /d /c ""${start}" --quiet"\r\n`;
  return {
    on() { try { return readFileSync(file, 'utf8') === text; } catch { return false; } },
    set(on) {
      try { if (on) { mkdirSync(folder, { recursive: true }); writeFileSync(file, text); } else rmSync(file, { force: true }); } catch { no('Windows did not let the office change that. Try again.'); }
    },
  };
}
