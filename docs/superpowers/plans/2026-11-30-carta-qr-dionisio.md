# Carta QR Dionisio Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Convertir el bundle original en una carta QR estática, liviana, alojada y mantenida por nosotros, con fuente editable entregable.

**Architecture:** Extraemos los 9 templates anidados del HTML original a un `menu.json` único. Un build sin frameworks incrusta datos, CSS y JS en un `index.html` y genera un service worker versionado; los QR se generan aparte como archivos imprimibles. No hay backend ni datos remotos en tiempo de visita.

**Tech Stack:** Node 22, `node:test`, npm, Python estándar para servir en local, `qrcode` (solo en build), Cloudflare Pages como destino.

**Spec:** `docs/superpowers/specs/2026-11-30-carta-qr-dionisio-design.md`

## Global Constraints

- Presupuesto exacto: **< 40 KB transferidos en la primera carga y < 15 KB gzip; cero dependencias remotas**.
- Ruta exacta: **`/?mesa=N`**; la etiqueta de mesa se muestra solo cuando el parámetro existe.
- Caché exacta: **`network-first` con timeout de 1 s** para navegación y fallback a caché.
- Texto en español con acentos; montos con formato chileno (`9.800`).
- Pie exacto: `12 de Abril y Belgrano · Colón` y `Servicio de panera $1.000`.
- Dominio provisional: `https://menu.example.com/`; se sustituye por variable de entorno al publicar.
- Sin backend, base de datos, APIs ni webfonts en v1.
- No hay repositorio git: **no ejecutar `git init`, `git add` ni commits** salvo pedido explícito.

## Review Focus

- Wifi débil con respuesta > 1 s: la carta debe abrir desde caché; se fija en `tests/sw-core.test.mjs` con un fetcher que nunca resuelve y un timeout de 5 ms.
- Cambio de precio publicado: la siguiente apertura online debe traer HTML fresco; se fija en `tests/sw-core.test.mjs` con un fetcher que resuelve dentro del timeout.
- JS deshabilitado: todas las secciones deben seguir visibles; se fija en `tests/build.test.mjs` comprobando que ningún `[data-section]` nace con `hidden`.
- Parámetro de mesa inválido o ausente: no debe mostrarse etiqueta; se fija en `tests/app.test.mjs` con `''`, `?mesa=abc`, `?mesa=0` y `?mesa=1000`.
- Extracción con acentos y conteo exacto: 9 páginas y 219 ítems intactos, incluidas las 13 filas de pizzas con dos precios; se fija en `tests/extract-menu.test.mjs` con cadenas literales como `Tostada, pasta de palta y huevo frito`.

---

### Task 1: Extraer el contenido a `menu.json`

**Files:**
- Create: `package.json`
- Create: `scripts/extract-menu.mjs`
- Create: `src/menu.json`
- Test: `tests/extract-menu.test.mjs`

**Interfaces:**
- Consumes: `Carta Dionisio.html` (bundle original, sin modificar).
- Produces: `src/menu.json` con forma `{ brand: { name, subtitle, footer: [string, string] }, pages: [{ number, title, groups: [{ title, headers?: string[], items: [{ name, price?, prices?: [{label, price}], description? }] }] }] }`.

- [ ] **Step 1: Write the failing test**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const menu = JSON.parse(readFileSync('src/menu.json', 'utf8'));

test('extrae las 9 páginas y los 219 ítems sin reescribirlos', () => {
  assert.equal(menu.pages.length, 9);
  assert.equal(menu.pages.flatMap(p => p.groups.flatMap(g => g.items)).length, 219);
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/extract-menu.test.mjs`  
Expected: FAIL porque `src/menu.json` no existe.

- [ ] **Step 3: Implement `extractMenu(html: string) -> Menu` in `scripts/extract-menu.mjs`**

Descomprimir recursiveamente los bloques `script[type="__bundler/manifest"]` con `zlib.gunzipSync` sobre la base64 de cada entrada, leer el `script[type="__bundler/template"]` resultante y parsear `<h1>`, `.sub`, `<h2>`, `p.i > span` y `div.d` con regex acotadas. Escribir JSON con `JSON.stringify(menu, null, 2)` y UTF-8 sin BOM.

- [ ] **Step 4: Add npm scripts in `package.json`**

```json
{ "name": "carta-qr-dionisio", "private": true, "type": "module", "scripts": { "extract": "node scripts/extract-menu.mjs", "test": "node --test tests/*.test.mjs" } }
```

- [ ] **Step 5: Generate the source file**

Run: `npm run extract`  
Expected: `src/menu.json` creado y `npm test` pasa.

---

### Task 2: Plantilla y estilos livianos

**Files:**
- Create: `src/template.html`
- Create: `src/styles.css`
- Test: `tests/template.test.mjs`

**Interfaces:**
- Consumes: nada.
- Produces: plantilla con placeholders literales `<!--VERSION-->`, `<!--STYLES-->`, `<!--APP-->`, `<!--MENU_DATA-->`; hoja de estilos autocontenida.

- [ ] **Step 1: Write the failing test**

```js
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/template.test.mjs`  
Expected: FAIL por archivos inexistentes.

- [ ] **Step 3: Implement template and styles**

`src/template.html`: documento único con `<header>`, `<nav data-nav hidden>`, `<main data-pages>` y `<footer data-footer>`; el bloque `<!--MENU_DATA-->` queda dentro de un `<script type="application/json">`.  
`src/styles.css`: paleta crema `#f7f5ef` / burdeos `#7a2e3a`, `Georgia` para títulos y `system-ui` para cuerpo, una columna en móvil y dos columnas desde 720 px, estados `:focus-visible`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/template.test.mjs`  
Expected: PASS.

---

### Task 3: Comportamiento de mesa y navegación progresiva

**Files:**
- Create: `src/app.mjs`
- Test: `tests/app.test.mjs`

**Interfaces:**
- Consumes: `URLSearchParams` del navegador y los atributos `data-mesa`, `data-nav`, `data-section`, `data-pages` de la plantilla.
- Produces: `getMesaLabel(search: string) -> string` y bootstrap que solo se ejecuta si existe `document`.

- [ ] **Step 1: Write the failing test**

```js
import { getMesaLabel } from '../src/app.mjs';

test('la mesa aparece solo para números válidos', () => {
  assert.equal(getMesaLabel('?mesa=4'), 'Mesa 4');
  assert.equal(getMesaLabel('?mesa=04'), 'Mesa 4');
  for (const s of ['', '?mesa=abc', '?mesa=0', '?mesa=1000']) {
    assert.equal(getMesaLabel(s), '');
  }
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/app.test.mjs`  
Expected: FAIL porque `src/app.mjs` no existe.

- [ ] **Step 3: Implement `getMesaLabel` y bootstrap in `src/app.mjs`**

Aceptar enteros de 1 a 999 después de quitar ceros a la izquierda. El bootstrap rellena `[data-mesa]`, crea botones de sección, alterna `hidden` en `[data-section]`, y registra el service worker con `navigator.serviceWorker.register('/sw.js')` dentro de `if (typeof document !== 'undefined')`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/app.test.mjs`  
Expected: PASS.

---

### Task 4: Estrategia de caché offline

**Files:**
- Create: `src/sw-core.cjs`
- Create: `src/sw-shell.js`
- Test: `tests/sw-core.test.mjs`

**Interfaces:**
- Consumes: `fetch`, `caches` del navegador.
- Produces: `fetchWithTimeout(fetcher, request, ms) -> Promise<Response>`, `cacheName(version) -> string`, `strategyFor(url) -> 'network-first' | 'cache-first'`.

- [ ] **Step 1: Write the failing test**

```js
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/sw-core.test.mjs`  
Expected: FAIL por módulo inexistente.

- [ ] **Step 3: Implement core y shell**

`src/sw-core.cjs`: define `const DionisioSW = {...}` con `AbortController`, exporta vía `module.exports` bajo guardia `typeof module !== 'undefined'`. `fetchWithTimeout` usa el ms recibido; el shell llama siempre con `1000`. `strategyFor` devuelve `network-first` para navegaciones y `cache-first` para el resto.  
`src/sw-shell.js`: eventos `install`/`activate`/`fetch`, limpia caches viejas y usa `DionisioSW.cacheName('<!--VERSION-->')`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/sw-core.test.mjs`  
Expected: PASS.

---

### Task 5: Build estático y presupuesto de peso

**Files:**
- Create: `src/build.mjs`
- Create: `public/index.html`
- Create: `public/sw.js`
- Create: `public/_headers`
- Modify: `package.json`
- Test: `tests/build.test.mjs`

**Interfaces:**
- Consumes: salidas de Tasks 1–4.
- Produces: `build({ root, out }) -> { version, htmlBytes, gzipBytes }`; `public/index.html`, `public/sw.js`, `public/_headers`.

- [ ] **Step 1: Write the failing test**

```js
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
  assert.ok(r.htmlBytes < 40960, `HTML ${r.htmlBytes} bytes`);
  assert.ok(r.gzipBytes < 15360, `gzip ${r.gzipBytes} bytes`);
  assert.match(readFileSync(`${out}/sw.js`, 'utf8'), /1000/);
  assert.match(readFileSync(`${out}/_headers`, 'utf8'), /Cache-Control: no-cache/);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/build.test.mjs`  
Expected: FAIL porque `src/build.mjs` no existe.

- [ ] **Step 3: Implement `build` in `src/build.mjs`**

Calcular `version` con `createHash('sha256')` sobre el contenido de `menu.json`, CSS, app y shell. Reemplazar los cuatro placeholders por datos, estilos, script y versión. Concatenar `sw-core.cjs` + `sw-shell.js` (reemplazando `<!--VERSION-->`) en `sw.js`. Escribir `_headers` con `no-cache` para `/index.html` y `/sw.js`, e `immutable` para `/assets/*`.

- [ ] **Step 4: Add build script**

En `package.json`, añadir `"build": "node src/build.mjs"`.

- [ ] **Step 5: Run test to verify it passes**

Run: `node --test tests/build.test.mjs`  
Expected: PASS.

---

### Task 6: QR imprimibles por mesa

**Files:**
- Create: `scripts/generate-qr.mjs`
- Create: `public/qr/mesa-01.svg` … `mesa-N.svg`
- Create: `public/qr/mesa-01.png` … `mesa-N.png`
- Modify: `package.json`
- Test: `tests/qr.test.mjs`

**Interfaces:**
- Consumes: `MENU_BASE_URL` y `MESAS` desde `process.env` (defaults `https://menu.example.com/` y `12`).
- Produces: `generate({ baseUrl, count, out }) -> string[]` con rutas relativas escritas.

- [ ] **Step 1: Write the failing test**

```js
import { generate } from '../scripts/generate-qr.mjs';

test('genera un SVG y un PNG por mesa', async () => {
  const out = 'C:/Users/Felipe/AppData/Local/Temp/opencode/carta-qr-test';
  const files = await generate({ baseUrl: 'https://menu.example.com/', count: 3, out });
  assert.equal(files.length, 6);
  const png = readFileSync(`${out}/mesa-01.png`);
  assert.equal(png.subarray(1, 4).toString(), 'PNG');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/qr.test.mjs`  
Expected: FAIL por módulo inexistente.

- [ ] **Step 3: Implement generator**

Instalar `qrcode` como devDependency con `npm install --save-dev qrcode`. `generate` compone `${baseUrl}?mesa=${String(i).padStart(2, '0')}`, usa `QRCode.toString` y `QRCode.toFile` y escribe ambos formatos.

- [ ] **Step 4: Add script and run**

En `package.json`, añadir `"qr": "node scripts/generate-qr.mjs"`.  
Run: `npm run qr`  
Expected: 12 pares SVG/PNG en `public/qr/`.

- [ ] **Step 5: Run test to verify it passes**

Run: `node --test tests/qr.test.mjs`  
Expected: PASS.

---

### Task 7: Entregable, README y verificación final

**Files:**
- Create: `README.md`
- Verify: `public/index.html`, `public/sw.js`, `public/_headers`, `public/qr/`

**Interfaces:**
- Consumes: todo lo anterior.
- Produces: instrucciones de publicación, actualización y handover; verificación manual registrada.

- [ ] **Step 1: Write `README.md`**

Incluir exactamente: qué es el QR, cómo actualizar precios editando `src/menu.json` y corriendo `npm run build && npm run qr`, cómo publicar en Cloudflare Pages, cómo pedir cambios al mantenedor, qué contiene el zip del comprador (`src/`, `public/qr/`, `README.md`), y la nota de dominio provisional.

- [ ] **Step 2: Run all automated checks**

Run: `npm test`  
Expected: PASS para los cinco archivos de test.

- [ ] **Step 3: Build and inspect output**

Run: `npm run build` y `npm run qr`  
Expected: `public/index.html`, `public/sw.js`, `public/_headers` y 12 pares de QR sin salidas remotas.

- [ ] **Step 4: Servir y verificar en navegador**

Run: `python -m http.server 4173 --directory public`  
Expected: `http://localhost:4173/?mesa=4` muestra `Mesa 4`, `http://localhost:4173/` no la muestra; con JS deshabilitado las 9 secciones siguen visibles; tras cargar online y cortar red, recargar abre la carta desde caché.

- [ ] **Step 5: Verificar presupuesto real**

Run: `node -e "import('./src/build.mjs').then(async m=>console.log(await m.build({root:process.cwd(),out:'C:/Users/Felipe/AppData/Local/Temp/opencode/carta-final'})))"`  
Expected: `htmlBytes < 40960` y `gzipBytes < 15360`.

---

## Self-review

- Spec coverage: contenido completo (Task 1), link/QR por mesa (Tasks 3 y 6), peso y cero dependencias (Tasks 2 y 5), offline y actualización (Task 4), híbrido y README (Task 7).
- Step scan: cada paso produce un archivo o una comprobación concreta; sin "handle edge cases" genéricos.
- Type consistency: `getMesaLabel`, `build`, `generate`, `fetchWithTimeout`, `cacheName` y `strategyFor` mantienen los mismos nombres en tests e implementación.
- Review Focus: los cinco casos están fijados en los tests indicados.
- Proportion: el plan decide rutas, firmas, umbrales y contenido de tests; no transcribe cuerpos completos salvo donde el valor exacto importa.
