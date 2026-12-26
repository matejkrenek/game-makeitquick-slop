// What the new look is made of on the canvas, the same as menu/menu.css has for pages: flat slabs with a thin line, dark badges, keys, thick bars. Measures are game pixels, the screen is 360 high
//   slab(g, x, y, w, h, { light, color })   badge(g, text, x, y, { align, color, ink, raw })   key(g, name, x, y)   bar(g, x, y, w, h, share, { color, lost, right })   head(g, text, x, y, { size, color, align })   brass(g, x, y, h)
// The font is Jost: 'small', 'text' and 'num' of ui/draw.js, 'name' = 9 leaned and heavy, 'head' = 24 leaned and heavy
import { TIERS } from '../collection/tiers.js';
import { tr } from '../lang/index.js';
import { flat, lift, measure, write } from './draw.js';

export const BONE = '#e6e4d8', INK = '#1a1a17', HOT = '#e5523f', PAINT = '#b23a2c', GOLD = '#ffc83d', BASE = '#c9c8be', SOFT = 'rgba(230,228,216,.88)', DARK = 'rgba(16,20,14,.86)', EMPTY = 'rgba(16,20,14,.6)';
const { max, min } = Math;

// Dark over the running game, light where the player only reads
export function slab(g, x, y, w, h, { light = false, color = light ? BASE : DARK } = {}) {
  g.fillStyle = color; g.fillRect(x, y, w, h);
  g.strokeStyle = light ? 'rgba(26,26,23,.2)' : 'rgba(230,228,216,.2)'; g.lineWidth = 0.5; g.strokeRect(x + 0.25, y + 0.25, w - 0.5, h - 0.5);
}
// Dark as everything over the running game, darker than a slab, so that it is seen on one
const LABEL = '#12150f', line = (g, x, y, w, h, color) => { g.strokeStyle = color; g.lineWidth = 0.6; g.strokeRect(x + 0.3, y + 0.3, w - 0.6, h - 0.6); };
export const badgeWide = text => measure(text, 'name') + 9;
// A short word on a small dark plate, y = its middle. Returns how wide it is
export function badge(g, text, x, y, { align = 0, color = LABEL, ink = BONE, raw = false } = {}) {
  const w = badgeWide(text), left = x - w * align;
  g.fillStyle = color; g.fillRect(left, y - 6, w, 12); line(g, left, y - 6, w, 12, 'rgba(230,228,216,.3)');
  write(g, text, left + w / 2, y, { font: 'name', align: 0.5, color: ink, shadow: false, raw });
  return w;
}
// share = 0 to 1, lost = what was there a moment ago, right = it is full at the right end
export function bar(g, x, y, w, h, share, { color = BONE, lost = 0, right = false } = {}) {
  const part = (k, c) => { k = max(0, min(1, k)); g.fillStyle = c; g.fillRect(right ? x + w - w * k : x, y, w * k, h); };
  g.fillStyle = EMPTY; g.fillRect(x - 0.5, y - 0.5, w + 1, h + 1);
  if (lost > share) part(lost, HOT);
  part(share, color);
}
// Capitals as in the logo, `size` times the font. Dark ones are on a light slab and have no shadow
export function head(g, text, x, y, { size = 1, color = BONE, align = 0, font = 'head', raw = false } = {}) {
  g.save(); g.translate(x, y); g.scale(size, size); write(g, (raw ? String(text) : tr(text)).toUpperCase(), 0, 0, { font, color, align, raw: true, shadow: color !== INK }); g.restore();
}
// The brass round, x = its left end, y = its middle, h = how high it is. Returns how wide it is
let round = null;
export function brass(g, x, y, h = 12) {
  if (!round) { round = new Image(); round.src = new URL('../menu/pictures/brass.webp', import.meta.url).href; }
  if (!round.complete || !round.naturalWidth) return h * 0.8;
  const w = h * round.naturalWidth / round.naturalHeight;
  lift(g); g.imageSmoothingQuality = 'high'; g.drawImage(round, x, y - h / 2, w, h); flat(g);
  return w;
}
// Paint of a black tile by how rare the thing is: common, rare, epic... dark = the player does not have it
const paints = new Map();
export function paintOf(rarity = 'common', dark = false) {
  const id = rarity + dark;
  if (!paints.has(id)) {
    const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), a = rgb((TIERS.find(t => t.id === rarity) ?? TIERS[0]).tint), b = rgb('#10120f'), k = dark ? 0.3 : 0.42;
    paints.set(id, `rgb(${a.map((v, i) => Math.round(v * k + b[i] * (1 - k)))})`);
  }
  return paints.get(id);
}
