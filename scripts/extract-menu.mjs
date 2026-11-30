import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');

function getScript(html, type) {
  const match = html.match(new RegExp(`<script type="${type}"[^>]*>([\\s\\S]*?)<\\/script>`, 'i'));
  return match ? match[1].trim() : '';
}

function decodeEntities(value) {
  return value
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)));
}

function clean(value, brSeparator = ' ') {
  return decodeEntities(
    value
      .replace(/<br\s*\/?>/gi, brSeparator)
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  );
}

function decodePayload(entry) {
  const bytes = Buffer.from(entry.data, 'base64');
  return (entry.compressed ? gunzipSync(bytes) : bytes).toString('utf8');
}

function parseRows(section, className, headers) {
  const rowPattern = new RegExp(`<p class="${className}"[^>]*>([\\s\\S]*?)<\\/p>`, 'g');
  const matches = [...section.matchAll(rowPattern)];
  return matches.map((match, index) => {
    const spans = [...match[1].matchAll(/<span[^>]*>([\s\S]*?)<\/span>/g)]
      .map(span => clean(span[1]));
    const item = { name: spans.shift() };
    const prices = spans.map((price, i) => ({
      label: headers[i] ?? `Precio ${i + 1}`,
      price
    }));
    if (headers.length && prices.length === headers.length) {
      item.prices = prices;
    } else if (prices.length === 1) {
      item.price = prices[0].price;
    } else if (prices.length) {
      item.prices = prices;
    }
    const next = matches[index + 1]?.index ?? section.length;
    const after = section.slice(match.index + match[0].length, next);
    const description = after.match(/<div class="d[^"]*"[^>]*>([\s\S]*?)<\/div>/);
    if (description) item.description = clean(description[1]);
    return item;
  });
}

function parsePage(html, number) {
  const title = clean(html.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '');
  const name = clean(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? '');
  const subtitle = clean(html.match(/<div class="sub"[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? '');
  const footer = html.match(/<footer[^>]*>([\s\S]*?)<\/footer>/)?.[1] ?? '';
  const footerText = [...footer.matchAll(/<span[^>]*>([\s\S]*?)<\/span>/g)]
    .map(span => clean(span[1]));

  const groups = [...html.matchAll(/<section[^>]*>([\s\S]*?)<\/section>/g)].map(section => {
    const body = section[1];
    const heading = clean(body.match(/<h2[^>]*>([\s\S]*?)<\/h2>/)?.[1] ?? '');
    const headers = [...body.matchAll(/<span class="h"[^>]*>([\s\S]*?)<\/span>/g)]
      .map(match => clean(match[1], ' / '));
    const items = [
      ...parseRows(body, 'i', []),
      ...parseRows(body, 'z', headers)
    ];
    return headers.length ? { title: heading, headers, items } : { title: heading, items };
  });

  return { number, title, name, subtitle, footer: footerText, groups };
}

export function extractMenu(html) {
  const manifest = JSON.parse(getScript(html, '__bundler/manifest'));
  const order = JSON.parse(getScript(html, '__bundler/page_order'));
  const pages = order.map((id, index) => {
    const bundle = decodePayload(manifest[id]);
    const templateRaw = getScript(bundle, '__bundler/template');
    return parsePage(JSON.parse(templateRaw), index + 1);
  });
  const first = pages[0];
  return {
    brand: { name: first.name, subtitle: first.subtitle, footer: first.footer },
    pages: pages.map(({ number, title, groups }) => ({ number, title, groups }))
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const html = readFileSync(resolve(root, 'Carta Dionisio.html'), 'utf8');
  const output = resolve(root, 'src/menu.json');
  mkdirSync(dirname(output), { recursive: true });
  writeFileSync(output, `${JSON.stringify(extractMenu(html), null, 2)}\n`, 'utf8');
}
