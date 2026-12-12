// Runs the installed Claude Code program once per job, signed in with the owner's own plan.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const SAY = {
  'signed-out': 'Sign in to Claude Code again, then press Try again.',
  missing: 'Claude Code was not found on this laptop.',
  limit: 'Your Claude plan is used up for now.',
  timeout: 'It took too long, so the office stopped it.',
  stopped: 'The office closed while this was running.',
  'bad-answer': "Claude's answer came back empty or in the wrong shape.",
};

export class JobError extends Error {
  constructor(kind, detail, until = null) {
    super(kind === 'page' ? `The page still had a problem after one repair, so the last good version is still there. The problem: ${detail}` : SAY[kind] ?? `Claude stopped with an error: ${detail}`);
    Object.assign(this, { kind, detail, until });
  }
}

export function findClaude() {
  const folders = [path.join(os.homedir(), '.local', 'bin'), ...(process.env.PATH ?? '').split(path.delimiter)];
  return folders.map((f) => path.join(f, 'claude.exe')).find((f) => existsSync(f)) ?? 'claude.exe';
}

/** Only the owner's plan login is ever used, so keys and settings from outside are left out. */
const cleanEnv = () => Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(ANTHROPIC_|CLAUDE)/i.test(k)));

const time = (seconds) => (seconds ? new Date(seconds * 1000).toISOString() : null);
const reading = (w) => (w ? { pct: Math.round(w.utilization * 100), resetsAt: time(w.resetsAt) } : null);

function activity({ name, input }) {
  const file = input?.file_path && String(input.file_path).split(/[\\/]/).pop();
  if (name === 'Write' || name === 'Edit') return `Writing ${file}`;
  if (name === 'Read') return `Reading ${file}`;
  return name === 'StructuredOutput' ? 'Finishing up' : null;
}

export function createClaude({ command = findClaude(), args = [] } = {}) {
  let current = null;

  function run({ cwd, system, prompt, schema, model, files = false, onActivity = () => {}, onUsage = () => {}, timeoutMs = 20 * 60e3 }) {
    return new Promise((resolve, reject) => {
      const child = spawn(command, [
        ...args, '-p', '--output-format', 'stream-json', '--verbose', '--no-session-persistence', '--restricted', '--strict-mcp-config', '--disable-slash-commands',
        '--permission-mode', 'acceptEdits', '--model', model, '--tools', files ? 'Read,Write,Edit' : '', '--json-schema', JSON.stringify(schema), '--system-prompt', system,
      ], { cwd, env: cleanEnv(), windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });

      let output, problem = null, ended = null, until = null, rest = '', complaint = '', settled = false;
      const settle = (fn, value) => { if (settled) return; settled = true; clearTimeout(timer); current = null; fn(value); };
      const kill = () => { if (child.pid) spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' }); };
      const giveUp = (kind) => { settle(reject, new JobError(kind)); kill(); };
      const timer = setTimeout(() => giveUp('timeout'), timeoutMs);
      current = { stop: () => giveUp('stopped') };

      function line(text) {
        let m; try { m = JSON.parse(text); } catch { return; }
        if (m.type === 'rate_limit_event') {
          const info = m.rate_limit_info ?? {}, w = info.unifiedWindows;
          if (w) onUsage({ five: reading(w.five_hour), week: reading(w.seven_day) });
          if (info.status === 'rejected') { problem = 'limit'; until = time(info.resetsAt); }
        }
        if (m.type === 'assistant') {
          if (m.error === 'authentication_failed') problem = 'signed-out';
          if (m.error === 'rate_limit') problem = 'limit';
          for (const part of m.message?.content ?? []) if (part.type === 'tool_use') {
            if (part.name === 'StructuredOutput') output = part.input;
            const now = activity(part); if (now) onActivity(now);
          }
        }
        if (m.type === 'result') { ended = m; if (m.structured_output) output = m.structured_output; }
      }

      child.stdout.setEncoding('utf8').on('data', (d) => { rest += d; const lines = rest.split('\n'); rest = lines.pop(); lines.forEach(line); });
      child.stderr.setEncoding('utf8').on('data', (d) => { complaint = (complaint + d).slice(-600); });
      child.stdin.on('error', () => {});
      child.on('error', (e) => settle(reject, new JobError(e.code === 'ENOENT' ? 'missing' : 'failed', e.message)));
      child.on('close', (code) => {
        if (rest) line(rest);
        if (problem) return settle(reject, new JobError(problem, null, until));
        if (!ended || ended.is_error) return settle(reject, new JobError('failed', (ended?.result || complaint.trim() || `it closed early (code ${code})`).slice(0, 300)));
        if (!output || typeof output !== 'object') return settle(reject, new JobError('bad-answer'));
        const u = ended.usage ?? {};
        settle(resolve, { output, tokens: (u.input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0) + (u.output_tokens ?? 0) });
      });
      child.stdin.end(prompt);
    });
  }

  return { run, stop: () => current?.stop() };
}
