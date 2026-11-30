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

test('las reglas de alineación y pizzas van al final de los estilos', () => {
  const css = readFileSync('src/styles.css', 'utf8');
  const rules = [
    'main > section > h2, .groups > section > h3 { text-align: center; text-wrap: balance; }',
    '.groups { align-items: start; }',
    '.items li > b { min-width: 0; overflow-wrap: anywhere; }',
    '.items li > i:has(> span) { grid-column: 1 / -1; grid-row: 2; display: grid; grid-template-columns: 1fr 1fr; }',
    '.items li > i > span { align-items: flex-start; }',
    '.items li > i > span + span { align-items: flex-end; }'
  ];
  assert.ok(css.trimEnd().endsWith(rules.join('\n')));
});
