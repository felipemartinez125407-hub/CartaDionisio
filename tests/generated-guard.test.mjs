import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { assertNoPublicOnlyChanges } from '../scripts/check-generated.mjs';

test('rechaza cambios solo en public', () => {
  assert.throws(
    () => assertNoPublicOnlyChanges(['public/menu.json']),
    /public\/menu\.json[\s\S]*src\/menu\.json/
  );
});

test('acepta cambios en public cuando también cambia src', () => {
  assert.doesNotThrow(() => assertNoPublicOnlyChanges(['public/menu.json', 'src/menu.json']));
});

test('acepta cambios solo en src', () => {
  assert.doesNotThrow(() => assertNoPublicOnlyChanges(['src/menu.json']));
});

test('acepta cambios generados distintos de menu.json', () => {
  assert.doesNotThrow(() => assertNoPublicOnlyChanges(['public/index.html', 'public/sw.js']));
});

test('la CLI rechaza rutas public sin src', () => {
  const result = spawnSync(process.execPath, ['scripts/check-generated.mjs', '--paths', 'public/menu.json'], { encoding: 'utf8' });
  assert.equal(result.status, 1);
  assert.match(`${result.stdout}${result.stderr}`, /public\/menu\.json[\s\S]*src\/menu\.json/);
});
