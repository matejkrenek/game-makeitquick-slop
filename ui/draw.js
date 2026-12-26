// What the HUD and the menu draw with: fonts, silhouettes of weapons, soft shadows. Measures are in game pixels, the screen is 360 high
import { drawText, fill as put, measure as wide, wrap as broken } from 'engine';
import { tr } from '../lang/index.js';
import { NEW_HUD } from '../menu/switch.js';

// The HUD is in Saira, menus in Barlow. Both are loaded by index.html. The engine draws its own texts in the first five
const saira = (name, size, weight = 500) => ({ name, family: 'Saira Semi Condensed', weight, size, cap: size * 0.7, line: size * 1.25 });
const barlow = (name, size, weight = 500) => ({ name, family: 'Barlow Condensed', weight, size, cap: size * 0.7, line: size * 1.25 });
// The new menu has one font in two weights, see ui/plates.js. The new HUD has a narrow one
const jost = (name, size, weight = 500) => ({ name, family: 'Jost', weight, size, cap: size * 0.7, line: size * 1.25 }), HEAVY = 'italic 800';
const sofia = (name, size, weight = 600) => ({ name, family: 'Sofia Sans Extra Condensed', weight, size, cap: size * 0.7, line: size * 1.2 });
export const fonts = {
  small: saira('Small', 8), text: saira('Text', 9.5), big: saira('Large', 15, 600), digits: saira('Digits', 8, 600), num: saira('Numbers', 20, 600),
  menu: barlow('Menu', 11.5), 'menu-small': barlow('Menu, small', 8.5), 'menu-item': barlow('Menu item', 15), 'menu-on': barlow('Menu item, chosen', 15, 600), 'menu-title': barlow('Menu title', 26, 600), 'menu-name': barlow('Name of the game', 34, 600), 'menu-play': barlow('Play', 25, 600),
  ...NEW_HUD && { small: sofia('Small', 9), text: sofia('Text', 10), big: sofia('Large', 16, 800), digits: sofia('Digits', 9, 800), num: sofia('Numbers', 22, HEAVY) },
  'hud-name': sofia('Name on the HUD', 11, 800), 'hud-num': sofia('Number on the HUD', 15, HEAVY), 'hud-caps': sofia('Capitals on the HUD', 9.5, HEAVY), 'hud-title': sofia('Message on the HUD', 12.5, HEAVY), about: jost('About an upgrade', 6.27), 'about-name': jost('Name of an upgrade', 7.2, HEAVY),
  name: jost('Name', 9, HEAVY), head: jost('Heading', 24, HEAVY)   // of the new menu, see ui/cast.js and ui/plates.js
};
// LIME = good or the player's own, WARM = careful, RED = bad
export const [PALE, LIME, WARM, RED] = NEW_HUD ? ['#e6e4d8', '#74c3ff', '#ff9d4d', '#e5523f'] : ['#e9efe6', '#c9ff5e', '#ffb26b', '#ff5a3d'];

// All of these take a text in English and show it in the language of the player (lang/index.js). raw = it is a name that somebody wrote, it stays as it is
export const measure = (text, font) => wide(tr(text), font);
export const wrap = (text, font, width) => broken(tr(text), font, width);
export const fill = (text, data) => put(tr(text), data);   // {name} is a value of the data
// Text with a soft shadow, so that it can be read over a white wall too. x is its left end, middle or right end by align
export function write(g, text, x, y, { font = 'small', color = PALE, align = 0, shadow = true, raw = false } = {}) {
  if (shadow) lift(g);
  drawText(g, raw ? text : tr(text), x - 300 * align, y - 10, 300, 20, { font, color, align, edge: 'none' });
  if (shadow) flat(g);
}
// As much of a text as fits into a width, it is not translated here
export function fitText(text, font, width) {
  if (wide(text, font) <= width) return text;
  let n = text.length;
  while (n > 1 && wide(text.slice(0, n) + '…', font) > width) n--;
  return text.slice(0, n).trimEnd() + '…';
}
export function lift(g) { g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = 2.4 * g.getTransform().a; g.shadowOffsetY = 0.4 * g.getTransform().a; }
export function flat(g) { g.shadowColor = 'transparent'; g.shadowBlur = g.shadowOffsetY = 0; }

// Side pictures made by tools/ui/silhouettes.mjs. A weapon without one is written by its name
const pictures = new Map();
function pictureOf(id) {
  let img = pictures.get(id);
  if (!img) { img = new Image(); img.src = new URL(`./pictures/${id}.png`, import.meta.url).href; pictures.set(id, img); }
  return img.complete && img.naturalWidth ? img : null;
}
// `w` wide, but no more than `h` high, from its right end or its middle by align. Returns how wide it is
export function silhouette(g, id, x, y, w, h, align = 1) {
  const img = pictureOf(id);
  if (!img) return 0;
  const k = Math.min(w / img.naturalWidth, h / img.naturalHeight), iw = img.naturalWidth * k, ih = img.naturalHeight * k;
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, x - iw * align, y - ih / 2, iw, ih);
  return iw;
}
export const capWidth = key => NEW_HUD ? Math.max(11, 6 + wide(tr(key), 'digits')) : Math.max(11, 6 + tr(key).length * 4.6);
// A key as it looks on the keyboard, returns how wide it is
export function keycap(g, key, x, y) {
  const w = capWidth(key);
  if (NEW_HUD) { lift(g); g.fillStyle = '#12150f'; g.fillRect(x, y - 5.5, w, 11); flat(g); g.strokeStyle = 'rgba(230,228,216,.55)'; g.lineWidth = 0.6; g.strokeRect(x + 0.3, y - 5.2, w - 0.6, 10.4); write(g, key, x + w / 2, y, { font: 'digits', align: 0.5, shadow: false }); return w; }
  g.fillStyle = 'rgba(12,15,13,.8)'; g.strokeStyle = 'rgba(233,239,230,.75)'; g.lineWidth = 0.6;
  g.beginPath(); g.roundRect(x, y - 5.5, w, 11, 1.6); g.fill(); g.stroke();
  write(g, key, x + w / 2, y, { font: 'digits', align: 0.5, shadow: false });
  return w;
}
