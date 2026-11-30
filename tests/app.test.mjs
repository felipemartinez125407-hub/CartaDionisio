import test from 'node:test';
import assert from 'node:assert/strict';
import { getMesaLabel, activateSection } from '../src/app.mjs';

test('la mesa aparece solo para números válidos', () => {
  assert.equal(getMesaLabel('?mesa=4'), 'Mesa 4');
  assert.equal(getMesaLabel('?mesa=04'), 'Mesa 4');
  for (const s of ['', '?mesa=abc', '?mesa=0', '?mesa=1000']) {
    assert.equal(getMesaLabel(s), '');
  }
});

test('activar una sección oculta las demás y marca su botón', () => {
  const first = { id: 'uno', hidden: false };
  const second = { id: 'dos', hidden: false };
  const firstButton = { dataset: { target: 'uno' }, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, removeAttribute(k) { delete this.attrs[k]; } };
  const secondButton = { dataset: { target: 'dos' }, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, removeAttribute(k) { delete this.attrs[k]; } };
  const doc = {
    querySelectorAll(selector) {
      return selector === '[data-section]' ? [first, second] : [firstButton, secondButton];
    },
    getElementById(id) {
      return id === 'dos' ? { scrollIntoView() {} } : null;
    }
  };
  activateSection(doc, 'dos');
  assert.equal(first.hidden, true);
  assert.equal(second.hidden, false);
  assert.deepEqual(firstButton.attrs, {});
  assert.deepEqual(secondButton.attrs, { 'aria-current': 'true' });
});
