// node tools/posters/draw.mjs <folder>   draws every paper of posters.html, more.html and big.html into <folder>/<name>.png, tools/posters/age.py makes the picture of the game from them. Needs Playwright and, the first time, the internet for the fonts
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const here = import.meta.dirname, to = resolve(process.argv[2] ?? 'posters-out'), only = process.argv[3]?.split(',');
const FONTS = ['Anton', 'Shrikhand', 'Archivo+Black', 'Archivo:wght@600', 'Archivo:wght@800', 'Roboto+Slab:wght@700', 'Playfair+Display:ital,wght@1,600', 'Playfair+Display:ital,wght@1,700', 'Permanent+Marker', 'Reenie+Beanie', 'Barlow+Condensed:wght@700', 'Rye', 'Limelight', 'Metal+Mania', 'Pirata+One', 'Courier+Prime:wght@700'];   // all under OFL 1.1 or Apache 2.0
const get = url => execFileSync('curl', ['-sfL', '-A', 'Mozilla/5.0', url], { maxBuffer: 1e8 });
mkdirSync(to, { recursive: true });
if (!existsSync(join(to, 'fonts.css'))) writeFileSync(join(to, 'fonts.css'), FONTS.map(f => get('https://fonts.googleapis.com/css2?family=' + f).toString().replace(/url\((https[^)]+)\)/g, (_, u) => `url(data:font/ttf;base64,${get(u).toString('base64')})`)).join('\n'));
const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] }), page = await browser.newPage({ viewport: { width: 2800, height: 1400 }, deviceScaleFactor: 2 });
page.on('pageerror', e => console.log(e.message));
await page.route('**/fonts.css', r => r.fulfill({ contentType: 'text/css', body: readFileSync(join(to, 'fonts.css')) }));
for (const file of ['posters.html', 'more.html', 'big.html']) {
  await page.goto('file://' + join(here, file)); await page.evaluate(() => { document.body.style.background = 'none'; return document.fonts.ready; });
  for (const id of await page.evaluate(() => [...document.querySelectorAll('section')].map(s => s.id))) if (!only || only.includes(id)) await page.locator('#' + id).screenshot({ path: join(to, id + '.png'), omitBackground: true });
}
await browser.close();
