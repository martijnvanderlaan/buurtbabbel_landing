// Bekijk tekeningen zoals de site ze tekent: overdag, bij zonsondergang en 's avonds, in elk seizoen.
//
//   npm run bekijk -- uit.png                          alle tekeningen
//   npm run bekijk -- uit.png terrace2 dog tree         alleen deze, groot en in elk licht
//
// Gebruikt de Chrome die al op de machine staat (CHROME_PATH) en playwright-core uit tools/site (npm ci).

import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const street = resolve(here, '../../assets/street');
const { chromium } = createRequire(join(here, '../site/'))('playwright-core');
const [out = 'tekeningen.png', ...names] = process.argv.slice(2);

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const page = await browser.newPage();
page.on('pageerror', error => {
  console.error(error);
  process.exitCode = 1;
});
await page.route('http://straat.test/**', route => {
  const file = new URL(route.request().url()).pathname.slice(1);
  if (!file) return route.fulfill({ contentType: 'text/html', body: '<!doctype html>' });
  return route.fulfill({ contentType: file.endsWith('.js') ? 'text/javascript' : 'application/json', body: readFileSync(join(street, file)) });
});
await page.goto('http://straat.test/');
const picture = await page.evaluate(
  async ([wanted, all]) => {
    const { Brush, lightAt, loadStreet } = await import('/street.js');
    await loadStreet('/street.json');
    const names = wanted.length ? wanted : all;
    const LIGHTS = wanted.length
      ? [
          [35, 'winter'],
          [35, 'spring'],
          [35, 'summer'],
          [35, 'autumn'],
          [2, 'summer'],
          [-12, 'winter'],
        ]
      : [[35, 'summer']];
    const box = wanted.length ? 260 : 130;
    const columns = wanted.length ? LIGHTS.length : 14;
    const rows = Math.ceil((names.length * LIGHTS.length) / columns);
    const canvas = document.createElement('canvas');
    const brush = new Brush(canvas);
    brush.fit(columns * box, rows * box, 2);
    // Eerst op een kladblad, om te zien hoe groot een tekening is: een huis begint links, een buur staat in het midden.
    const scratch = new Brush(document.createElement('canvas'));
    const SIZE = 900;
    scratch.fit(SIZE, SIZE, 1);
    const measure = (name, light) => {
      scratch.begin({ light, date: new Date(), time: 2, live: true });
      scratch.draw(name, SIZE * 0.4, SIZE * 0.7, 1);
      const { data } = scratch.ctx.getImageData(0, 0, SIZE, SIZE);
      let [left, top, right, bottom] = [SIZE, SIZE, 0, 0];
      for (let i = 3; i < data.length; i += 4) {
        if (data[i] < 9) continue;
        const x = ((i - 3) / 4) % SIZE;
        const y = Math.floor((i - 3) / 4 / SIZE);
        [left, top, right, bottom] = [Math.min(left, x), Math.min(top, y), Math.max(right, x), Math.max(bottom, y)];
      }
      return { x: (left + right) / 2 - SIZE * 0.4, y: (top + bottom) / 2 - SIZE * 0.7, size: Math.max(right - left, bottom - top) };
    };
    names.forEach((name, n) => {
      const { x: middle, y: center, size } = measure(name, lightAt(...LIGHTS.at(0)));
      const scale = Math.min(2.4, (box - 44) / size);
      LIGHTS.forEach(([elevation, season], l) => {
        const i = n * LIGHTS.length + l;
        const x = (i % columns) * box;
        const y = Math.floor(i / columns) * box;
        brush.begin({ light: lightAt(elevation, season), date: new Date(), time: 2, live: true, clear: i === 0 });
        const { ctx } = brush;
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y, box - 4, box - 4);
        ctx.clip();
        ctx.fillStyle = elevation < 0 ? '#1B4555' : '#F1EBE1';
        ctx.fillRect(x, y, box, box);
        brush.draw(name, x + box / 2 - middle * scale, y + box / 2 + 6 - center * scale, scale);
        ctx.fillStyle = elevation < 0 ? '#fff' : '#1F1813';
        ctx.font = '11px system-ui';
        ctx.fillText(name, x + 6, y + 14);
        ctx.restore();
      });
    });
    return canvas.toDataURL('image/png');
  },
  [names, Object.keys(JSON.parse(readFileSync(join(street, 'street.json'), 'utf8')).art)],
);
writeFileSync(out, Buffer.from(picture.split(',')[1], 'base64'));
console.log(out);
await browser.close();
