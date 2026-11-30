import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('la plantilla tiene los cuatro placeholders exactos', () => {
  const tpl = readFileSync('src/template.html', 'utf8');
  for (const p of ['<!--VERSION-->', '<!--STYLES-->', '<!--APP-->', '<!--MENU_DATA-->']) {
    assert.ok(tpl.includes(p), `falta ${p}`);
  }
});

test('los estilos no tienen dependencias remotas y caben en 8 KB', () => {
  const css = readFileSync('src/styles.css', 'utf8');
  assert.doesNotMatch(css, /https?:\/\/|@import|url\(/);
  assert.ok(Buffer.byteLength(css) < 8000);
  assert.match(css, /@media \(max-width: 480px\)/);
});
