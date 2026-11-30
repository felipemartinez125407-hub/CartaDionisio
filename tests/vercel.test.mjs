import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('public/menu.json no diverge de la fuente', () => {
  const source = JSON.parse(readFileSync('src/menu.json', 'utf8'));
  const published = JSON.parse(readFileSync('public/menu.json', 'utf8'));
  assert.deepEqual(published, source);
});

test('Vercel compila `public/` y mantiene fresco el HTML y el service worker', () => {
  const config = JSON.parse(readFileSync('vercel.json', 'utf8'));
  assert.equal(config.buildCommand, 'npm run build');
  assert.equal(config.outputDirectory, 'public');
  const fresh = ['/', '/index.html', '/sw.js', '/menu.json'];
  for (const source of fresh) {
    const entry = config.headers.find(h => h.source === source);
    assert.ok(entry, `falta cabecera para ${source}`);
    assert.equal(entry.headers.find(h => h.key === 'Cache-Control')?.value, 'no-cache');
  }
});
