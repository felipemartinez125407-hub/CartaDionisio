import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const { generate } = await import('../scripts/generate-qr.mjs');

test('genera un QR por mesa con el nombre de archivo correcto', async () => {
  const out = 'C:/Users/Felipe/AppData/Local/Temp/opencode/carta-qr-test';
  const files = await generate({ out, baseUrl: 'https://menu.example.com/', count: 20 });
  assert.equal(files.length, 20);
  assert.match(files[0], /mesa-01\.svg$/);
  assert.match(files[19], /mesa-20\.svg$/);
  for (const file of files) {
    const svg = readFileSync(file, 'utf8');
    assert.match(svg, /<svg/);
    assert.match(svg, /<path/);
    assert.match(svg, /Mesa \d+/);
  }
  const first = readFileSync(files[0], 'utf8');
  const twentieth = readFileSync(files[19], 'utf8');
  assert.notEqual(first, twentieth);
});
