import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const sw = require('../src/sw-core.cjs');

test('trae fresco cuando la red responde a tiempo', async () => {
  const fresh = { ok: true, status: 200 };
  const fetcher = async () => fresh;
  assert.equal(await sw.fetchWithTimeout(fetcher, '/', 50), fresh);
});

test('cae a caché cuando la red tarda más de 1 s', async () => {
  const fetcher = () => new Promise(() => {});
  await assert.rejects(sw.fetchWithTimeout(fetcher, '/', 5));
});

test('nombres y estrategias', () => {
  assert.equal(sw.cacheName('abc'), 'dionisio-menu-abc');
  assert.equal(sw.strategyFor('https://x.test/?mesa=1'), 'network-first');
  assert.equal(sw.strategyFor('https://x.test/sw.js'), 'cache-first');
});
