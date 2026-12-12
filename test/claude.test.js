import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createClaude } from '../server/claude.js';
import { tempDir } from './helpers.js';

const fake = fileURLToPath(new URL('./fake-claude.js', import.meta.url));
const claude = () => createClaude({ command: process.execPath, args: [fake] });
const job = (word, more = {}) => ({ cwd: tempDir(), system: 'You are Marketing.', prompt: `[[${word}]]`, schema: { type: 'object' }, model: 'sonnet', files: false, timeoutMs: 8000, ...more });
const fails = (kind, say) => (e) => { assert.equal(e.kind, kind, e.message); if (say) assert.match(e.message, say); return true; };

test('a good answer comes back exactly, with the tokens used', async () => {
  const seen = [], usage = [];
  const r = await claude().run(job('good', { onActivity: (t) => seen.push(t), onUsage: (u) => usage.push(u) }));
  assert.deepEqual(r.output, { kind: 'draft', text: 'Para sa "bukid" ni Niño:\n₱1,500 lang 🌱 <b>' });
  assert.equal(r.tokens, 4 + 2756 + 2538 + 223);
  assert.ok(seen.includes('Writing index.html'));
  assert.deepEqual(usage, [{ five: { pct: 55, resetsAt: new Date(1797078600e3).toISOString() }, week: { pct: 39, resetsAt: new Date(1797253200e3).toISOString() } }]);
});

test('Claude starts light, with only the tools it needs and no API key', async () => {
  process.env.ANTHROPIC_API_KEY = 'made-up'; process.env.CLAUDE_CODE_TEST = '1';
  const a = job('arguments', { files: true }), b = job('arguments');
  try { await claude().run(a); await claude().run(b); } finally { delete process.env.ANTHROPIC_API_KEY; delete process.env.CLAUDE_CODE_TEST; }
  const one = JSON.parse(readFileSync(path.join(a.cwd, 'seen.json'))), two = JSON.parse(readFileSync(path.join(b.cwd, 'seen.json')));
  for (const option of ['-p', '--restricted', '--strict-mcp-config', '--disable-slash-commands', '--no-session-persistence', '--json-schema']) assert.ok(one.args.includes(option), option);
  const after = (seen, option) => seen.args[seen.args.indexOf(option) + 1];
  assert.equal(after(one, '--tools'), 'Read,Write,Edit');
  assert.equal(after(two, '--tools'), '');
  assert.equal(after(one, '--model'), 'sonnet');
  assert.equal(after(one, '--system-prompt'), 'You are Marketing.');
  assert.ok(!one.args.some((x) => x.includes('bare') || x.includes('[[arguments]]')), 'the prompt is not on the command line');
  assert.deepEqual(one.env.filter((k) => /^(ANTHROPIC_|CLAUDE)/.test(k)), []);
});

test('signed out', () => assert.rejects(claude().run(job('signed out')), fails('signed-out', /^Sign in to Claude Code again/)));
test('plan used up, with the time it clears', () => assert.rejects(claude().run(job('limit')), (e) => fails('limit')(e) && e.until === new Date(1797078600e3).toISOString()));
test('an error from Claude', () => assert.rejects(claude().run(job('broken')), fails('failed', /500 Internal server error/)));
test('no answer', () => assert.rejects(claude().run(job('no answer')), fails('bad-answer')));
test('no output at all', () => assert.rejects(claude().run(job('silent')), fails('failed')));
test('too slow', () => assert.rejects(claude().run(job('hang', { timeoutMs: 700 })), fails('timeout')));
test('not installed', () => assert.rejects(createClaude({ command: 'C:/nowhere/claude.exe' }).run(job('good')), fails('missing')));

test('closing the office stops the run', async () => {
  const c = claude(), run = c.run(job('hang'));
  setTimeout(() => c.stop(), 300);
  await assert.rejects(run, fails('stopped'));
});
