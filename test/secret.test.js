import test from 'node:test';
import assert from 'node:assert/strict';
import { seal, unseal } from '../server/secret.js';

test('a sealed key comes back the same, and the sealed form does not show it', async () => {
  const key = 'EAAtest123|₱ñ "quotes" $env:PATH `x`', sealed = await seal(key);
  assert.match(sealed, /^[A-Za-z0-9+/=]+$/);
  assert.ok(!sealed.includes('EAAtest123') && !Buffer.from(sealed, 'base64').toString('utf8').includes('EAAtest123'));
  assert.equal(await unseal(sealed), key);
});

test('something that was not sealed here is refused', async () => {
  await assert.rejects(unseal(Buffer.from('nonsense').toString('base64')));
});
