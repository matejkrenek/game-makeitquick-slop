// Icons of the upgrades of the zombie mode. A weapon and a thing on it is its picture from the loadout, the others are drawn here on a field 24 x 24.
//   upgradeIcon(g, { id, group }, x, y, w, h)
// A new upgrade of arena/upgrades.js needs an entry in ICONS: s = lines, f = filled, c = its own colour, otherwise it has that of its group. No DOM until something is drawn
import { picture } from './cards.js';

const { min, cos, sin, PI } = Math;
const TINTS = { weapon: '#e9efe6', ammo: '#ffb26b', body: '#8fe3a0', move: '#7fd4ff', style: '#ff9bd2', luck: '#ffd95e', curse: '#ff5a3d' };
const HEART = 'M12 21.5C5 16 1.5 12.500 1.500 8A5.300 5.300 0 0 1 12 6.200 5.300 5.300 0 0 1 22.500 8c0 4.500-3.500 8-10.500 13.500z', SHIELD = 'M12 1.500l8.500 3v7c0 5-3.500 9-8.500 11-5-2-8.500-6-8.500-11v-7z';
const star = (n, out, into) => 'M' + Array.from({ length: n * 2 }, (_, i) => { const a = i * PI / n - PI / 2, r = i % 2 ? into : out; return `${(12 + r * cos(a)).toFixed(2)} ${(12 + r * sin(a)).toFixed(2)}`; }).join('L') + 'z';
const dots = (r, ...at) => at.map(([x, y]) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`).join('');

export const ICONS = {
  'hollow-points': { f: 'M7.500 15v-4c0-4 1.200-6.500 2.500-8.500l2 2.500 2-2.500c1.300 2 2.500 4.500 2.500 8.500v4zM7.500 16.500h9v4h-9zM6.500 21.500h11V23h-11z' },
  'quick-hands': { s: 'M20.500 12a8.500 8.500 0 1 1-2.500-6', f: 'M21.500 2v7h-7zM10 8h4l.7 8h-4z' },
  'extended-magazine': { f: 'M4 2h8v11l2 8.500H6L4 13zM18 3h2.200v3.800H24V9h-3.800v3.800H18V9h-3.800V6.800H18z' },
  'steady-grip': { s: 'M5.500 12a6.500 6.500 0 1 0 13 0a6.500 6.500 0 1 0-13 0M12 1v6M12 17v6M1 12h6M17 12h6', f: dots(1.3, [12, 12]) },
  'deep-pockets': { f: 'M3 10h18v8.500a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4zM5 8.500V5l1.700-3.500L8.400 5v3.500zM10.300 8.500V5L12 1.500 13.700 5v3.500zM15.600 8.500V5l1.700-3.500L19 5v3.500z' },
  'thrifty-hands': { s: 'M3.500 13a8.500 8.500 0 0 0 15.500 4M20.500 11A8.500 8.500 0 0 0 5 7', f: 'M22 13.500l-2 6.500-5-4.500zM2 10.500L4 4l5 4.500zM9.800 16v-5l2.200-4 2.200 4v5z' },
  'full-crates': { f: 'M2 10h20v11.500H2zM5 13v5.500h14V13zM4.500 8.500V5.500L6.200 2l1.700 3.500v3zM10.300 8.500V5.500L12 2l1.700 3.500v3zM16.100 8.500V5.500L17.800 2l1.700 3.500v3zM11 13.500h2v1.300h1.300v2H13V18h-2v-1.200H9.700v-2H11z' },
  'supply-line': { f: 'M1 6h13v11H1zM15 9h4l4 4v4h-8z' + dots(2.6, [6, 19], [18, 19]) },
  'scrounger': { s: 'M2.500 10a7.500 7.500 0 1 0 15 0a7.500 7.500 0 1 0-15 0M15.500 15.500L22 22', f: 'M7.800 14V9L10 5l2.200 4v5z' },
  'headhunter': { f: 'M12 1.500c5 0 8.500 3.300 8.500 8 0 3-1.500 5-3.500 6.200V20H7v-4.300C5 14.500 3.500 12.500 3.500 9.500c0-4.700 3.500-8 8.500-8zM9 21h6v2H9z' + dots(2.1, [8.400, 10], [15.600, 10]) },
  'resupply': { f: 'M3 3h18v3H3zM4.500 8h15v14h-15zM7.200 19.500h2.400V14l-1.200-2.500L7.200 14zM10.800 19.500h2.400V14L12 11.500 10.800 14zM14.400 19.500h2.400V14l-1.200-2.500-1.200 2.500z' },
  'lucky-chamber': { s: 'M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0', f: dots(2, [12, 6.300], [17, 9.200], [17, 14.900], [12, 17.700], [7, 14.900], [7, 9.200]) },
  'last-word': { f: 'M8.500 19v-9L12 3.500l3.500 6.500v9zM8 20.500h8v2.500H8z', s: 'M4 4l2 2.500M20 4l-2 2.500M2 10.500h3M22 10.500h-3' },
  'air-drop': { f: 'M1.500 10.500a10.500 9.500 0 0 1 21 0zM8 16h8v7H8z', s: 'M3 11l6 5M21 11l-6 5' },
  'looter': { f: 'M6 11V5.500a1.700 1.700 0 0 1 3.400 0V4a1.700 1.700 0 0 1 3.400 0v1a1.700 1.700 0 0 1 3.400 0v1.500a1.700 1.700 0 0 1 3.300 0V14c0 5-3 8.500-7.500 8.500-4 0-6-2-9-8.500 1-1.500 2.500-1 3 0z' },
  'piercing': { f: 'M1 9h11c5 0 8 1.200 11 3-3 1.800-6 3-11 3H1z', s: 'M12 1v5M15 2.500V7M12 18v5M15 17v4.500' },
  'fire': { c: '#ff8a3d', f: 'M12.500 1c.8 4.500 7 7 7 13.500a7.500 7.500 0 0 1-15 .5c0-3.500 2-5.500 3-8 .9 1.200 1.500 2.500 1.800 4C11.500 9 12.800 5 12.500 1zM12 21.500a3.500 3.500 0 0 0 3.500-3.500c0-2.500-2-3.500-3-5.500-1.500 2-4 3.200-4 5.700A3.500 3.500 0 0 0 12 21.500z' },
  'shock': { c: '#7fc8ff', f: 'M14.500 1L4.500 13.500h6L8.500 23 19.500 9.500h-6.500z' },
  'blast': { c: '#ff6a4d', f: star(9, 11.5, 5.8) + dots(2.6, [12, 12]) },
  'thick-skin': { f: HEART + 'M10.700 8v3.200H7.500v2.600h3.200V17h2.600v-3.200h3.200v-2.600h-3.200V8z' },
  'padding': { s: SHIELD },
  'second-wind': { s: HEART + 'M5.500 12h3.500l1.500-3 2.500 6 1.800-3h3.700' },
  'patch-up': { f: 'M4.200 14.200l10-10a3.900 3.900 0 0 1 5.600 5.600l-10 10a3.900 3.900 0 0 1-5.600-5.600z' + dots(0.9, [10.2, 12], [12, 10.2], [13.8, 12], [12, 13.8]) },
  'medic': { f: 'M9 2h6v7h7v6h-7v7H9v-7H2V9h7z' },
  'riot-vest': { f: 'M5.500 1.500H9c0 3 1.300 4.500 3 4.500s3-1.500 3-4.500h3.500L19 8l2.500 2.500v12h-19v-12L5 8zM7 12v2h10v-2zM7 16.500v2h10v-2z' },
  'second-chance': { c: '#ffd95e', f: 'M12 1.500l8.500 9H15V17H9v-6.500H3.500zM4 19.500h16v3H4z' },
  'light-feet': { f: 'M2 3h5l7 9-7 9H2l7-9zM11 3h5l7 9-7 9h-5l7-9z' },
  'wall-runner': { f: dots(2.4, [8.500, 4]) + 'M20 1h3v22h-3z', s: 'M9 8.500l1.500 6 6 1.500M10.500 14.500L7 18.500l-4.500.500M3.500 11.500l5.500-3 4 3.500 4.500-2' },
  'low-sweep': { f: dots(2.4, [5, 7.5]) + 'M1 20.500h22v2.500H1z', s: 'M6.500 11.500l3 5.500H21M9.500 17l5-4.500 4 1.500M7.500 12.500l5-3' },
  'rebound': { f: 'M20 1h3v22h-3zM2 20.500l1.500-7 4.700 5.300z', s: 'M3 3.500L17.500 10.500 6 16' },
  'shockwave': { f: 'M1 20h22v2.500H1z', s: 'M8.500 17a3.500 3.500 0 0 1 7 0M5 17a7 7 0 0 1 14 0M1.500 17a10.500 10.500 0 0 1 21 0' },
  'showman': { f: star(5, 11.5, 4.8) },
  'flow': { s: 'M2.500 12a9.500 9.500 0 1 0 19 0a9.500 9.500 0 1 0-19 0M12 6v6.500l4.500 2.500' },
  'steel-toe': { f: 'M5 1.500h8V11c3 2 8.500 1.500 9.500 7H5zM5 19.500h17.500v3H5z' },
  'lucky-charm': { c: '#7fe08a', f: dots(4, [7.700, 6.500], [16.300, 6.500], [7.700, 14], [16.300, 14]), s: 'M12 10.500c0 5 .5 8.500 3 12' },
  'second-look': { s: 'M4.500 2.500h15a2 2 0 0 1 2 2v15a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2v-15a2 2 0 0 1 2-2z', f: dots(1.8, [7.500, 7.500], [16.500, 7.500], [12, 12], [7.500, 16.500], [16.500, 16.500]) },
  'team-player': { f: 'M8.500 8.500h7v7h-7z', s: 'M5 8.500L1.500 12L5 15.500M19 8.500L22.500 12L19 15.500' },
  'scavenger': { s: 'M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0', f: 'M9.500 6h5v9h-5zM8.700 16.200h6.600v2H8.700z' },
  'glass-cannon': { f: HEART + 'M12.500 5.500l-3 5 4 2.500-2.500 7 6.500-8-4-2.500 2-3.500z' },
  'dinner-bell': { f: 'M12 1a2 2 0 0 1 2 2c3.500 1 5 4 5 8 0 4 1 5.500 2.500 7.500h-19C4 16.500 5 15 5 11c0-4 1.500-7 5-8a2 2 0 0 1 2-2zM9 20h6a3 3 0 0 1-6 0z' }
};
// What picture of the loadout it is, null = none: 'weapon:ak-47' is the weapon, 'sight:micro:glock-19' the thing, see arena/gear.js
export const pictureOf = id => { const [what, which] = id.split(':'); return which ? what === 'weapon' ? which : `${what}-${which}` : null; };

const made = new Map(), path = d => { if (!made.has(d)) made.set(d, new Path2D(d)); return made.get(d); };
export function upgradeIcon(g, { id, group }, x, y, w, h) {
  const pic = pictureOf(id), icon = ICONS[id];
  if (pic) { picture(g, pic, x, y, w, h); return; }
  if (!icon) return;
  const k = min(w, h) / 24;
  g.save();
  g.translate(x + w / 2 - 12 * k, y + h / 2 - 12 * k); g.scale(k, k);
  g.fillStyle = g.strokeStyle = icon.c ?? TINTS[group] ?? TINTS.weapon;
  if (icon.f) g.fill(path(icon.f), 'evenodd');
  if (icon.s) { g.lineWidth = 1.9; g.lineCap = g.lineJoin = 'round'; g.stroke(path(icon.s)); }
  g.restore();
}
