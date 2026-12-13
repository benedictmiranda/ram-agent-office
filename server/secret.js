// Locks a piece of text to this Windows account, so a copied file is useless anywhere else.
// The text goes to Windows through standard input, never on the command line where other programs could see it.
import { spawn } from 'node:child_process';
import path from 'node:path';

const POWERSHELL = path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32/WindowsPowerShell/v1.0/powershell.exe');

function windows(what, base64) {
  const script = `$ErrorActionPreference = 'Stop'; Add-Type -AssemblyName System.Security; $in = [Convert]::FromBase64String([Console]::In.ReadToEnd()); [Console]::Out.Write([Convert]::ToBase64String([Security.Cryptography.ProtectedData]::${what}($in, $null, 'CurrentUser')))`;
  return new Promise((done, no) => {
    const child = spawn(POWERSHELL, ['-NoProfile', '-NonInteractive', '-Command', script], { windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] });
    let out = ''; child.stdout.on('data', (d) => { out += d; });
    child.on('error', () => no(new Error('Windows could not lock or unlock the key')));
    child.on('close', (code) => (code === 0 && out ? done(out.trim()) : no(new Error('Windows could not lock or unlock the key'))));
    child.stdin.on('error', () => {}); child.stdin.end(base64);
  });
}

export const seal = (text) => windows('Protect', Buffer.from(text, 'utf8').toString('base64'));
export const unseal = async (sealed) => Buffer.from(await windows('Unprotect', sealed), 'base64').toString('utf8');
