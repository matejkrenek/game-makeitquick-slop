// Pictures in the hospital, made once for the page: `posters` and `posters2` hang on walls and lie on tables (posters.webp and posters2.webp, made by tools/posters), `shown` shines by itself (coloured glass), `films` are real X-rays on a lamp, `goods` are what the vending machine sells
//   kit.put(sheetOf(3), sheet(3, 0.42, 0.56), at, { uv: 'own' });   kit.put('shown', lit(LIT.window, 0.86, 1.48), at, { uv: 'own' });   kit.put('films', film(FILMS.chest, 0.42, 0.52), at, { uv: 'own' });   kit.put('telly', telly('old', 0.5, 0.4), at, { uv: 'own' })
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { NOISE, canvasTexture, dice } from '../../duel/maps/large/kit.js';
import { photo } from '../../duel/maps/surfaces/photo.js';

const { PI, sin, cos, floor } = Math, FONT = '"Barlow Condensed", "Arial Narrow", sans-serif';
// Papers and signs, in the order of the pictures. In the first one 12 big ones, 4 in a row, then drawings of children, 5 in a row. In the second one 30 of them, 6 in a row, the last four are signs of metal
export const SHEETS = { eyes: 0, smoking: 1, calendar: 2, voltage: 3, danger: 4, pills: 5, scale: 6, grass: 7, stare: 8, straftat: 9, mac: 10, gold: 11, house: 12, family: 13, monster: 14, dino: 15, bed: 16, rainbow: 17, cat: 18, needle: 19, robot: 20,
  skill: 21, mewing: 22, wifi: 23, milk: 24, energy: 25, jab: 26, aura: 27, delulu: 28, rizz: 29, rot: 30, legday: 31, hydrate: 32, kidney: 33, bitr: 34, reviews: 35, wanted: 36, film: 37, basement: 38, band: 39, ai: 40, shrimp: 41, paylater: 42, diploma: 43, employee: 44, menu: 45, slivovice: 46, bite: 47, parking: 48, fire: 49, feed: 50 };
export const DRAWINGS = Object.values(SHEETS).slice(12, 21), PLATES = Object.values(SHEETS).slice(47);
export const sheetOf = i => i < 21 ? 'posters' : 'posters2';   // the material of a paper
// Advertisements and jokes. BORROWED are those about somebody else's game or joke: with false here none of them hangs anywhere, before the game is sold without a permission
const BORROWED = true;
export const ADS = [SHEETS.pills, SHEETS.scale, SHEETS.grass, SHEETS.stare, ...BORROWED ? [SHEETS.straftat, SHEETS.mac, SHEETS.gold] : [], ...Object.values(SHEETS).slice(21, 47)];
export const LIT = { window: 0 }, FILMS = { chest: 0, skull: 1, hand: 2, brain: 3 };
const cut = (g, i, cols, rows) => { const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, (i % cols + 0.004 + uv.getX(k) * 0.992) / cols, 1 - (floor(i / cols) + 0.996 - uv.getY(k) * 0.992) / rows); return g; };
// A paper of 3 : 4, w x h metres. It is bent a little, `bend` = how far its corners stand off, in metres
export function sheet(i, w, h, bend = 0) {
  const n = bend ? 6 : 1, g = new THREE.PlaneGeometry(w, h, n, n), { position: p, uv } = g.attributes, [x, y, a, b] = i > 20 ? [(i - 21) % 6 / 6, floor((i - 21) / 6) / 5, 1 / 6, 1 / 5] : i < 12 ? [i % 4 / 4, floor(i / 4) / 4, 1 / 4, 1 / 4] : [(i - 12) % 5 / 5, 3 / 4 + floor((i - 12) / 5) / 8, 1 / 5, 1 / 8];
  for (let k = 0; k < uv.count; k++) { const u = uv.getX(k) * 2 - 1, v = uv.getY(k) * 2 - 1; if (bend) p.setZ(k, bend * (0.25 * (1 - u * u) * (1 + 0.6 * v) + (u * v * (i % 2 ? 1 : -1) > 0 ? (u * v) ** 4 : 0))); uv.setXY(k, x + a * (0.002 + uv.getX(k) * 0.996), 1 - y - b * (0.998 - uv.getY(k) * 0.996)); }
  if (bend) g.computeVertexNormals();
  return g;
}
export const lit = (i, w, h) => cut(new THREE.PlaneGeometry(w, h), i, 1, 1);
export const film = (i, w, h) => cut(new THREE.PlaneGeometry(w, h), i, 2, 2);   // 0.42 x 0.52

// The screen of a television without a signal: 'old' = snow, 'flat' = words that float over blue. u from 2 on says that it is the flat one
export const telly = (kind, w, h) => { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setX(k, uv.getX(k) + (kind === 'flat' ? 2 : 0)); return g; };

// Coloured glass of a chapel, 200 x 200
function shown(g, w, h) {
  const rnd = dice(77), line = (points, width, c) => { g.strokeStyle = c; g.lineWidth = width; g.lineCap = g.lineJoin = 'round'; g.beginPath(); points.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.stroke(); };
  g.scale(w / 200, h / 200); g.fillStyle = '#0a0c10'; g.fillRect(0, 0, 200, 200); const c = ['#a3261a', '#1f4f9a', '#c9962c', '#2a7a4a', '#5a2a7a', '#b8602a']; for (let j = 0; j < 10; j++) for (let i = 0; i < 8; i++) { const k = 3; g.fillStyle = rnd.pick(c); g.globalAlpha = rnd.of(0.45, 1); g.beginPath(); g.moveTo(i * 25 + k, j * 20 + k); g.lineTo(i * 25 + 23, j * 20 + k); g.lineTo(i * 25 + 23, j * 20 + 18); g.lineTo(i * 25 + k, j * 20 + 18); g.fill(); } g.globalAlpha = 1; line([[100, 22], [100, 178]], 28, '#0a0c10'); line([[50, 72], [150, 72]], 28, '#0a0c10'); line([[100, 24], [100, 176]], 18, '#e8c766'); line([[52, 72], [148, 72]], 18, '#e8c766');
}

// ---- What the vending machine sells ----
// All of it is one picture, 8 x 2 cells of 256 x 512, and it shines by itself, as the light in the machine would show it: kit.put('goods', ware(0), at, { uv: 'own' }). In a pack or a box the picture is its front, in a tin or a bottle all that is seen of it from the front.
// form = pack (a bag with welded ends), tin (turned, `side` = [height, radius] in shares of h and w / 2) or crate. w, h, d in metres
const CAN = [[0, 0.8], [0.04, 1], [0.86, 1], [0.95, 0.84], [1, 0.84], [0.985, 0.76]], FLASK = [[0, 0.8], [0.03, 1], [0.3, 1], [0.33, 0.94], [0.36, 1], [0.6, 1], [0.7, 0.86], [0.82, 0.42], [0.88, 0.38], [0.885, 0.46], [1, 0.46]];
export const GOODS = [
  { form: 'pack', w: 0.128, h: 0.178, d: 0.05 }, { form: 'pack', w: 0.128, h: 0.178, d: 0.05 }, { form: 'pack', w: 0.128, h: 0.178, d: 0.05 }, { form: 'pack', w: 0.128, h: 0.178, d: 0.05 },
  { form: 'pack', w: 0.046, h: 0.14, d: 0.022 }, { form: 'pack', w: 0.046, h: 0.14, d: 0.022 }, { form: 'pack', w: 0.046, h: 0.14, d: 0.022 },
  { form: 'crate', w: 0.084, h: 0.128, d: 0.034 }, { form: 'crate', w: 0.084, h: 0.128, d: 0.034 }, { form: 'pack', w: 0.09, h: 0.132, d: 0.036 },
  { form: 'tin', w: 0.064, h: 0.12, side: CAN }, { form: 'tin', w: 0.064, h: 0.12, side: CAN }, { form: 'tin', w: 0.054, h: 0.146, side: CAN }, { form: 'tin', w: 0.064, h: 0.205, side: FLASK }, { form: 'tin', w: 0.064, h: 0.205, side: FLASK }
];
// The last cell is what belongs to the machine: [x, y, w, h] in it
const FITTINGS = { white: [8, 8, 40, 40], strip: [0, 62, 6, 28], keys: [0, 100, 128, 260], name: [0, 370, 256, 60], coin: [136, 100, 112, 260] };
export const PRICES = ['1.20', '1.50', '0.90', '2.00'];
PRICES.forEach((_, i) => { FITTINGS['price' + i] = [8 + i * 64, 62, 48, 28]; });
const inCell = (g, i, [x, y, w, h] = [0, 0, 256, 512]) => { const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, (i % 8 + (x + 1 + uv.getX(k) * (w - 2)) / 256) / 8, 1 - (floor(i / 8) + (y + 1 + (1 - uv.getY(k)) * (h - 2)) / 512) / 2); return g; };
// Light in the machine comes from above and in front, and little of it gets to the back. The machine looks to +z, dim = 1 in front, less behind
function lightened(g, dim) { const n = g.attributes.normal, c = new Float32Array(n.count * 3); for (let k = 0; k < n.count; k++) c.fill(dim * (0.34 + 0.4 * Math.max(0, n.getZ(k)) + 0.38 * Math.max(0, n.getY(k)) + 0.08 * n.getX(k)), k * 3, k * 3 + 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }
export const fitting = (what, w, h, dim = 1) => lightened(inCell(new THREE.PlaneGeometry(w, h), 15, FITTINGS[what]), dim);
export const lining = (g, dim = 1) => lightened(inCell(g, 15, FITTINGS.white), dim);
// One of GOODS around the middle of its bottom, only what is seen from the front. seed = any number, no two bags are creased the same
export function ware(i, dim = 1, seed = 0) {
  const { form, w, h, d, side } = GOODS[i];
  let g;
  if (form === 'tin') {
    g = new THREE.LatheGeometry(side.map(([y, r]) => new THREE.Vector2(Math.max(r * w / 2, 1e-4), y * h)), 12, -PI / 2, PI);
    const { position: p, uv } = g.attributes; for (let k = 0; k < p.count; k++) uv.setXY(k, 0.5 + p.getX(k) / w, p.getY(k) / h);
    const [y, r] = side.at(-1), lid = new THREE.CircleGeometry(r * w / 2, 14).rotateX(-PI / 2).translate(0, y * h, 0); for (let k = 0; k < lid.attributes.uv.count; k++) lid.attributes.uv.setXY(k, 0.36, 0.95);
    g = mergeGeometries([g, lid]);
  } else if (form === 'crate') {
    g = new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0);
    const uv = g.attributes.uv; for (let k = 0; k < 24; k++) if (k < 16 || k > 19) uv.setXY(k, 0.03, 0.03 + 0.02 * uv.getY(k));   // its sides have the colour of its edge
  } else {
    const nx = w > 0.06 ? 8 : 4, ny = w > 0.06 ? 10 : 8; g = new THREE.PlaneGeometry(w, h, nx, ny).translate(0, h / 2, 0);
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const u = p.getX(k) / w * 2, v = p.getY(k) / h * 2 - 1, end = Math.max(0, 1 - (Math.abs(v) / 0.9) ** 4), full = Math.sqrt(Math.max(0, 1 - u * u)) * Math.sqrt(end);
      p.setZ(k, d / 2 * full + d * 0.07 * full * (sin(u * 6 + v * 4 + seed) + sin(v * 9 - u * 5 + seed * 2)) + (end ? 0 : 0.002 * sin(u * 14 + seed)));
      p.setX(k, p.getX(k) * (1 - 0.07 * end));   // a full bag is narrower than its welded ends
    }
    g.computeVertexNormals();
  }
  return lightened(inCell(g, i), dim);
}
function goods(g) {
  const rnd = dice(4242), box = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, oval = (x, y, a, b, c, turn = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, turn, 0, 7); g.fill(); }, path = (points, c) => { g.fillStyle = c; g.beginPath(); for (const p of points) g.lineTo(...p); g.fill(); };
  const say = (t, x, y, size, c, { max = 220, turn = 0, edge } = {}) => { g.save(); g.translate(x, y); g.rotate(turn); g.font = `900 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; if (edge) { g.lineJoin = 'round'; g.lineWidth = size * 0.2; g.strokeStyle = edge; g.strokeText(t, 0, 0, max); } g.fillStyle = c; g.fillText(t, 0, 0, max); g.restore(); };
  const down = (...stops) => { const s = g.createLinearGradient(0, 0, 0, 512); stops.forEach((c, i) => s.addColorStop(i / (stops.length - 1), c)); g.fillStyle = s; g.fillRect(0, 0, 256, 512); };
  // Light on foil, in stripes from the top to the bottom, and the welded ends of a bag
  const foil = (power = 0.16) => { for (let i = 0; i < 9; i++) { const x = rnd() * 256, w = rnd.of(8, 34), s = g.createLinearGradient(x, 0, x + w, 0); s.addColorStop(0, 'rgba(255,255,255,0)'); s.addColorStop(0.5, rnd() < 0.6 ? `rgba(255,255,255,${power})` : `rgba(0,0,0,${power})`); s.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s; g.fillRect(x, 0, w, 512); } };
  const welds = (size = 26) => { for (const y of [0, 512 - size]) for (let x = 0; x < 256; x += 8) { box('rgba(255,255,255,0.28)', x, y, 3, size); box('rgba(0,0,0,0.28)', x + 4, y, 3, size); } };
  const chip = (x, y, r, turn, c = '#e8b23c') => { oval(x, y + 5, r, r * 0.72, 'rgba(0,0,0,0.3)', turn); oval(x, y, r, r * 0.72, '#b87a1c', turn); oval(x - 1, y - 2, r * 0.94, r * 0.65, c, turn); oval(x - r * 0.2, y - r * 0.18, r * 0.5, r * 0.22, 'rgba(255,240,170,0.55)', turn); for (let i = 0; i < 6; i++) oval(x + rnd.of(-0.6, 0.6) * r, y + rnd.of(-0.4, 0.4) * r, 2, 2, 'rgba(140,70,10,0.6)'); };
  const crisps = (name, taste, a, b, extra, c) => () => {
    down(a, b, a); path([[0, 90], [256, 50], [256, 205], [0, 245]], 'rgba(255,255,255,0.94)'); say(name, 128, 148, 88, a, { turn: -0.155, max: 226 }); say(taste, 128, 262, 36, '#fff', { max: 214 });
    for (const [x, y, r, t] of [[70, 408, 42, 0.4], [186, 414, 44, -0.5], [128, 372, 46, 0.1], [104, 442, 40, -0.2], [168, 354, 34, 0.8]]) chip(x, y, r, t, c); extra(); say('60 g', 222, 474, 20, '#fff', { max: 50 }); foil(); welds();
  };
  // A bar stands on its end, so its name goes up
  const sweet = (name, a, b, ink, inside) => () => { down(a, b, a); box('rgba(255,255,255,0.18)', 26, 0, 12, 512); box('rgba(0,0,0,0.18)', 218, 0, 12, 512); say(name, 112, 262, 122, ink, { turn: -PI / 2, max: 390, edge: b }); say(inside, 194, 262, 34, ink, { turn: -PI / 2, max: 340 }); foil(0.2); welds(36); };
  const metal = () => { box('#c4cacc', 0, 0, 256, 68); box('#8b9396', 0, 58, 256, 10); box('#b4babc', 0, 496, 256, 16); }, around = () => { const s = g.createLinearGradient(0, 0, 256, 0); for (const [k, c] of [[0, 'rgba(0,0,0,0.6)'], [0.2, 'rgba(0,0,0,0.05)'], [0.3, 'rgba(255,255,255,0.42)'], [0.4, 'rgba(255,255,255,0.02)'], [0.75, 'rgba(0,0,0,0.05)'], [1, 'rgba(0,0,0,0.65)']]) s.addColorStop(k, c); g.fillStyle = s; g.fillRect(0, 0, 256, 512); };
  const drink = (a, b, draw) => () => { down(a, b); draw(); metal(); around(); };
  const flask = (liquid, cap, label, draw) => () => { down(liquid, liquid); box('rgba(255,255,255,0.3)', 0, 60, 256, 78); box(cap, 0, 0, 256, 60); for (let x = 0; x < 256; x += 12) box('rgba(0,0,0,0.25)', x, 4, 4, 48); box(label, 0, 208, 256, 156); draw(); for (const y of [392, 424, 456]) { box('rgba(255,255,255,0.22)', 0, y, 256, 5); box('rgba(0,0,0,0.2)', 0, y + 6, 256, 6); } around(); };
  const drop = (x, y, r, c) => { oval(x, y, r, r, c); path([[x - r * 0.93, y - r * 0.4], [x, y - r * 2.1], [x + r * 0.93, y - r * 0.4]], c); };
  const all = [
    crisps('KRASP', 'SALTED', '#b51f1c', '#e0432a', () => {}),
    crisps('KRASP', 'PAPRIKA', '#c4620c', '#f09a22', () => { path([[196, 296], [232, 290], [240, 320], [214, 362], [198, 330]], '#c4231a'); box('#3f8a3a', 208, 276, 9, 20); }, '#e88a34'),
    crisps('KRASP', 'ONION & CREAM', '#1f6b3a', '#3fa35a', () => { for (const r of [30, 21, 12]) { g.strokeStyle = '#f0f4e0'; g.lineWidth = 5; g.beginPath(); g.arc(46, 326, r, 0, 7); g.stroke(); } }, '#ecc65c'),
    () => { down('#191a2c', '#3a2a6a', '#191a2c'); path([[20, 60], [236, 40], [226, 190], [30, 206]], '#f2c21c'); say('TORTO', 128, 124, 92, '#191a2c', { turn: -0.08, max: 190 }); say('NACHO CHEESE', 128, 240, 36, '#f2c21c'); for (const [x, y, t] of [[74, 390, 0.2], [180, 396, 1.1], [128, 344, 2.2], [122, 432, 0.7]]) { const q = (r, dy = 0) => [0, 1, 2].map(i => [x + r * cos(t + i * 2.094), y + dy + r * sin(t + i * 2.094)]); path(q(54, 5), 'rgba(0,0,0,0.4)'); path(q(52), '#c4761a'); path(q(46), '#eba030'); for (let i = 0; i < 8; i++) oval(x + rnd.of(-18, 18), y + rnd.of(-18, 18), 2.5, 2.5, '#b3421a'); } foil(); welds(); },
    sweet('KOKO', '#4a1d10', '#7a3018', '#ffd98a', 'MILK CHOCOLATE'), sweet('NUGGO', '#c98a10', '#f0b82a', '#5a1408', 'PEANUT & CARAMEL'), sweet('POLAR', '#1c4f9a', '#3a86d0', '#ffffff', 'COCONUT'),
    () => { down('#e8dcc0', '#d8c294'); box('#8a2a1c', 0, 0, 256, 128); say('DR. CRUMB', 128, 48, 58, '#fff3d8'); say('BUTTER BISCUITS', 128, 98, 30, '#f2c878'); for (const [x, y] of [[84, 230], [172, 262], [92, 344], [180, 384], [90, 440]]) { oval(x, y + 6, 54, 54, 'rgba(60,30,0,0.35)'); oval(x, y, 54, 54, '#b8752a'); oval(x, y, 47, 47, '#dca252'); for (let i = 0; i < 9; i++) oval(x + 30 * cos(i * 0.7), y + 30 * sin(i * 0.7), 4, 4, '#a8662a'); oval(x, y, 5, 5, '#a8662a'); } },
    () => { down('#f0f2ee', '#cfe2d8'); box('#1f7a72', 0, 130, 256, 150); say('PLASTERS', 128, 182, 60, '#fff'); say('20 PIECES', 128, 242, 36, '#cdeee6'); box('#c4261a', 104, 22, 48, 88); box('#c4261a', 84, 42, 88, 48); for (const [y, t] of [[352, -0.25], [434, 0.18]]) { g.save(); g.translate(128, y); g.rotate(t); g.fillStyle = '#d8a27a'; g.beginPath(); g.roundRect(-88, -24, 176, 48, 24); g.fill(); box('#eed0b0', -30, -20, 60, 40); g.restore(); } },
    () => { down('#8a1f5a', '#d84a8a', '#8a1f5a'); say('GUMMY', 128, 88, 80, '#fff', { edge: '#5a1038' }); say('BRAINS', 128, 158, 80, '#ffe46a', { edge: '#5a1038' }); for (const [x, y, c] of [[70, 262, '#e8443a'], [176, 254, '#f2b02a'], [122, 336, '#5ac04a'], [200, 360, '#e8443a'], [56, 392, '#f2b02a'], [138, 432, '#e87ab8']]) { oval(x, y + 5, 40, 32, 'rgba(0,0,0,0.3)'); oval(x, y, 40, 32, c); g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y - 31); g.lineTo(x, y + 31); for (const s of [-1, 1]) for (const k of [-12, 8]) { g.moveTo(x + s * 32, y + k); g.quadraticCurveTo(x + s * 16, y + k + 12, x + s * 10, y + k - 6); } g.stroke(); oval(x - 14, y - 16, 12, 5, 'rgba(255,255,255,0.5)', -0.4); } foil(0.12); welds(); },
    drink('#a3161a', '#d02a24', () => { path([[0, 330], [256, 210], [256, 262], [0, 392]], '#fff'); path([[0, 410], [256, 280], [256, 294], [0, 426]], '#fff'); say('KOLA', 128, 180, 96, '#fff', { turn: -0.2, max: 190 }); say('9', 176, 420, 96, '#fff'); }),
    drink('#e07a10', '#f2a82a', () => { oval(128, 356, 84, 84, '#fff2d0'); oval(128, 356, 74, 74, '#f08a1c'); for (let i = 0; i < 8; i++) { const a = i * PI / 4; path([[128 + 10 * cos(a + 0.39), 356 + 10 * sin(a + 0.39)], [128 + 66 * cos(a + 0.08), 356 + 66 * sin(a + 0.08)], [128 + 66 * cos(a + 0.7), 356 + 66 * sin(a + 0.7)]], '#ffc05a'); } say('ORANZ', 128, 168, 92, '#fff', { edge: '#a8480a', max: 200 }); }),
    drink('#101418', '#1c2a24', () => { path([[150, 90], [70, 300], [120, 300], [92, 470], [196, 240], [142, 240], [190, 90]], '#8af03a'); say('NIGHT', 128, 176, 84, '#fff', { edge: '#101418', max: 190 }); say('SHIFT', 128, 380, 84, '#fff', { edge: '#101418', max: 190 }); }),
    flask('#9fc8d8', '#2a66b0', '#e8f2f6', () => { say('SPRING', 128, 258, 66, '#1f5a9a', { max: 180 }); say('STILL WATER', 128, 306, 28, '#3a7ab0', { max: 170 }); for (const x of [84, 128, 172]) drop(x, 342, 8, '#3a8ac8'); }),
    flask('#a8561c', '#d8b02a', '#f2d23a', () => { say('ICE TEA', 128, 254, 66, '#7a2a0c', { max: 180 }); say('LEMON', 128, 304, 36, '#2f7a3a', { max: 170 }); oval(128, 344, 34, 14, '#fff6c0'); oval(128, 344, 28, 10, '#f0c020'); }),
    () => {
      box('#fff', 0, 0, 256, 56);
      box('#d8dcd8', 0, 60, 256, 32); for (let i = 0; i < 4; i++) { box('#fbfaf0', 8 + i * 64, 63, 48, 26); say(PRICES[i], 32 + i * 64, 77, 23, '#1c1c1c'); }
      box('#23282a', ...FITTINGS.keys); box('#0a1c12', 12, 112, 104, 40); say('SELECT', 64, 133, 32, '#5affa0', { max: 90 }); [...'123456789*0#'].forEach((c, i) => { const x = 12 + i % 3 * 36, y = 168 + floor(i / 3) * 46; box('#0c0e0f', x, y + 3, 32, 38); box('#b4bab6', x, y, 32, 36); say(c, x + 16, y + 19, 28, '#1a1c1c'); });
      box('#8f2018', ...FITTINGS.name); say('SNACKS & DRINKS', 128, 402, 44, '#ffe9b0', { max: 236 });
      box('#9aa19e', ...FITTINGS.coin); box('#2a2e30', 144, 110, 96, 74); say('COINS', 192, 130, 24, '#e8e8e0'); box('#000', 188, 144, 8, 34); box('#2a2e30', 144, 196, 96, 66); say('NOTES', 192, 214, 24, '#e8e8e0'); box('#000', 154, 234, 76, 8); box('#4ad07a', 154, 246, 76, 4); box('#141617', 152, 282, 80, 66); box('#3a4042', 158, 288, 68, 40);
    }
  ];
  all.forEach((draw, i) => { g.save(); g.translate(i % 8 * 256, floor(i / 8) * 512); g.beginPath(); g.rect(0, 0, 256, 512); g.clip(); draw(); g.restore(); });
}
// Both screens move by themselves in one shader, it takes the time when it is drawn. Without a branch, so that the words keep their mipmaps
function television() {
  const time = { value: 0 }, m = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.5, 1.5), map: canvasTexture(512, 128, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '700 82px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('NO SIGNAL', w / 2, h / 2 + 4, w * 0.92); }) });
  m.onBeforeRender = () => { time.value = performance.now() / 1000 % 600; };
  m.onBeforeCompile = s => {
    s.uniforms.time = time;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float time;\n' + NOISE).replace('#include <map_fragment>', `{
  float flat_ = step( 1.5, vMapUv.x ), frame = mod( floor( time * 24.0 ), 240.0 );
  vec2 at = vec2( vMapUv.x - 2.0 * flat_, vMapUv.y ), wide = fwidth( at );
  // The old one: lines tremble, a band climbs over the picture and pulls it aside, now and then all of it jumps
  float band = 1.0 - smoothstep( 0.0, 0.11, abs( at.y - fract( time * 0.21 ) * 1.4 + 0.2 ) ), jump = step( 0.94, dice2( vec2( floor( time * 8.0 ), 3.0 ) ) );
  float pull = ( dice2( vec2( floor( at.y * 110.0 ), frame ) ) - 0.5 ) * ( 0.012 + 0.09 * band + 0.05 * jump ) + 0.05 * band;
  vec2 grain = at * vec2( 190.0, 140.0 ); float far = smoothstep( 0.6, 1.6, wide.x * 190.0 );
  float snow = mix( dice2( floor( grain ) + frame * vec2( 13.0, 29.0 ) ), 0.45, far );   // from far away its grains are smaller than a pixel
  vec3 old = vec3( 0.80, 0.86, 1.0 ) * ( 0.03 + 0.42 * snow * snow + 0.16 * band * snow ) * ( 0.88 + 0.12 * sin( at.y * 20.0 - time * 7.0 ) );
  // The flat one: the words float from edge to edge
  vec2 half_ = mix( vec2( 0.34, 0.112 ), vec2( 0.2, 0.0846 ), flat_ ), path = abs( fract( vec2( time * 0.047 + 0.13, time * 0.071 + 0.4 ) ) * 2.0 - 1.0 );
  vec2 middle = mix( vec2( 0.5 + pull, 0.5 + 0.14 * jump ), mix( half_ + 0.03, 0.97 - half_, path ), flat_ ), on = ( at - middle ) / half_;
  float words = texture2D( map, on * 0.5 + 0.5 ).r, box = step( max( abs( on.x ), abs( on.y ) ), 1.0 );
  vec3 blue = vec3( 0.008, 0.03, 0.26 ) * ( 0.8 + 0.35 * at.y ) * ( 0.97 + 0.03 * sin( time * 50.0 ) );
  vec3 seen = mix( mix( old, blue, flat_ ), mix( vec3( 0.012 ), vec3( 0.75, 0.8, 0.85 ) * ( 1.0 - 0.3 * ( 1.0 - flat_ ) * snow ), words ), box * mix( 0.88, 1.0, flat_ ) );
  // Glass of the old one is round, dark at its corners
  vec2 edge = abs( at * 2.0 - 1.0 ); edge *= edge * edge;
  seen *= mix( 1.0 - smoothstep( 0.55, 1.15, edge.x * edge.x + edge.y * edge.y ), 1.0, flat_ );
  diffuseColor.rgb *= seen;
}`);
  };
  return m;
}
export const createPictures = () => ({
  telly: television(),
  posters: photo('posters', { vertexColors: true, alphaTest: 0.5, sharp: 16 }), posters2: photo('posters2', { vertexColors: true, alphaTest: 0.5, sharp: 16 }),
  goods: new THREE.MeshBasicMaterial({ vertexColors: true, map: canvasTexture(2048, 1024, goods), color: new THREE.Color(1.15, 1.15, 1.1) }),
  shown: new THREE.MeshBasicMaterial({ vertexColors: true, map: canvasTexture(256, 256, shown), color: new THREE.Color(1.5, 1.5, 1.5) }),
  films: new THREE.MeshBasicMaterial({ vertexColors: true, map: photo('films').map, color: new THREE.Color(1.5, 1.5, 1.5) }),
  flame: new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 3.6, 0.9) })
});
