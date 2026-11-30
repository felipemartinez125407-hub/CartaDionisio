import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from '../src/build.mjs';

test('el build incrusta todo el contenido y respeta el peso', async () => {
  const out = 'C:/Users/Felipe/AppData/Local/Temp/opencode/carta-build-test';
  const r = await build({ root: process.cwd(), out });
  const html = readFileSync(`${out}/index.html`, 'utf8');
  assert.ok(html.includes('DIONISIO'));
  assert.ok(html.includes('Avocado toast'));
  assert.ok(html.includes('9.800'));
  assert.doesNotMatch(html, /https?:\/\//);
  const main = html.match(/<main[\s\S]*?<\/main>/)[0];
  assert.doesNotMatch(main, /hidden/);
  assert.equal((main.match(/<section id="pagina-\d+" data-section/g) || []).length, 9);
  assert.equal((main.match(/<li>/g) || []).length, 218);
  assert.equal((main.match(/<b>Alfajor de chocolate<\/b>/g) || []).length, 1);
  assert.match(main, /<b>Alfajor de chocolate<\/b><i>3\.800<\/i>/);
  assert.equal((main.match(/<ul class="items">/g) || []).length, 28);
  assert.doesNotMatch(main, /<ul>/);
  const source = JSON.parse(readFileSync(`${out}/menu.json`, 'utf8'));
  assert.equal(source.pages.length, 9);
  assert.equal(source.pages.reduce((n, p) => n + p.groups.reduce((m, g) => m + g.items.length, 0), 0), 218);
  assert.ok(r.htmlBytes < 40960, `HTML ${r.htmlBytes} bytes`);
  assert.ok(r.gzipBytes < 15360, `gzip ${r.gzipBytes} bytes`);
  assert.match(readFileSync(`${out}/sw.js`, 'utf8'), /1000/);
  assert.match(readFileSync(`${out}/_headers`, 'utf8'), /Cache-Control: no-cache/);
});
