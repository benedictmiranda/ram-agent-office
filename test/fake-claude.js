// A stand-in for the Claude Code program. It prints the same kind of lines the real one printed
// on 12 December 2026, chosen by a [[word]] in the prompt, so tests don't use the plan.
import { writeFileSync } from 'node:fs';

let prompt = '';
for await (const part of process.stdin.setEncoding('utf8')) prompt += part;
const mode = prompt.match(/\[\[(.+?)\]\]/)?.[1];
const say = (line) => process.stdout.write(JSON.stringify(line) + '\n');
const tool = (name, input) => say({ type: 'assistant', message: { content: [{ type: 'tool_use', name, input }] } });
const limits = (status = 'allowed', five = 0.55) => say({ type: 'rate_limit_event', rate_limit_info: {
  status, resetsAt: 1797078600, rateLimitType: 'five_hour',
  unifiedWindows: { five_hour: { utilization: five, resetsAt: 1797078600, status }, seven_day: { utilization: 0.39, resetsAt: 1797253200, status: 'allowed' } } } });
const end = (more = {}) => say({ type: 'result', subtype: 'success', is_error: false, usage: { input_tokens: 4, cache_creation_input_tokens: 2756, cache_read_input_tokens: 2538, output_tokens: 223 }, ...more });

say({ type: 'system', subtype: 'init', tools: ['StructuredOutput'] });
if (mode === 'good') {
  tool('Write', { file_path: 'C:\\job\\site\\index.html', content: '<h1>hi</h1>' });
  limits();
  tool('StructuredOutput', { kind: 'draft', text: 'Para sa "bukid" ni Niño:\n₱1,500 lang 🌱 <b>' });
  end();
} else if (mode === 'arguments') {
  writeFileSync('seen.json', JSON.stringify({ args: process.argv.slice(2), env: Object.keys(process.env), prompt }));
  tool('StructuredOutput', { kind: 'answer', text: 'ok' }); end();
} else if (mode === 'signed out') {
  say({ type: 'assistant', error: 'authentication_failed', message: { content: [{ type: 'text', text: 'Not logged in · Please run /login' }] } });
  end({ is_error: true, terminal_reason: 'api_error', result: 'Not logged in · Please run /login' });
  process.exitCode = 1;
} else if (mode === 'limit') {
  limits('rejected', 1);
  say({ type: 'assistant', error: 'rate_limit', message: { content: [{ type: 'text', text: "You've hit your session limit" }] } });
  end({ is_error: true, result: "You've hit your session limit" });
  process.exitCode = 1;
} else if (mode === 'broken') {
  say({ type: 'assistant', error: 'server_error', message: { content: [{ type: 'text', text: 'API Error: 500 Internal server error' }] } });
  end({ is_error: true, result: 'API Error: 500 Internal server error' });
  process.exitCode = 1;
} else if (mode === 'no answer') {
  say({ type: 'assistant', message: { content: [{ type: 'text', text: 'I wrote it.' }] } }); end();
} else if (mode === 'hang') {
  setInterval(() => {}, 1000);
}
