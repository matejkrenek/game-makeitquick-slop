// What is woven, stamped and painted on the small things of the desert town, all in one picture: rugs with their fringes, stamps on sacks and crates, bands on jars, cloth of the flags and grain.
//   kit.put('prints', printed(geometry, 'rug0'), at, { uv: 'own' })      its own uv 0 to 1 becomes the place in the picture
import * as THREE from 'three';
import { canvasTexture, dice } from '../large/kit.js';

const { abs, floor, max, min, PI, round, sin } = Math, SIZE = 2048;
const PLACE = {   // [x, y, w, h] from the top
  rug0: [0, 0, 680, 1040], rug1: [684, 0, 680, 1040], rug2: [1368, 0, 680, 1040],
  dates: [0, 1044, 512, 384], grain: [516, 1044, 512, 384], trade: [1032, 1044, 512, 256],
  band0: [0, 1432, 1024, 128], band1: [0, 1564, 1024, 128], seeds: [1032, 1304, 256, 256],
  flag0: [1300, 1310, 160, 200], flag1: [1470, 1310, 160, 200], flag2: [1640, 1310, 160, 200], flag3: [1810, 1310, 160, 200]
};
export function printed(g, id) {
  const [x, y, w, h] = PLACE[id], uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + 1 + uv.getX(i) * (w - 2)) / SIZE, 1 - (y + 1 + (1 - uv.getY(i)) * (h - 2)) / SIZE);
  return g;
}

// ---- Rugs, knot by knot: 340 x 520 of them, 2 pixels each ----
const NX = 340, NY = 520, FRINGE = 18, RED = '#7d1f1a', NAVY = '#1f2b45', SAND = '#cdb083', GOLD = '#b9772c', CREAM = '#ddcda6', BROWN = '#4a2a1c', TEAL = '#2f5a5a', ROSE = '#a94f3a';
// Steps instead of slanting lines, as a loom makes them
const steps = (v, n) => floor(v / n) * n, rhomb = (x, y, w, h) => abs(steps(x, 1.5)) / w + abs(steps(y, 1.5)) / h;
const rings = (k, list) => { for (const [at, color] of list) if (k < at) return color; return null; };
const hook = (x, y) => { const a = abs(x), b = abs(y); return (a < 7 && b < 1.6) || (b < 7 && a < 1.6) || (abs(a - 6) < 1.6 && b < 4) || (abs(b - 6) < 1.6 && a < 4); };
const near = (v, every) => ((v % every) + every) % every - every / 2;
const RUGS = [
  (x, y, d, along) => {   // three medallions on red
    if (d < 3) return BROWN;
    if (d < 13) return rhomb(near(along, 16), d - 8, 7, 5) < 1 ? (floor(along / 16) % 2 ? SAND : GOLD) : NAVY;
    if (d < 15) return CREAM;
    if (d < 25) { const z = abs(near(along, 12)) + (d - 15) * 0.6; return z < 4 ? RED : z < 6 ? NAVY : CREAM; }
    if (d < 28) return NAVY;
    const v = abs(y) > 34 ? abs(y) - 68 : y, m = rings(rhomb(x, v, 46, 34), [[0.16, CREAM], [0.32, NAVY], [0.5, GOLD], [0.62, RED], [0.8, NAVY], [0.88, CREAM], [1, BROWN]]);
    if (m) return m;
    return hook(abs(x) - 44, near(y + 17, 34)) ? SAND : hook(abs(x) - 24, abs(y) - 34) ? GOLD : RED;
  },
  (x, y, d, along) => {   // bands of a flat weave
    if (d < 4) return NAVY;
    const v = y + NY / 4, row = floor(v / 26), w = v % 26, base = [TEAL, CREAM, ROSE, NAVY, SAND][row % 5], mark = [CREAM, NAVY, SAND, ROSE, TEAL][row % 5];
    if (w < 2 || w > 23) return BROWN;
    if (w < 4 || w > 21) return CREAM;
    const k = rhomb(near(x + (row % 2) * 14, 28), w - 12.5, 13, 9);
    return k < 0.35 ? GOLD : k < 0.65 ? mark : k < 0.85 ? base : k < 1.05 ? mark : base;
  },
  (x, y, d, along) => {   // a net on sand colour
    if (d < 3) return NAVY;
    if (d < 17) { const k = rhomb(near(along, 22), d - 10, 10, 7); return k < 0.4 ? CREAM : k < 0.75 ? TEAL : k < 1 ? GOLD : BROWN; }
    if (d < 20) return SAND;
    const p = near(x, 34), q = near(y, 40), k = rhomb(p, q, 17, 20), l = rhomb(near(x + 17, 34), near(y + 20, 40), 17, 20);
    if (min(k, l) > 0.9 || k > 0.93 && k < 1.08) return BROWN;
    return hook(k < l ? p : near(x + 17, 34), k < l ? q : near(y + 20, 40)) ? (k < l ? RED : TEAL) : k < l ? '#c39a5f' : '#b5834b';
  }
];
function rug(g, [x0, y0], paint, rnd) {
  const fade = Array.from({ length: NY }, () => rnd.of(0.88, 1.06)), warm = Array.from({ length: NX }, () => rnd.of(0.94, 1.05)), c = new THREE.Color(), cache = new Map();
  const rgb = color => { if (!cache.has(color)) { c.set(color); cache.set(color, [c.r, c.g, c.b].map(v => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055) * 255)); } return cache.get(color); };
  const img = g.createImageData(NX * 2, NY * 2), px = img.data, spots = Array.from({ length: 7 }, () => [rnd() * NX, rnd() * NY, rnd.of(28, 90), rnd.of(0.05, 0.25)]);
  for (let j = FRINGE; j < NY - FRINGE; j++) for (let i = 0; i < NX; i++) {
    const x = i - (NX - 1) / 2, y = j - (NY - 1) / 2, dx = min(i, NX - 1 - i), dy = min(j - FRINGE, NY - FRINGE - 1 - j), color = rgb(paint(x / 2, y / 2, min(dx, dy) / 2, (dx < dy ? y : x) / 2));
    let worn = 0.2; for (const [a, b, r, k] of spots) worn = max(worn, 0.2 + k * max(0, 1 - Math.hypot(i - a, j - b) / r) * 1.6);
    const tone = fade[j] * warm[i] * rnd.of(0.86, 1.1);
    for (let v = 0; v < 2; v++) for (let u = 0; u < 2; u++) {
      const at = ((j * 2 + v) * NX * 2 + i * 2 + u) * 4, knot = (v ? 0.84 : 1) * (u ? 0.93 : 1);
      [172, 146, 108].forEach((dust, s) => { px[at + s] = (color[s] * (1 - worn) + dust * worn) * tone * knot; }); px[at + 3] = 255;
    }
  }
  g.putImageData(img, x0, y0);
  g.lineCap = 'round';
  for (const [edge, way] of [[FRINGE * 2, -1], [(NY - FRINGE) * 2, 1]]) for (let i = 0; i < 86; i++) {   // knotted bunches of threads
    if (rnd() < 0.07) continue;
    const x = x0 + (i + 0.5) * 680 / 86, long = rnd.of(20, 33);
    for (let k = 0; k < 3; k++) { g.strokeStyle = rnd.pick(['#cbb68c', '#b7a075', '#dccba4']); g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, y0 + edge - way * 2); g.lineTo(x, y0 + edge + way * 8); g.lineTo(x + rnd.of(-5, 5), y0 + edge + way * long); g.stroke(); }
  }
}

// ---- Stamps: worn ink, so there are holes in it ----
function stamp(g, [x, y, w, h], draw, ink, rnd, bald = 0.07) {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), s = c.getContext('2d', { willReadFrequently: true });
  s.fillStyle = s.strokeStyle = ink; s.textAlign = 'center'; s.textBaseline = 'middle';
  draw(s, w, h);
  s.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < w * h * bald / 9; i++) { const r = rnd() ** 4 * 7 + 0.8; s.beginPath(); s.arc(rnd() * w, rnd() * h, r, 0, 2 * PI); s.fill(); }
  g.drawImage(c, x, y);
}
const face = (px, wide = 'Impact, "Arial Narrow", sans-serif') => `bold ${px}px ${wide}`;
function palmTree(s, x, y, k) {
  s.lineWidth = 7 * k; s.beginPath(); s.moveTo(x - 6 * k, y + 60 * k); s.quadraticCurveTo(x - 4 * k, y + 20 * k, x + 4 * k, y - 10 * k); s.stroke();
  for (const a of [-2.9, -2.3, -1.6, -0.9, -0.25]) { s.beginPath(); s.moveTo(x + 4 * k, y - 10 * k); s.quadraticCurveTo(x + (4 + 34 * Math.cos(a)) * k, y + (-26 + 34 * sin(a)) * k, x + (4 + 56 * Math.cos(a)) * k, y + (4 + 30 * sin(a)) * k); s.lineWidth = 6 * k; s.stroke(); }
}
function band(g, [x, y, w, h], ink, rnd, rows) {
  stamp(g, [x, y, w, h], s => {
    s.lineWidth = 7; for (const v of [6, 20, h - 20, h - 6]) { s.beginPath(); for (let u = -10; u <= w + 10; u += 16) s.lineTo(u, v + rnd.of(-1.3, 1.3)); s.stroke(); }
    for (let i = 0; i < 16; i++) { const u = (i + 0.5) * w / 16, r = 30; if (rows) { s.lineWidth = 6; for (const k of [1, 0.5]) { s.beginPath(); s.moveTo(u - r * k, h / 2); s.lineTo(u, h / 2 - r * k); s.lineTo(u + r * k, h / 2); s.lineTo(u, h / 2 + r * k); s.closePath(); s.stroke(); } } else { s.lineWidth = 8; for (const v of [-9, 9]) { s.beginPath(); s.moveTo(u - 32, h / 2 + 15 + v); s.lineTo(u, h / 2 - 15 + v); s.lineTo(u + 32, h / 2 + 15 + v); s.stroke(); } } }
  }, ink, rnd, 0.05);
}

export const printSheet = () => canvasTexture(SIZE, SIZE, g => {
  const rnd = dice(90210);
  RUGS.forEach((paint, i) => rug(g, PLACE['rug' + i], paint, rnd));
  stamp(g, PLACE.dates, (s, w, h) => { palmTree(s, w / 2, 92, 1.25); s.font = face(92); s.fillText('DATES', w / 2, 232, w - 40); s.font = face(46); s.fillText('SIDI RAMAL', w / 2, 306, w - 60); s.font = face(38); s.fillText('50 KG', w / 2, 356); }, '#2c3f63', rnd);
  stamp(g, PLACE.grain, (s, w, h) => { s.lineWidth = 9; s.beginPath(); s.arc(w / 2, h / 2, 176, 0, 2 * PI); s.stroke(); s.lineWidth = 4; s.beginPath(); s.arc(w / 2, h / 2, 160, 0, 2 * PI); s.stroke(); s.font = face(84); s.fillText('GRAIN', w / 2, h / 2 - 14); s.font = face(38); s.fillText('No. 7', w / 2, h / 2 + 52); s.fillText('MILL', w / 2, h / 2 - 88); }, '#7c2a1e', rnd);
  stamp(g, PLACE.trade, (s, w, h) => { s.font = face(76); s.fillText('RAMAL & SONS', w / 2, 74, w - 30); s.font = face(52); s.fillText('KEEP DRY', w / 2 - 60, 172); s.lineWidth = 9; for (const x of [408, 456]) { s.beginPath(); s.moveTo(x, 214); s.lineTo(x, 146); s.moveTo(x - 17, 166); s.lineTo(x, 142); s.lineTo(x + 17, 166); s.stroke(); } }, '#1d1611', rnd, 0.09);
  band(g, PLACE.band0, '#3a1d14', rnd, true); band(g, PLACE.band1, '#e6d5b0', rnd, false);
  // Seeds, light, the tint of the shape says of what
  { const [x, y, w, h] = PLACE.seeds; g.fillStyle = '#6d655a'; g.fillRect(x, y, w, h); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); for (let i = 0; i < 5200; i++) { const k = floor(rnd.of(150, 255)); g.fillStyle = `rgb(${k}, ${k}, ${k - 8})`; g.beginPath(); g.ellipse(x + rnd() * w, y + rnd() * h, 3.6, 2.4, rnd() * PI, 0, 2 * PI); g.fill(); } g.restore(); }
  // Cloth of the flags: bleached, darker where it is sewn, its lower end frayed
  ['#a5382b', '#d9c7a0', '#31557a', '#c08a35'].forEach((color, i) => {
    const [x, y, w, h] = PLACE['flag' + i]; g.fillStyle = color; g.fillRect(x, y, w, h);
    for (let v = 0; v < h; v += 2) for (let u = 0; u < w; u += 2) { g.fillStyle = rnd() < 0.5 ? '#000' : '#fff'; g.globalAlpha = rnd() * 0.1; g.fillRect(x + u, y + v, 2, 2); }
    { const sun = g.createLinearGradient(0, y, 0, y + h); sun.addColorStop(0.2, 'rgba(255, 236, 200, 0)'); sun.addColorStop(1, 'rgba(255, 236, 200, 0.4)'); g.globalAlpha = 1; g.fillStyle = sun; g.fillRect(x, y, w, h); } g.globalAlpha = 0.45; g.fillStyle = '#1c120c'; g.fillRect(x, y + 15, w, 3); g.globalAlpha = 1;
  });
});
