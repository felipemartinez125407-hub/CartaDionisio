import QRCode from 'qrcode';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export async function generate({
  out = 'public/qr',
  baseUrl = process.env.MENU_BASE_URL || 'https://menu.example.com/',
  count = Number(process.env.MESAS || 20)
} = {}) {
  mkdirSync(out, { recursive: true });
  const files = [];
  for (let number = 1; number <= count; number += 1) {
    const name = `mesa-${String(number).padStart(2, '0')}.svg`;
    const path = resolve(out, name);
    const url = new URL(`?mesa=${number}`, baseUrl).href;
    const svg = await QRCode.toString(url, {
      type: 'svg',
      margin: 2,
      width: 480,
      color: { dark: '#24211f', light: '#fffefa' }
    });
    const labeled = svg.replace(
      '</svg>',
      `<text x="240" y="470" text-anchor="middle" font-family="sans-serif" font-size="20" fill="#24211f">Mesa ${number}</text></svg>`
    );
    writeFileSync(path, labeled, 'utf8');
    files.push(path);
  }
  return files;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const files = await generate();
  console.log(`QR generados: ${files.length}`);
}
