import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const menu = JSON.parse(readFileSync('src/menu.json', 'utf8'));

test('extrae las 9 páginas y los 218 ítems sin reescribirlos', () => {
  assert.equal(menu.pages.length, 9);
  assert.equal(menu.pages.flatMap(p => p.groups.flatMap(g => g.items)).length, 218);
});

test('Alfajor de chocolate tiene un solo precio: 3.800', () => {
  const alfajores = menu.pages.flatMap(p => p.groups.flatMap(g => g.items)).filter(item => item.name === 'Alfajor de chocolate');
  assert.deepEqual(alfajores, [{ name: 'Alfajor de chocolate', price: '3.800' }]);
});

test('Desayuno buffet cuesta 26.000', () => {
  const buffet = menu.pages[0].groups[0].items.find(item => item.name === 'Desayuno buffet');
  assert.equal(buffet.price, '26.000');
});

test('conserva acentos, precios y pie originales', () => {
  const first = menu.pages[0].groups[0].items[0];
  assert.deepEqual(first, {
    name: 'Avocado toast',
    price: '9.800',
    description: 'Tostada, pasta de palta y huevo frito'
  });
  assert.deepEqual(menu.brand.footer, [
    '12 de Abril y Belgrano · Colón',
    'Servicio de panera $1.000'
  ]);
});

test('conserva los dos precios por columna de las pizzas', () => {
  const pizzas = menu.pages[3].groups[0];
  assert.deepEqual(pizzas.headers, ['Individual / 4 porciones', 'Grande / 8 porciones']);
  assert.deepEqual(pizzas.items[0].prices, [
    { label: 'Individual / 4 porciones', price: '12.000' },
    { label: 'Grande / 8 porciones', price: '24.000' }
  ]);
});
