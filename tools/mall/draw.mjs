// Pictures of the Mall: signs, posters and goods, all of them made up.   node tools/mall/draw.mjs <folder>  first makes label.png and latte.png there, then python tools/mall/shots.py <folder>  photographs of a can, cheese and coffee and python tools/mall/sheets.py <folder> icons  pictures of upgrades and achievements, then this again makes
// posters.png, signs.png and goods.png of the sheets in art.html and duel/maps/mall/art.js, where everything is in them. python tools/mall/sheets.py <folder> puts them into the game. Needs Playwright and, the first time, the internet for the fonts
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { extname, join, resolve } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright'), here = import.meta.dirname, home = join(here, '..', '..'), to = resolve(process.argv[2] ?? 'mall-out');
const FONTS = ['Anton', 'Shrikhand', 'Archivo+Black', 'Archivo:wght@600', 'Playfair+Display:ital,wght@0,600;1,600', 'Permanent+Marker', 'Barlow+Condensed:wght@600;700', 'Rye', 'Limelight', 'Courier+Prime:wght@700', 'Bungee', 'Lobster', 'Bebas+Neue', 'Righteous', 'Cormorant+Garamond:wght@600', 'Jost:wght@500;700', 'Special+Elite', 'Fredoka:wght@600'];   // all under OFL 1.1 or Apache 2.0
const get = url => execFileSync('curl', ['-sfL', '-A', 'Mozilla/5.0', url], { maxBuffer: 1e8 });
mkdirSync(to, { recursive: true });
if (!existsSync(join(to, 'fonts.css'))) writeFileSync(join(to, 'fonts.css'), FONTS.map(f => get('https://fonts.googleapis.com/css2?family=' + f).toString().replace(/url\((https[^)]+)\)/g, (_, u) => `url(data:font/ttf;base64,${get(u).toString('base64')})`)).join('\n'));
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 2600, height: 2100 } });
page.on('pageerror', e => console.log(e.message));
// http://art/x is x of this folder, /game/x of the game, /shots/x of <folder>
await page.route('http://art/**', r => { const path = new URL(r.request().url()).pathname.slice(1), file = path === 'fonts.css' ? join(to, path) : path.startsWith('game/') ? join(home, path.slice(5)) : path.startsWith('shots/') ? join(to, path.slice(6)) : join(here, path); return existsSync(file) ? r.fulfill({ body: readFileSync(file), contentType: { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' }[extname(file)] }) : (console.log('missing', path), r.fulfill({ status: 404 })); });
if (!existsSync(join(to, 'can.png'))) {
  await page.goto('http://art/label.html'); await page.evaluate(() => document.fonts.ready);
  for (const id of ['label', 'latte']) await page.locator('#' + id).screenshot({ path: join(to, id + '.png') });
} else {
  await page.goto('http://art/art.html'); await page.evaluate(() => document.fonts.ready); await page.waitForLoadState('networkidle'); await page.evaluate(() => window.fit());
  const art = {};
  for (const id of ['posters', 'signs', 'goods']) {
    await page.locator('#' + id).screenshot({ path: join(to, id + '.png'), omitBackground: true });
    art[id] = await page.evaluate(id => { const s = document.getElementById(id), b = s.getBoundingClientRect(); return Object.fromEntries([...s.children].map(o => { const r = o.getBoundingClientRect(); return [o.id, [r.x - b.x, r.y - b.y, r.width, r.height].map(Math.round)]; }).concat([['size', [b.width, b.height]]])); }, id);
  }
  writeFileSync(join(home, 'duel/maps/mall/art.js'), '// Made by tools/mall/draw.mjs: where each picture is in mall-<sheet>.webp, [x, y, width, height] from the upper left corner\nexport const ART = {\n' + Object.entries(art).map(([id, all]) => `  ${id}: {\n${Object.entries(all).map(([k, v]) => `    '${k}': [${v.join(', ')}]`).join(',\n')}\n  }`).join(',\n') + '\n};\n');
}
await browser.close();
