import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderItem(item) {
  const price = item.price
    ? `<i>${escapeHtml(item.price)}</i>`
    : `<i>${item.prices.map(entry => `<span><small>${escapeHtml(entry.label)}</small>${escapeHtml(entry.price)}</span>`).join('')}</i>`;
  const description = item.description ? `<small>${escapeHtml(item.description)}</small>` : '';
  return `<li><b>${escapeHtml(item.name)}</b>${price}${description}</li>`;
}

function renderGroup(group) {
  return `<section><h3>${escapeHtml(group.title)}</h3><ul class="items">${group.items.map(renderItem).join('')}</ul></section>`;
}

function renderPage(page) {
  return `<section id="pagina-${page.number}" data-section><h2>${page.number} · ${escapeHtml(page.title)}</h2><div class="groups">${page.groups.map(renderGroup).join('')}</div></section>`;
}

export async function build({ root = process.cwd(), out = resolve(root, 'public') } = {}) {
  const read = file => readFileSync(resolve(root, file), 'utf8');
  const menuRaw = read('src/menu.json');
  const menu = JSON.parse(menuRaw);
  const css = read('src/styles.css');
  const app = read('src/app.mjs');
  const core = read('src/sw-core.cjs');
  const shell = read('src/sw-shell.js');
  const template = read('src/template.html');

  const version = createHash('sha256')
    .update(menuRaw)
    .update(css)
    .update(app)
    .update(core)
    .update(shell)
    .digest('hex')
    .slice(0, 12);

  const pages = menu.pages.map(renderPage).join('');
  const footer = menu.brand.footer.map(entry => `<span>${escapeHtml(entry)}</span>`).join('');
  const data = `${JSON.stringify(menu, null, 2).replace(/</g, '\\u003c')}\n`;

  const html = template
    .replace('<!--VERSION-->', version)
    .replace('<!--STYLES-->', css)
    .replace('<!--APP-->', app)
    .replace(/<script type="application\/json" id="menu-data"><!--MENU_DATA--><\/script>/, '')
    .replace(/<main([^>]*data-pages[^>]*)><\/main>/, `<main$1>${pages}</main>`)
    .replace('<footer data-footer></footer>', `<footer>${footer}</footer>`);

  const sw = `${core}\n${shell}`.replaceAll('<!--VERSION-->', version);
  const headers = `/index.html\n  Cache-Control: no-cache\n\n/sw.js\n  Cache-Control: no-cache\n\n/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n`;

  mkdirSync(out, { recursive: true });
  writeFileSync(resolve(out, 'index.html'), html, 'utf8');
  writeFileSync(resolve(out, 'menu.json'), data, 'utf8');
  writeFileSync(resolve(out, 'sw.js'), sw, 'utf8');
  writeFileSync(resolve(out, '_headers'), headers, 'utf8');

  const bytes = Buffer.from(html, 'utf8');
  return { version, htmlBytes: bytes.length, gzipBytes: gzipSync(bytes).length };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = await build();
  console.log(`build ${result.version}: ${result.htmlBytes} bytes HTML, ${result.gzipBytes} bytes gzip`);
}
