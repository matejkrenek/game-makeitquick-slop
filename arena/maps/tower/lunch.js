// Where the workers left their lunch. LUNCHES[name](kit, rnd): the box stands around 0 and looks along z, what somebody took out of it lies before it. lunch(kit, rnd) draws the next one, all of them have their turn before one comes again on the same floor.
// Everything that is printed on them is one sheet, lunchSheet(), drawn once for the page: put('lunch', shows('news', shape), at, { uv: 'own' })
import * as THREE from 'three';
import { canvasTexture, chamfer, dice } from '../../../duel/maps/large/kit.js';
import { can } from '../hospital-floor.js';
import { bend, corners, form, ring, rod, sweep, tub } from '../shapes.js';
import { slab } from '../things.js';
import { clasp, cyl, dirty, grip, plate, turned } from './toolbox.js';

const { PI, sin, cos, abs, max, min, floor, hypot } = Math, BLACK = '#1b1d1f', ZINC = '#b4babc', DULL = '#8d9598', WHITE = '#dcddd6', RED = '#a3261a', BREAD = '#d9c194', CRUST = '#8a5426';
const V = p => new THREE.Vector3(...p), on = (kit, at, turn, fn) => kit.within(at, turn, fn), lathe = profile => new THREE.LatheGeometry(profile.map(([y, r]) => new THREE.Vector2(r, y)), 20);

// ---- What is printed ----
const SIZE = 1024, WHITEST = 0.004, FONT = '"Barlow Condensed", "Arial Narrow", sans-serif', CELLS = { news: [0, 0, 400, 560], plaid: [404, 0, 256, 256], crisps: [664, 0, 256, 340], polar: [404, 344, 300, 130], dave: [404, 480, 300, 72], hands: [404, 556, 300, 72], milk: [708, 344, 256, 256], crew: [0, 564, 200, 200], wrap: [204, 632, 256, 256], cup: [464, 632, 400, 160] };
const shows = (id, g) => { const [x, y, w, h] = CELLS[id], uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + 1 + uv.getX(i) * (w - 2)) / SIZE, 1 - (y + 1 + (1 - uv.getY(i)) * (h - 2)) / SIZE); return g; };
// The white of the sheet, for thin things that only need a colour and both sides
const plain = g => { g.attributes.uv.array.fill(WHITEST); return g; };
const flat = (w, d, nx = 1, nz = 1) => new THREE.PlaneGeometry(w, d, nx, nz).rotateX(-PI / 2);
export const lunchSheet = () => canvasTexture(SIZE, SIZE, g => {
  const rnd = dice(1204), fill = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, text = (t, x, y, px, c, { align = 'center', weight = 700, wide = 380 } = {}) => { g.font = `${weight} ${px}px ${FONT}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(t, x, y, wide); };
  const tape = t => () => { fill('#d6cfae', 0, 0, 300, 72); for (let i = 0; i < 40; i++) fill(`rgba(120,104,60,${rnd.of(0.03, 0.1)})`, rnd() * 300, 0, rnd.of(1, 6), 72); text(t, 150, 39, 54, '#1c1d22', { wide: 270 }); };
  const art = {
    news() {
      fill('#cfcab8', 0, 0, 400, 560); text('THE DAILY GIRDER', 200, 38, 52, '#1d1c1a'); fill('#1d1c1a', 14, 68, 372, 3); text('LATE EDITION', 16, 82, 15, '#1d1c1a', { align: 'left' }); text('SPORT ON PAGE 9', 384, 82, 15, '#1d1c1a', { align: 'right' }); fill('#1d1c1a', 14, 94, 372, 2);
      text('THE DEAD WALK', 200, 132, 66, '#1d1c1a'); text('Rents still going up', 200, 176, 34, '#1d1c1a', { weight: 600 });
      const s = g.createLinearGradient(0, 200, 0, 350); s.addColorStop(0, '#8f8c82'); s.addColorStop(1, '#4a4843'); g.fillStyle = s; g.fillRect(14, 200, 232, 156); for (const [x, w, h] of [[20, 34, 70], [58, 26, 104], [90, 44, 60], [190, 46, 88]]) fill('#2c2b28', x, 356 - h, w, h); for (let i = 0; i < 6; i++) { const x = 66 + i * 27, y = 326 - (i % 2) * 7; g.fillStyle = '#12110f'; g.beginPath(); g.arc(x, y - 34, 7, 0, 7); g.fill(); fill('#12110f', x - 6, y - 26, 12, 56); fill('#12110f', x, y - 24, 21, 5); }
      const lines = (x, y, w, n) => { for (let i = 0; i < n; i++) fill('rgba(29,28,26,0.62)', x, y + i * 8, w * (i % 7 === 6 ? 0.55 : rnd.of(0.93, 1)), 3.4); }; lines(258, 202, 128, 19); for (const x of [14, 140, 266]) lines(x, 372, 118, x > 200 ? 9 : 22); fill('#1d1c1a', 266, 452, 120, 92); text('LUXURY FLATS', 326, 480, 24, '#cfcab8', { wide: 108 }); text('ONE CAREFUL', 326, 506, 17, '#cfcab8'); text('PREVIOUS OWNER', 326, 526, 17, '#cfcab8', { wide: 108 });
    },
    // Its left edge meets its right one
    plaid() { fill('#8f1d18', 0, 0, 256, 256); for (const q of [0, 128]) for (const [at, w, c] of [[14, 40, 'rgba(18,28,24,0.62)'], [30, 8, 'rgba(220,196,120,0.75)'], [84, 14, 'rgba(18,28,24,0.55)'], [104, 4, 'rgba(230,224,206,0.8)']]) { fill(c, q + at, 0, w, 256); fill(c, 0, q + at, 256, w); } for (let i = 0; i < 256; i += 3) { fill('rgba(0,0,0,0.07)', i, 0, 1, 256); fill('rgba(255,255,255,0.04)', 0, i, 256, 1); } },
    crisps() { const s = g.createLinearGradient(0, 0, 256, 340); s.addColorStop(0, '#d99a1c'); s.addColorStop(0.5, '#e8b93c'); s.addColorStop(1, '#a8651a'); g.fillStyle = s; g.fillRect(0, 0, 256, 340); for (const y of [0, 322]) for (let x = 0; x < 256; x += 6) fill('#b9bfc0', x, y, 3, 18); g.fillStyle = '#8f1d18'; g.beginPath(); g.ellipse(128, 108, 108, 54, -0.12, 0, 7); g.fill(); g.save(); g.translate(128, 108); g.rotate(-0.12); text('CRUNCH', 0, 2, 74, '#f2e6c4', { wide: 190 }); g.restore(); text('SALT & RUST', 128, 188, 38, '#3a1a0c', { wide: 220 }); for (let i = 0; i < 6; i++) { g.save(); g.translate(62 + (i % 3) * 64, 238 + floor(i / 3) * 42); g.rotate(rnd() * 3); g.fillStyle = i % 2 ? '#f0cf6a' : '#e0b24a'; g.beginPath(); g.ellipse(0, 0, 32, 21, 0, 0, 7); g.fill(); g.strokeStyle = '#9a6420'; g.lineWidth = 2; g.stroke(); g.restore(); } },
    polar() { fill('#d9dcd8', 0, 0, 300, 130); g.strokeStyle = '#1f4a80'; g.lineWidth = 6; g.strokeRect(6, 6, 288, 118); g.save(); g.translate(62, 65); g.lineWidth = 6; for (let i = 0; i < 6; i++) { g.rotate(PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -40); g.moveTo(-11, -34); g.lineTo(0, -23); g.lineTo(11, -34); g.stroke(); } g.restore(); text('POLAR', 196, 54, 66, '#1f4a80', { wide: 170 }); text('24 LITRES', 196, 100, 30, '#a3261a', { wide: 170 }); },
    dave: tape("DAVE'S"), hands: tape('NOT YOURS'),
    milk() { fill('#dfe3de', 0, 0, 256, 256); fill('#2a5f9a', 0, 150, 256, 106); g.fillStyle = '#dfe3de'; g.beginPath(); g.moveTo(0, 160); for (let x = 0; x <= 256; x += 8) g.lineTo(x, 164 + 12 * sin(x / 256 * 4 * PI)); g.lineTo(256, 140); g.lineTo(0, 140); g.fill(); for (const x of [64, 192]) { text('MILK', x, 84, 66, '#2a5f9a', { wide: 112 }); text('1/2 LITRE', x, 222, 28, '#dfe3de', { wide: 110 }); } },
    crew() { g.fillStyle = '#d39a16'; g.fillRect(0, 0, 200, 200); g.strokeStyle = '#15140f'; g.lineWidth = 9; g.strokeRect(10, 10, 180, 180); text('CREW', 100, 62, 64, '#15140f', { wide: 160 }); text('LOCAL 13', 100, 116, 42, '#15140f', { wide: 160 }); text('LUNCH AT NOON', 100, 162, 27, '#15140f', { wide: 160 }); },
    // Waxed paper with a small print
    wrap() { fill('#d8d3c0', 0, 0, 256, 256); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if ((x + y) % 2) fill('rgba(150,52,40,0.5)', x * 32, y * 32, 32, 32); for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(${i % 2 ? '255,252,240' : '90,76,50'},0.28)`; g.lineWidth = rnd.of(1, 3); g.beginPath(); g.moveTo(rnd() * 256, rnd() * 256); g.lineTo(rnd() * 256, rnd() * 256); g.stroke(); } g.fillStyle = 'rgba(120,88,30,0.25)'; g.beginPath(); g.ellipse(150, 120, 52, 34, 0.4, 0, 7); g.fill(); },
    cup() { fill('#e2dccb', 0, 0, 400, 160); fill('#4a2c1a', 0, 44, 400, 74); for (const x of [100, 300]) text('HOT COFFEE', x, 82, 46, '#e2dccb', { wide: 180 }); fill('#4a2c1a', 0, 130, 400, 6); }
  };
  fill('#fff', 0, SIZE - 16, 16, 16);
  for (const id in art) { const [x, y, w, h] = CELLS[id]; g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); art[id](); for (let i = 0; i < 5; i++) { const u = rnd() * w, v = rnd() * h, r = rnd.of(0.1, 0.4) * w, s = g.createRadialGradient(u, v, 0, u, v, r); s.addColorStop(0, 'rgba(74,54,26,0.16)'); s.addColorStop(1, 'rgba(74,54,26,0)'); g.fillStyle = s; g.fillRect(0, 0, w, h); } g.restore(); }
});
// A strip of tape with a name on a side that looks along z
const named = (kit, rnd, at, turn = 0, w = 0.12) => kit.put('lunch', shows(rnd.pick(['dave', 'hands']), new THREE.PlaneGeometry(w, w * 0.24)), at, { uv: 'own', turn });

// ---- Food and what it comes in ----
// Points of a shape move a little, the same place always the same way
const uneven = (g, by, k = 1) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], n = q => by * sin(q * 7.1 + x * 91 + y * 57 * q + z * 73 + k); p.setXYZ(i, x + n(1), y + n(2), z + n(3)); } g.computeVertexNormals(); return g; };
// Half of a sandwich cut across, flat on `at`: two slices with a crust, ham, cheese and a leaf. bitten = somebody began
function sandwich(kit, rnd, at, turn, { bitten = false } = {}) {
  const s = 0.105, cut = bitten ? [[s * 0.52, s * 0.48], [s * 0.42, s * 0.36], [s * 0.45, s * 0.24], [s * 0.6, s * 0.2], [s * 0.72, s * 0.09], [s * 0.7, 0]] : [[s, 0]], shape = e => bitten ? [[e, e], ...cut.map(([x, y]) => [x, max(e, y)]).reverse(), [e, s - e * 2.4]] : [[e, e], [s - e * 2.4, e], [e, s - e * 2.4]];
  const layer = (name, e, y, thick, tint, by = 0) => { const g = slab(shape(e), thick, thick * 0.2).rotateX(-PI / 2); kit.put(name, by ? uneven(g, by, y * 900) : g, [-s / 3, y + thick / 2, s / 3], { tint }); };
  on(kit, at, turn, () => {
    for (const y of [0, 0.0265]) { layer('rubber', 0, y, 0.0125, CRUST); layer('rubber', 0.0035, y - 0.0004, 0.0133, BREAD); }
    layer('rubber', -0.003, 0.0125, 0.004, '#c4776c', 0.0008); layer('rubber', -0.001, 0.0165, 0.0035, '#d9a22c'); layer('rubber', -0.006, 0.02, 0.0055, '#5f8a34', 0.0026);
  });
}
// The waxed paper below it, its corners stand up
function wrapper(kit, rnd, [x, y, z], turn, w = 0.26) { const k = rnd() * 9; kit.put('lunch', shows('wrap', form((u, v) => { const a = u - 0.5, b = 0.5 - v, r = hypot(a, b) * 1.6; return [a * w, 0.0015 + 0.03 * max(0, r - 0.62) ** 1.3 * 2 + 0.0022 * (1 + sin(a * 23 + b * 9 + k) * sin(b * 27 - a * 6)), b * w]; }, 12, 12)), [x, y, z], { uv: 'own', turn }); }
const apple = (kit, rnd, [x, y, z], tint = rnd.pick(['#a02a1c', '#7f9a2c', '#b8641f'])) => { const turn = [rnd.of(-0.3, 0.3), rnd() * 6, 0]; kit.put('plastic', lathe([[0.012, 0.0005], [0.004, 0.012], [0.003, 0.018], [0.012, 0.029], [0.03, 0.0365], [0.046, 0.036], [0.06, 0.027], [0.065, 0.016], [0.062, 0.007], [0.054, 0.0005]]), [x, y, z], { turn, tint }); on(kit, [x, y, z], turn, () => rod(kit, [[0, 0.054, 0], [0.002, 0.066, 0], [0.008, 0.078, 0]], 0.0014, { name: 'wood', tint: '#4a3018', seg: 5, r: 0.005 })); };
// What is left of one
function core(kit, rnd, [x, z]) { on(kit, [x, 0.017, z], [0, rnd() * 6, PI / 2 - 0.2], () => { turned(kit, 'plastic', [[0, 0], [0.001, 0.017], [0.01, 0.018]], [0, -0.03, 0], { tint: '#a02a1c', seg: 12 }); kit.put('rubber', uneven(lathe([[0.008, 0.017], [0.02, 0.0095], [0.034, 0.009], [0.05, 0.018]]), 0.0012), [0, -0.03, 0], { tint: '#cdb377' }); turned(kit, 'plastic', [[0.049, 0.018], [0.058, 0.014], [0.054, 0]], [0, -0.03, 0], { tint: '#a02a1c', seg: 12 }); rod(kit, [[0, 0.024, 0], [0.004, 0.04, 0]], 0.0014, { name: 'wood', tint: '#4a3018', seg: 5 }); }); }
// It lies on its side, bent over `long`
function banana(kit, at, turn, tint = '#c9a227') {
  const line = Array.from({ length: 13 }, (_, i) => { const a = (i / 12 - 0.5) * 1.75; return V([sin(a) * 0.105, 0, 0.105 - cos(a) * 0.105]); }), thick = [0.24, 0.62, 0.86, 0.97, 1, 1, 1, 1, 0.98, 0.9, 0.62, 0.3, 0.27];
  on(kit, at, turn, () => { kit.put('rubber', sweep(line, ring(0.0185, 6), { size: i => thick[i] }).toNonIndexed(), [0, 0.0165, 0], { tint }); for (const [i, r] of [[0, 0.0052], [12, 0.0062]]) kit.put('rubber', new THREE.SphereGeometry(r, 7, 5), [line[i].x, 0.0165, line[i].z], { tint: '#3a2a14' }); for (const [x, q] of [[-0.03, 0.02], [0.012, 0.0165], [0.045, 0.024]]) kit.put('rubber', new THREE.SphereGeometry(0.003, 7, 4), [x, 0.0325, q - 0.012], { tint: '#6a4a1c', scale: [1.5, 0.3, 0.7] }); });
}
// Its skin on the ground: four strips from one end
function peel(kit, rnd, [x, z]) { on(kit, [x, 0, z], rnd() * 6, () => { for (let i = 0; i < 4; i++) { const a = i * PI / 2 + rnd.of(-0.25, 0.25), l = rnd.of(0.11, 0.14); kit.put('lunch', plain(form((u, v) => { const r = 0.004 + v * l, w = 0.017 * sin(min(1, v * 1.15 + 0.22) * PI) ** 0.6 + 0.001, q = (0.5 - u) * 2; return [cos(a) * r + sin(a) * q * w, 0.042 * max(0, 1 - v * 2.6) ** 1.4 + 0.004 + 0.005 * abs(q) + 0.004 * sin(v * 9 + i), sin(a) * r - cos(a) * q * w]; }, 4, 9)), [0, 0, 0], { uv: 'own', tint: i % 2 ? '#d8b23a' : '#c49a22' }); } cyl(kit, 'rubber', 0.006, 0.022, [0, 0.05, 0], { seg: 7, tint: '#5a4420' }); }); }
const foil = (kit, rnd, [x, z], r = 0.03) => kit.put('chrome', uneven(new THREE.IcosahedronGeometry(r, 2), r * 0.13, rnd() * 9), [x, r * 0.86, z], { tint: '#c9cfd0' });
// A cup of paper with its lid, or on its side
function paperCup(kit, rnd, [x, z], { lies = rnd() < 0.4 } = {}) {
  const h = 0.105, a = 0.029, b = 0.041; on(kit, [x, lies ? 0.036 : 0, z], [0, rnd() * 6, lies ? PI / 2 - 0.115 : 0], () => on(kit, [0, lies ? -h / 2 : 0, 0], 0, () => {
    kit.put('lunch', shows('cup', new THREE.CylinderGeometry(b, a, h, 22, 1, true)), [0, h / 2, 0], { uv: 'own' }); cyl(kit, 'paper', a * 0.97, 0.002, [0, 0.005, 0], { tint: '#cfc8b4', seg: 20 }); kit.put('paper', lathe([[h, b - 0.0008], [0.007, a - 0.0008], [0.007, 0.0005]]), [0, 0, 0], { tint: '#cfc8b4' }); kit.put('paper', new THREE.TorusGeometry(b, 0.0022, 6, 22).rotateX(PI / 2), [0, h, 0], { tint: '#e2dccb' });
    if (!lies) turned(kit, 'plastic', [[h - 0.004, b + 0.001], [h - 0.005, b + 0.0035], [h + 0.003, b + 0.003], [h + 0.006, b - 0.002], [h + 0.013, b - 0.006], [h + 0.013, b - 0.01], [h + 0.009, b - 0.012], [h + 0.009, 0]], [0, 0, 0], { seg: 22, tint: BLACK });
  }));
}
// A newspaper folded once, on the ground
function news(kit, rnd, [x, z], turn) { const k = rnd() * 9, w = 0.29, d = 0.4; for (const [i, a] of [[0, 0.05], [1, 0]]) kit.put('lunch', shows('news', form((u, v) => [(u - 0.5) * w, 0.002 + i * 0.005 + 0.0025 * (1 + sin(u * 5 + v * 3 + k)) + (0.012 + i * 0.018) * max(0, u + v - 1.25) ** 1.4 * 2, (0.5 - v) * d], 9, 9)), [x + i * 0.004, 0, z], { uv: 'own', turn: turn + a }); }
// A bag of crisps, open at the top, some fell out
function crisps(kit, rnd, [x, z], turn) {
  on(kit, [x, 0, z], turn, () => {
    const w = 0.15, d = 0.2, puff = (u, v) => max(0, 1 - (2 * u - 1) ** 4) * max(0, 1 - (2 * v - 1) ** 6) ** 0.7, crease = (u, v) => 0.0018 * sin(u * 38 + v * 7) * sin(v * 24 + u * 5);
    kit.put('lunch', shows('crisps', form((u, v) => [(u - 0.5) * w, 0.003 + 0.036 * puff(u, v * 0.86) * (0.9 + 0.1 * sin(v * 9)) + crease(u, v) * (1 + puff(u, v)), (0.5 - v) * d], 16, 16)), [0, 0, 0], { uv: 'own' }); kit.box('dark', w * 0.8, 0.012, 0.004, [0, 0.004, -d / 2 + 0.004], { edge: 0 });
    for (let i = 0; i < 9; i++) { const g = form((u, v) => { const a = u * 2 * PI, r = v * 0.02; return [cos(a) * r * 1.25, 14 * (cos(a) * r) ** 2 - 9 * (sin(a) * r) ** 2 + 0.004, -sin(a) * r]; }, 10, 2, { round: true }); kit.put('lunch', plain(g), [rnd.of(-0.07, 0.07), rnd() * 0.004, -d / 2 - rnd.of(0.01, 0.09)], { uv: 'own', turn: [rnd.of(-0.3, 0.3), rnd() * 6, 0], tint: rnd.pick(['#e0b552', '#d2a03c', '#e8c670']) }); }
  });
}
// A flask, h high, that stands on 0. The cup is its lid; off = it is somewhere else
function flask(kit, { h = 0.25, r = 0.04, look = 'plaid', off = false } = {}) {
  turned(kit, 'chrome', [[0, 0], [0, r - 0.003], [0.003, r], [0.014, r + 0.0008], [0.018, r - 0.001]], [0, 0, 0], { seg: 24, tint: ZINC }); const from = 0.018, to = h * 0.7;
  if (look === 'plaid') kit.put('lunch', shows('plaid', new THREE.CylinderGeometry(r, r, to - from, 24, 1, true)), [0, (from + to) / 2, 0], { uv: 'own' }); else turned(kit, 'painted', [[from, r - 0.001], [from + 0.001, r], [to - 0.001, r], [to, r - 0.001]], [0, 0, 0], { seg: 24, tint: look });
  turned(kit, 'chrome', [[to - 0.002, r - 0.001], [to, r + 0.0012], [to + 0.006, r + 0.0012], [to + 0.012, r - 0.004], [to + 0.022, r * 0.72], [to + 0.026, r * 0.7], [to + 0.026, 0]], [0, 0, 0], { seg: 24, tint: ZINC });
  if (off) { turned(kit, 'plastic', [[to + 0.024, 0], [to + 0.024, r * 0.62], [to + 0.05, r * 0.6], [to + 0.053, r * 0.5], [to + 0.053, 0]], [0, 0, 0], { seg: 18, tint: BLACK }); for (let i = 0; i < 10; i++) kit.box('plastic', 0.003, 0.02, 0.003, [cos(i * PI / 5) * r * 0.61, to + 0.027, sin(i * PI / 5) * r * 0.61], { tint: '#33373a', edge: 0 }); }
  else on(kit, [0, h, 0], [PI, 0, 0], () => mug(kit, r, h - to - 0.008, false));
}
// Its cup, `full` of coffee
function mug(kit, r, h = 0.062, full = true, tint = RED) {
  turned(kit, 'plastic', [[0, 0], [0, r * 0.76], [0.004, r * 0.84], [h - 0.004, r + 0.001], [h, r + 0.001], [h, r - 0.0025], [h - 0.004, r - 0.003], [0.008, r * 0.8], [0.008, 0]], [0, 0, 0], { seg: 24, tint }); if (full) cyl(kit, 'plastic', r * 0.93, 0.001, [0, h * 0.72, 0], { seg: 22, tint: '#24130a' });
  rod(kit, [[0, h * 0.84, r - 0.004], [0, h * 0.84, r + 0.019], [0, h * 0.3, r + 0.017], [0, h * 0.3, r * 0.9]], 0.0036, { name: 'plastic', tint, seg: 7, r: 0.012 });
}
function fork(kit, at, turn) { on(kit, at, turn, () => { kit.put('chrome', sweep([[-0.1, 0.002, 0], [-0.04, 0.003, 0], [0.02, 0.006, 0], [0.045, 0.004, 0]].map(V), corners(0.011, 0.0022, 0.001, 1), { size: i => [1.25, 0.8, 0.55, 0.8][i] }), [0, 0, 0], { tint: ZINC }); plate(kit, 'chrome', 0.024, 0.023, 0.0018, [0.053, 0.0035, 0], { r: 0.008, cut: 0.0004, tint: ZINC, turn: [-PI / 2, 0, 0] }); for (let i = 0; i < 4; i++) kit.box('chrome', 0.036, 0.0016, 0.0032, [0.078, 0.003, (i - 1.5) * 0.0065], { tint: ZINC, edge: 0, turn: [0, 0, 0.09] }); }); }
function milk(kit, at, turn) { on(kit, at, turn, () => { const w = 0.068, h = 0.105; for (let i = 0; i < 4; i++) on(kit, [0, 0, 0], i * PI / 2, () => kit.put('lunch', shows('milk', new THREE.PlaneGeometry(w, h)), [0, h / 2, w / 2], { uv: 'own' })); const roof = form((u, v) => [(u - 0.5) * w, h + v * 0.03, w / 2 * (1 - v) + 0.0012], 1, 1); for (const q of [0, PI]) kit.put('paper', roof, [0, 0, 0], { tint: '#c9d2d4', turn: q }); for (const s of [-1, 1]) kit.put('paper', slab([[-w / 2, 0], [w / 2, 0], [0, 0.03]], 0.001, 0), [s * w / 2.1, h, 0], { tint: '#aeb8ba', turn: PI / 2 }); kit.box('paper', w, 0.018, 0.0024, [0, h + 0.029, 0], { tint: '#dfe3de', edge: 0 }); }); }

// What somebody has left on the ground before the box: two of the things, never one twice
const LEFT = {
  news: (kit, rnd, x, z) => news(kit, rnd, [x, z + 0.06], rnd.of(-0.5, 0.5)), core: (kit, rnd, x, z) => core(kit, rnd, [x, z]), peel: (kit, rnd, x, z) => peel(kit, rnd, [x, z]), foil: (kit, rnd, x, z) => { foil(kit, rnd, [x, z]); foil(kit, rnd, [x + 0.09, z + 0.05], 0.018); }, cup: (kit, rnd, x, z) => paperCup(kit, rnd, [x, z]), crisps: (kit, rnd, x, z) => crisps(kit, rnd, [x, z + 0.06], rnd.of(-0.7, 0.7) + PI),
  can: (kit, rnd, x, z) => can(kit, rnd, 'kola', [x, z], { lies: true, crushed: rnd.of(0.3, 0.8) }), sandwich: (kit, rnd, x, z) => { const turn = rnd() * 6; wrapper(kit, rnd, [x, 0, z + 0.03], turn); sandwich(kit, rnd, [x, 0.006, z + 0.03], turn + 0.8, { bitten: true }); }
};
function left(kit, rnd, names = Object.keys(LEFT), z = 0.3, places = [-0.24, 0.24]) { const bag = [...names]; for (const x of places) LEFT[bag.splice(floor(rnd() * bag.length), 1)[0]](kit, rnd, x + rnd.of(-0.03, 0.03), z + rnd.of(0, 0.05)); }

// ---- Boxes ----
// A cooler, open, with cans in ice
function cooler(kit, rnd) {
  const [w, d, h] = [0.46, 0.3, 0.29], tint = rnd.pick(['#24508a', '#a3261a', '#2f6b5a']), o = { tint, hit: 'plastic' }, lean = 0.035;
  kit.put('plastic', tub(w, d, 0.045, [[0.022, 0], [0.014, 0.006], [0.012, 0.05], [0.0125, 0.055], [0.008, 0.06], [0.004, h - 0.045], [0.009, h - 0.04], [0.009, h - 0.034], [0.012, h - 0.03], [0.03, 0.02]], { n: 6 }), [0, 0, 0], o);
  kit.put('plastic', tub(w, d, 0.045, [[0.012, h - 0.034], [0.002, h - 0.03], [0, h - 0.026], [0, h - 0.004], [0.004, h], [0.018, h], [0.021, h - 0.004], [0.022, h - 0.012, 0.95], [0.034, h - 0.014, 0.9], [0.04, 0.03, 0.45]], { n: 6 }), [0, 0, 0], { tint: WHITE });
  // Pressed panels, the badge, a tap for the water, feet
  for (const s of [-1, 1]) on(kit, [0, 0, 0], s > 0 ? 0 : PI, () => { plate(kit, 'plastic', w - 0.12, 0.125, 0.006, [0, 0.145, d / 2 - 0.0055], { r: 0.02, cut: 0.0025, n: 4, tint, turn: [-lean, 0, 0] }); for (let i = 0; i < 3; i++) plate(kit, 'plastic', w - 0.14, 0.008, 0.005, [0, 0.016 + i * 0.012, d / 2 - 0.0135], { r: 0.003, tint }); });
  plate(kit, 'plastic', 0.142, 0.064, 0.003, [0, 0.165, d / 2 - 0.0008], { r: 0.006, tint: '#cfd3cf', turn: [-lean, 0, 0] }); kit.put('lunch', shows('polar', new THREE.PlaneGeometry(0.136, 0.059)), [0, 0.165, d / 2 + 0.001], { uv: 'own', turn: [-lean, 0, 0] }); named(kit, rnd, [-0.123, 0.166, d / 2 - 0.0008], [-lean, 0, 0.05], 0.088);
  cyl(kit, 'plastic', 0.016, 0.014, [w / 2 - 0.008, 0.045, 0.06], { lie: 'x', seg: 14, tint: WHITE }); cyl(kit, 'plastic', 0.009, 0.026, [w / 2 - 0.004, 0.045, 0.06], { lie: 'x', seg: 6, tint: WHITE }); for (const a of [-1, 1]) for (const b of [-1, 1]) cyl(kit, 'rubber', 0.014, 0.006, [a * (w / 2 - 0.06), 0.001, b * (d / 2 - 0.055)], { seg: 12, tint: BLACK });
  // The handle hangs over its front, on two knobs
  const W = w / 2 + 0.012; for (const s of [-1, 1]) { cyl(kit, 'plastic', 0.024, 0.014, [s * (w / 2 + 0.002), h - 0.055, 0], { lie: 'x', seg: 18, tint: WHITE }); cyl(kit, 'chrome', 0.007, 0.01, [s * (W + 0.009), h - 0.055, 0], { lie: 'x', seg: 8, tint: DULL }); }
  on(kit, [0, h - 0.055, 0], [2.27, 0, 0], () => { kit.put('plastic', sweep(bend([[-W, -0.012, 0], [-W, 0.214, 0], [W, 0.214, 0], [W, -0.012, 0]], 0.04, 6), corners(0.021, 0.008, 0.003, 2), { up: [1, 0, 0] }), [0, 0, 0], { tint: WHITE }); kit.put('rubber', sweep(Array.from({ length: 11 }, (_, i) => V([(i - 5) * 0.015, 0.214, 0])), corners(0.028, 0.017, 0.006, 2), { size: i => i % 2 ? 1 : 0.93 }), [0, 0, 0], { tint: BLACK }); });
  // The lid leans back on its hinges
  for (const x of [-0.13, 0.13]) { cyl(kit, 'plastic', 0.008, 0.06, [x, h - 0.002, -d / 2 - 0.006], { lie: 'x', seg: 10, tint: WHITE }); plate(kit, 'plastic', 0.05, 0.028, 0.005, [x, h - 0.018, -d / 2 - 0.0015], { r: 0.004, tint: WHITE }); }
  on(kit, [0, h + 0.002, -d / 2 - 0.006], [-1.83, 0, 0], () => on(kit, [0, 0, d / 2 + 0.006], 0, () => {
    kit.put('plastic', tub(w + 0.008, d + 0.008, 0.048, [[0.012, 0], [0.002, 0.002], [0, 0.006], [0, 0.026], [0.003, 0.033], [0.012, 0.037], [0.034, 0.038], [0.038, 0.033], [0.07, 0.033]], { n: 6 }), [0, 0, 0], { tint: WHITE, hit: 'plastic' }); kit.put('plastic', tub(w - 0.05, d - 0.05, 0.03, [[0.008, -0.012], [0.001, -0.01], [0, 0.002]], { n: 5 }), [0, 0, 0], { tint: '#cdcfc8' }); kit.put('rubber', tub(w - 0.042, d - 0.042, 0.034, [[0, 0.001], [0, -0.005], [0.006, -0.005]], { n: 5, band: true }), [0, 0, 0], { tint: '#9aa09c' });
    plate(kit, 'plastic', 0.09, 0.016, 0.012, [0, 0.012, d / 2 + 0.007], { r: 0.004, cut: 0.003, tint: WHITE }); for (const x of [-0.12, 0.12]) { cyl(kit, 'plastic', 0.034, 0.003, [x, 0.034, 0], { seg: 22, tint: '#b9bcb5' }); }
    kit.put('lunch', shows('crew', flat(0.075, 0.075)), [0.0, 0.0342, 0.02], { uv: 'own', turn: 0.2 }); kit.put('lunch', shows('crew', flat(0.07, 0.07)), [-0.12, -0.0126, 0.05], { uv: 'own', turn: [PI, 0.15, 0] });
  }));
  // Ice and what is in it
  const y = 0.185, a = w - 0.09, b = d - 0.09; kit.put('rubber', uneven(form((u, v) => [(u - 0.5) * a, y - 0.022, (0.5 - v) * b], 8, 6), 0.004), [0, 0, 0], { tint: '#aebfc6' }); for (let i = 0; i < 64; i++) { const s = rnd.of(0.021, 0.029); kit.put('glass', chamfer(s, s, s * 0.85, 0.004), [rnd.of(-a, a) / 2.15, y - 0.012 + rnd() * 0.02, rnd.of(-b, b) / 2.2], { turn: [rnd() * 3, rnd() * 3, 0], tint: rnd.pick(['#cfe0e6', '#b9d0da', '#e2ecee']) }); }
  for (const [x, z, lies] of [[-0.13, -0.04, 0], [-0.045, 0.045, 0], [0.05, -0.045, 0], [0.12, 0.05, 1]]) on(kit, [x, y - (lies ? 0.012 : 0.05), z], [lies ? 0 : rnd.of(-0.3, 0.3), 0, lies ? 0.15 : rnd.of(-0.25, 0.25)], () => can(kit, rnd, 'kola', [0, 0], { lies: !!lies }));
  on(kit, [0.145, y - 0.09, -0.05], [-0.22, 0, -0.2], () => { turned(kit, 'glass', [[0, 0], [0, 0.03], [0.115, 0.03], [0.14, 0.022], [0.16, 0.0125], [0.205, 0.0115], [0.205, 0]], [0, 0, 0], { seg: 18, tint: '#4a2208', bevel: 0.004 }); turned(kit, 'chrome', [[0.202, 0], [0.198, 0.0145], [0.203, 0.0135], [0.208, 0.011], [0.208, 0]], [0, 0, 0], { seg: 14, tint: '#b99a4a' }); });
  dirty(kit, rnd, 0.42, 0.12, [0, 0.07, d / 2 + 0.0015], [-lean, 0, 0], 'run');
  left(kit, rnd, ['can', 'sandwich', 'crisps', 'news', 'foil'], 0.34, [-0.23, 0.22]);
}
// The old one of steel with a round lid, a flask is held in it by a wire
function pail(kit, rnd) {
  const [w, d, h] = [0.3, 0.17, 0.12], tint = rnd.pick(['#23282b', '#2f5a48', '#2b4a72']), o = { tint, hit: 'metal' }, r = d / 2;
  kit.put('steel', tub(w, d, 0.014, [[0.004, 0], [0, 0.004], [0, 0.02], [-0.002, 0.023], [-0.002, 0.029], [0, 0.032], [0, h - 0.01], [-0.003, h - 0.008], [-0.003, h - 0.001], [-0.002, h], [0.002, h], [0.003, h - 0.01, 0.8], [0.004, 0.005, 0.4]], { n: 4 }), [0, 0.004, 0], o);
  for (const a of [-1, 1]) for (const b of [-1, 1]) cyl(kit, 'chrome', 0.007, 0.006, [a * (w / 2 - 0.025), 0.003, b * (d / 2 - 0.022)], { seg: 10, tint: DULL });
  // Corners worn to the metal, the name, clasps that hang open
  for (const a of [-1, 1]) for (const b of [-1, 1]) for (const y of [0.012, h - 0.004]) kit.put('chrome', new THREE.SphereGeometry(0.0085, 7, 5), [a * (w / 2 - 0.0075), y, b * (d / 2 - 0.0075)], { tint: DULL, scale: [1, 0.9, 1] });
  named(kit, rnd, [0, 0.068, d / 2 + 0.0008], [0, 0, 0.03], 0.13); for (const x of [-0.105, 0.105]) clasp(kit, x, h - 0.018, d / 2 + 0.001, { w: 0.028, h: 0.042, open: true });
  for (let i = 0; i < 7; i++) cyl(kit, 'chrome', 0.0035, 0.034, [(i - 3) * 0.037, h + 0.003, -d / 2 - 0.0035], { lie: 'x', seg: 7, tint: DULL });
  on(kit, [0, h + 0.004, -d / 2 - 0.0035], [-1.62, 0, 0], () => on(kit, [0, 0, r + 0.0035], 0, () => {
    // Its outline from the side: over the outside and back below. The ends of the sweep close both sides
    const n = 14, arc = q => Array.from({ length: n + 1 }, (_, i) => { const a = PI * i / n; return [cos(a) * q, 0.014 + sin(a) * q * 0.94]; }), out = arc(r + 0.002), inn = arc(r - 0.002).reverse(); const L = w / 2 + 0.002;
    kit.put('steel', sweep([V([-L, 0, 0]), V([L, 0, 0])], [[r + 0.002, 0], ...out, [-r - 0.002, 0], [-r + 0.002, 0], ...inn, [r - 0.002, 0]]).toNonIndexed(), [0, 0, 0], o);
    for (const s of [-1, 1]) kit.put('steel', sweep(bend([[s * L, 0, r], [s * L, 0.014, r + 0.002], ...out.slice(1, -1).map(([z, y]) => [s * L, y, z]), [s * L, 0.014, -r - 0.002], [s * L, 0, -r]], 0.004, 1), ring(0.0032, 6)), [0, 0, 0], { tint });
    for (const x of [-0.105, 0.105]) plate(kit, 'steel', 0.03, 0.012, 0.004, [x, 0.012, r + 0.004], { r: 0.003, tint: DULL }); on(kit, [0, r * 0.94 + 0.016, 0], 0, () => { for (const s of [-1, 1]) plate(kit, 'steel', 0.022, 0.024, 0.004, [s * 0.062, 0.001, 0], { r: 0.005, tint: DULL, turn: [-PI / 2, 0, 0] }); grip(kit, 0.124, 0.03, [0, 0.005, 0], [-0.9, 0, 0], { thick: 0.01, r: 0.0036 }); });
    kit.put('lunch', shows('crew', form((u, v) => { const a = 0.55 + v * 0.62; return [-0.116 + u * 0.054, 0.014 + sin(a) * (r + 0.003) * 0.94, cos(a) * (r + 0.003)]; }, 1, 6)), [0, 0, 0], { uv: 'own' });
    // The flask and the wire over it
    on(kit, [-0.122, 0.044, 0], [0, 0, -PI / 2], () => flask(kit, { h: 0.236, r: 0.037, off: true })); rod(kit, [[-0.05, 0.004, -r + 0.004], [-0.05, 0.004, -0.043], [-0.05, 0.0, 0], [0.03, 0.0, 0], [0.03, 0.004, -0.043], [0.03, 0.004, -r + 0.004]].map(([x, y, z]) => [x, y + 0.002, z]), 0.0017, { name: 'chrome', tint: ZINC, seg: 6, r: 0.012 });
  }));
  // Inside
  wrapper(kit, rnd, [-0.06, 0.05, 0.005], 0.1, 0.15); sandwich(kit, rnd, [-0.078, 0.056, 0.012], 0.12); sandwich(kit, rnd, [-0.05, 0.062, -0.012], 3.2); kit.box('card', w - 0.02, 0.04, d - 0.02, [0, 0.009, 0], { tint: '#6d6350', edge: 0.004 }); apple(kit, rnd, [0.045, 0.05, 0.03]); on(kit, [0.105, 0.05, -0.01], [0, 1.35, 0], () => { plate(kit, 'plastic', 0.115, 0.05, 0.036, [0, 0.018, 0], { r: 0.008, cut: 0.004, n: 3, tint: WHITE, turn: [-PI / 2, 0, 0] }); plate(kit, 'plastic', 0.121, 0.056, 0.008, [0, 0.038, 0], { r: 0.01, cut: 0.0025, n: 3, tint: '#2a5f9a', turn: [-PI / 2, 0, 0] }); });
  dirty(kit, rnd, 0.27, 0.09, [0, 0.055, d / 2 + 0.0026], 0, 'run');
  on(kit, [rnd.of(0.19, 0.24), 0, rnd.of(0.13, 0.2)], rnd.of(-1, 1), () => mug(kit, 0.037)); left(kit, rnd, undefined, 0.27, [-0.23]);
}
// A soft one with a zip, silver inside
function soft(kit, rnd) {
  const [w, d, h] = [0.3, 0.2, 0.21], [tint, trim] = rnd.pick([['#2c3a52', '#c4581a'], ['#4a4d50', '#a8bf2e'], ['#5a2430', '#c9b98a']]), z = d / 2;
  kit.put('cloth', tub(w, d, 0.04, [[0.012, 0], [0.002, 0.008], [-0.004, 0.05], [-0.007, 0.11], [-0.002, 0.17], [0.003, h - 0.004], [0.005, h], [0.008, h + 0.001], [0.0105, h - 0.004], [0.012, 0.01]], { n: 6 }), [0, 0, 0], { tint, hit: 'cloth' });
  // The lining is not smooth
  kit.put('chrome', uneven(tub(w, d, 0.04, [[0.008, h + 0.002], [0.014, h - 0.004], [0.015, 0.16, 0.85], [0.014, 0.12, 0.7], [0.016, 0.07, 0.5], [0.019, 0.012, 0.35]], { n: 6 }), 0.0018), [0, 0, 0], { tint: '#c2c8ca' });
  for (const [y, e] of [[0.009, 0.0005], [h - 0.012, 0.0005]]) kit.put('rubber', tub(w, d, 0.04, [[e + 0.002, y - 0.004], [e - 0.004, y - 0.002], [e - 0.004, y + 0.002], [e + 0.002, y + 0.004]], { n: 6, band: true }), [0, 0, 0], { tint: trim });
  const zip = (y, e) => { kit.put('rubber', tub(w, d, 0.04, [[e, y], [e - 0.003, y + 0.001], [e - 0.003, y + 0.008], [e + 0.002, y + 0.009]], { n: 6, band: true }), [0, 0, 0], { tint: BLACK }); for (const [u, v] of [...Array.from({ length: 34 }, (_, i) => [(i - 16.5) * 0.0066, z - e + 0.0032]), ...Array.from({ length: 34 }, (_, i) => [(i - 16.5) * 0.0066, -z + e - 0.0032])]) kit.box('chrome', 0.0034, 0.004, 0.002, [u, y + 0.0035, v], { tint: '#9a8a52', edge: 0 }); };
  zip(h - 0.004, 0.003);
  // A pocket on the front, its own zip, a label, straps on both sides
  plate(kit, 'cloth', w - 0.07, 0.115, 0.03, [0, 0.074, z + 0.008], { r: 0.022, cut: 0.011, n: 5, tint }); kit.put('rubber', sweep(bend([[-0.09, 0.118, 0], [0.09, 0.118, 0]], 0.01), corners(0.004, 0.009, 0.001, 1)), [0, 0, z + 0.0235], { tint: BLACK }); for (let i = 0; i < 28; i++) kit.box('chrome', 0.0034, 0.004, 0.002, [(i - 13.5) * 0.0064, 0.116, z + 0.0252], { tint: '#9a8a52', edge: 0 }); on(kit, [0.075, 0.117, z + 0.027], [0, 0, 0.15], () => { kit.box('chrome', 0.009, 0.008, 0.004, [0, -0.003, 0], { tint: DULL, edge: 0.001 }); plate(kit, 'rubber', 0.007, 0.028, 0.002, [0, -0.018, 0.001], { r: 0.003, tint: trim }); });
  plate(kit, 'leather', 0.068, 0.068, 0.002, [-0.03, 0.066, z + 0.0235], { r: 0.006, cut: 0.0005, tint: '#3a3128' }); kit.put('lunch', shows('crew', new THREE.PlaneGeometry(0.056, 0.056)), [-0.03, 0.066, z + 0.0249], { uv: 'own' });
  // The top is folded back, silver below
  on(kit, [0, h + 0.002, -z - 0.002], [-2.05, 0, 0], () => on(kit, [0, 0, z], 0, () => { kit.put('cloth', tub(w + 0.004, d + 0.004, 0.042, [[0.004, 0.002], [0, 0.004], [0, 0.014], [0.006, 0.019], [0.03, 0.023]], { n: 6 }), [0, 0, 0], { tint, hit: 'cloth' }); plate(kit, 'chrome', w - 0.012, d - 0.012, 0.004, [0, 0.001, 0], { r: 0.038, cut: 0.001, n: 6, tint: '#9aa2a5', turn: [-PI / 2, 0, 0] }); kit.put('chrome', form((u, v) => [(u - 0.5) * (w - 0.06), -0.001 - 0.0045 * abs(sin(u * 5 * PI) * sin(v * 3 * PI)) ** 0.5 - 0.0008 * sin(u * 40 + v * 23), (v - 0.5) * (d - 0.05)], 30, 18), [0, 0, 0], { tint: '#b4bbbd' }); kit.put('rubber', sweep([[-0.07, 0.02, 0], [-0.05, 0.036, 0], [0, 0.041, 0], [0.05, 0.036, 0], [0.07, 0.02, 0]].map(V), corners(0.024, 0.004, 0.0015, 1)), [0, 0, 0], { tint: BLACK }); kit.put('rubber', tub(w + 0.004, d + 0.004, 0.042, [[0.004, 0.001], [-0.004, 0.003], [-0.004, 0.007], [0.002, 0.009]], { n: 6, band: true }), [0, 0, 0], { tint: trim }); }));
  // The strap: from ring to ring over the ground beside it
  for (const s of [-1, 1]) { plate(kit, 'rubber', 0.026, 0.05, 0.004, [s * (w / 2 + 0.006), 0.162, 0], { r: 0.003, tint: BLACK, turn: PI / 2 }); kit.put('chrome', new THREE.TorusGeometry(0.013, 0.0022, 6, 14), [s * (w / 2 + 0.01), 0.182, 0], { tint: ZINC, turn: PI / 2 }); }
  const X = w / 2 + 0.012, line = new THREE.CatmullRomCurve3([[X, 0.178, 0], [X + 0.014, 0.1, 0.01], [X + 0.024, 0.02, 0.03], [X + 0.05, 0.004, 0.09], [X + 0.02, 0.004, 0.19], [0.06, 0.004, 0.2], [-0.09, 0.005, 0.215], [-X - 0.03, 0.004, 0.16], [-X - 0.045, 0.004, 0.07], [-X - 0.018, 0.03, 0.02], [-X - 0.01, 0.1, 0.008], [-X, 0.178, 0]].map(V), false, 'centripetal').getPoints(64);
  kit.put('rubber', sweep(line, corners(0.026, 0.0024, 0.0008, 1)), [0, 0, 0], { tint: BLACK });
  // Inside: a pack of ice, a box, a bottle, a banana that looks out
  kit.box('dark', w - 0.05, 0.002, d - 0.05, [0, 0.05, 0], { edge: 0 }); plate(kit, 'plastic', 0.15, 0.13, 0.022, [-0.05, 0.135, -0.066], { r: 0.012, cut: 0.007, n: 3, tint: '#2f77a8', turn: [-0.08, 0, 0.05] }); for (let i = 0; i < 3; i++) plate(kit, 'plastic', 0.11, 0.006, 0.006, [-0.05, 0.168 - i * 0.02, -0.055], { r: 0.002, tint: '#2f77a8', turn: [-0.08, 0, 0.05] });
  on(kit, [-0.055, 0.085, 0.015], [0.05, 0.08, 0], () => { box(kit, 0.15, 0.1, 0.06, RED); }); banana(kit, [-0.045, 0.158, 0.022], [0.05, 0.35, 0]); on(kit, [0.09, 0.05, -0.02], [-0.1, 0, -0.1], () => { turned(kit, 'glass', [[0, 0], [0, 0.031], [0.05, 0.032], [0.054, 0.0305], [0.09, 0.032], [0.125, 0.031], [0.16, 0.014], [0.172, 0.0125], [0.172, 0]], [0, 0, 0], { seg: 18, tint: '#a9cad4', bevel: 0.003 }); turned(kit, 'plastic', [[0.166, 0], [0.166, 0.0155], [0.184, 0.0148], [0.214, 0.012], [0.214, 0]], [0, 0, 0], { seg: 14, tint: '#2a5f9a' }); });
  dirty(kit, rnd, 0.26, 0.1, [0, 0.07, z + 0.0258], 0, 'dirt'); left(kit, rnd, ['core', 'peel', 'foil', 'cup', 'crisps', 'can'], 0.32);
}
// A box of milky plastic with a lid that clips on. food(top) = what is in an open one
function box(kit, w, d, h, tint, food = null) {
  const pale = { tint: '#c3cac6', hit: 'plastic' }; kit.put('plastic', tub(w, d, 0.018, [[0.012, 0], [0.007, 0.003], [0.003, h - 0.008], [0, h - 0.007], [0, h - 0.004], [0.002, h - 0.002], [0.005, h - 0.002], [0.008, h - 0.008, 0.9], [0.012, 0.005, 0.7]], { n: 4 }), [0, 0, 0], pale);
  if (food) return food(h);
  lid(kit, w, d, h - 0.004, tint);
}
function lid(kit, w, d, y, tint) { on(kit, [0, y, 0], 0, () => { kit.put('plastic', tub(w + 0.007, d + 0.007, 0.02, [[0.004, 0], [0, 0.001], [0, 0.008], [0.002, 0.0105], [0.01, 0.011], [0.013, 0.007], [0.017, 0.007], [0.02, 0.0095], [0.03, 0.0095]], { n: 4 }), [0, 0, 0], { tint, hit: 'plastic' }); for (let i = 0; i < 4; i++) on(kit, [0, 0, 0], i * PI / 2, () => { const out = (i % 2 ? w : d) / 2 + 0.005, long = (i % 2 ? d : w) * 0.46; plate(kit, 'plastic', long, 0.024, 0.0035, [0, -0.004, out], { r: 0.004, cut: 0.001, tint }); plate(kit, 'plastic', long * 0.8, 0.004, 0.005, [0, -0.011, out + 0.001], { r: 0.0015, tint }); }); }); }
const noodles = (kit, rnd, w, d, y) => { kit.put('rubber', uneven(form((u, v) => [(u - 0.5) * w, y - 0.012 + 0.012 * sin(u * PI) * sin(v * PI), (0.5 - v) * d], 8, 6), 0.0025), [0, 0, 0], { tint: '#a8431f' }); for (let i = 0; i < 46; i++) { const u = rnd.of(-0.44, 0.44), v = rnd.of(-0.42, 0.42); kit.put('rubber', new THREE.CylinderGeometry(0.0052, 0.0052, 0.027, 7).rotateZ(PI / 2), [u * w, y - 0.004 + 0.012 * cos(u * 3) * cos(v * 3) + rnd() * 0.004, v * d], { tint: rnd.pick(['#c98f3a', '#bd742c', '#b5571f', '#cda04e']), turn: [0, rnd() * 6, rnd.of(-0.35, 0.35)] }); } for (let i = 0; i < 9; i++) kit.put('rubber', uneven(new THREE.IcosahedronGeometry(rnd.of(0.005, 0.008), 1), 0.001, i), [rnd.of(-0.4, 0.4) * w, y + 0.009, rnd.of(-0.38, 0.38) * d], { tint: rnd.pick(['#7a2a16', '#5a2a18', '#4f7a2c']) }); };
// Boxes of plastic from home and a bag of brown paper
function tubs(kit, rnd) {
  const c = [RED, '#2a5f9a', '#3f7a4a', '#c98a1c'], [a, b] = rnd() < 0.5 ? [c[0], c[1]] : [c[2], c[3]];
  on(kit, [0.115, 0, -0.03], rnd.of(-0.12, 0.12), () => { box(kit, 0.21, 0.15, 0.075, a); on(kit, [0.008, 0.0825, 0.004], 0.12, () => { box(kit, 0.17, 0.12, 0.06, b); named(kit, rnd, [0, 0.03, 0.0605], [-0.06, 0, 0], 0.1); on(kit, [-0.01, 0.0665, 0], 0.5, () => fork(kit, [0, 0, 0], 0)); }); });
  on(kit, [0.1, 0, 0.21], rnd.of(-0.35, 0.35), () => { box(kit, 0.2, 0.14, 0.065, a, h => noodles(kit, rnd, 0.178, 0.118, h - 0.012)); fork(kit, [0.05, 0.062, 0.015], [0, 2.5, -0.22]); }); on(kit, [0.27, 0.008, 0.1], [0, 1.1, 0], () => on(kit, [0, 0.004, 0], [PI + 0.02, 0, 0], () => lid(kit, 0.2, 0.14, 0, a)));
  // The bag: creased, its edge cut in teeth, grease at the bottom
  on(kit, [-0.17, 0, -0.03], rnd.of(-0.4, 0.4), () => {
    const line = corners(0.2, 0.125, 0.006, 1), n = 40, h = 0.255, k = rnd() * 9, along = u => { const q = u * line.length, i = floor(q) % line.length, [x0, z0] = line[i], [x1, z1] = line[(i + 1) % line.length], t = q - floor(q); return [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t]; };
    const wall = e => (u, v) => { const [x, z] = along(u), y = v * h, wave = sin(u * 31 + v * 9 + k) * sin(v * 19 - u * 12) * 0.0045 + sin(u * 63 + v * 21) * 0.0018, k1 = 1 + e + wave / 0.07 * min(1, v * 5) - 0.1 * v * v, side = abs(z) < 0.05 ? 0.011 * sin(v * PI / 2) * (1 - (z / 0.0625) ** 2) : 0; return [x * k1 - Math.sign(x) * side, y + (v === 1 ? 0.004 * (floor(u * n) % 2) + 0.012 * sin(u * 9 + k) : 0), -z * k1]; }, dim = q => (u, v) => q * (0.78 + 0.22 * sin(u * 31 + v * 9 + k) * sin(v * 19 - u * 12)) * (v < 0.25 ? 0.62 + v * 1.5 : 1);
    kit.put('paper', form(wall(0), n, 14, { shade: dim(1), round: true }), [0, 0, 0], { tint: '#a57f4e', hit: 'paper' }); const inside = form(wall(-0.012), n, 14, { shade: (u, v) => 0.3 + 0.5 * v, round: true }); inside.setIndex([...inside.index.array].reverse()); inside.computeVertexNormals(); kit.put('paper', inside, [0, 0, 0], { tint: '#a57f4e' });
    kit.box('dark', 0.165, 0.002, 0.098, [0, 0.1, 0], { edge: 0 }); milk(kit, [-0.036, 0.125, 0], [0.04, 0.08, 0.05]); apple(kit, rnd, [0.043, 0.165, 0.004]); named(kit, rnd, [0, 0.13, 0.0665], [-0.04, 0, 0.04], 0.1);
  });
  left(kit, rnd, ['sandwich', 'core', 'foil', 'cup', 'peel'], 0.27, [-0.2]);
}
// Three round tins on each other in a frame, one of them already taken out
function tins(kit, rnd) {
  const R = 0.075, H = 0.062, tint = '#b9bfc0', tin = y => { kit.put('chrome', lathe([[0, 0.0005], [0, R - 0.01], [0.003, R - 0.004], [0.012, R - 0.001], [H - 0.016, R], [H - 0.013, R + 0.003], [H - 0.009, R + 0.003], [H - 0.006, R - 0.001], [H, R - 0.001], [H, R - 0.003], [H - 0.008, R - 0.004], [0.006, R - 0.006], [0.004, 0.0005]]), [0, y, 0], { tint, hit: 'metal' }); }, top = y => kit.put('chrome', lathe([[0, 0.0005], [0, R - 0.005], [-0.006, R - 0.0045], [-0.006, R + 0.0015], [0.006, R + 0.002], [0.01, R - 0.004], [0.013, R - 0.02], [0.013, 0.02], [0.011, 0.014], [0.011, 0.0005]]), [0, y, 0], { tint, hit: 'metal' });
  on(kit, [-0.06, 0, -0.03], rnd.of(-0.5, 0.5), () => {
    for (let i = 0; i < 2; i++) tin(0.004 + i * (H - 0.004)); const y = 0.004 + 2 * (H - 0.004) + 0.004; top(y);
    // The frame, its clamps on both sides stand open
    for (const s of [-1, 1]) { plate(kit, 'chrome', 0.022, 0.2, 0.0022, [s * (R + 0.0055), 0.102, 0], { r: 0.004, cut: 0.0005, tint: DULL, turn: PI / 2 }); cyl(kit, 'chrome', 0.0045, 0.008, [s * (R + 0.008), 0.196, 0], { lie: 'x', seg: 10, tint: ZINC }); on(kit, [s * (R + 0.009), 0.05, 0], [0, 0, -s * 0.5], () => { plate(kit, 'chrome', 0.016, 0.05, 0.002, [0, 0.024, 0], { r: 0.005, tint: ZINC, turn: PI / 2 }); cyl(kit, 'chrome', 0.004, 0.018, [0, 0, 0], { lie: 'z', seg: 8, tint: DULL }); }); }
    kit.box('chrome', 2 * R + 0.013, 0.0025, 0.022, [0, 0.0005, 0], { tint: DULL, edge: 0 }); on(kit, [0, 0.196, 0], [0.95, 0, 0], () => { const X = R + 0.0125; rod(kit, [[-X, 0, 0], [-X, 0.05, 0], [X, 0.05, 0], [X, 0, 0]], 0.0032, { name: 'chrome', tint: ZINC, seg: 8, r: 0.03, n: 6 }); kit.put('wood', new THREE.CapsuleGeometry(0.0095, 0.062, 4, 12).rotateZ(PI / 2), [0, 0.05, 0], { tint: '#8a5a30', uv: 'grain' }); });
  });
  // The third one, with stew and rice
  on(kit, [0.17, 0, 0.12], 0, () => {
    tin(0); kit.put('plastic', uneven(form((u, v) => { const a = u * 2 * PI, r = v * (R - 0.006); return [cos(a) * r, H - 0.018 + 0.002 * sin(a * 3) * v, sin(a) * r]; }, 20, 4, { round: true }), 0.0008), [0, 0, 0], { tint: '#6a2c12' });
    for (let i = 0; i < 15; i++) { const a = rnd() * 6.3, r = (R - 0.02) * rnd() ** 0.5; kit.put('rubber', uneven(new THREE.IcosahedronGeometry(rnd.of(0.007, 0.012), 1), 0.0016, i), [cos(a) * r, H - 0.016, sin(a) * r], { tint: rnd.pick(['#c96a1f', '#4a2012', '#d8b46a', '#5b1f10']), scale: [1, 0.7, 1] }); } for (let i = 0; i < 70; i++) { const a = 2.2 + rnd() * 1.9, r = (R - 0.012) * rnd.of(0.25, 1); kit.put('rubber', new THREE.OctahedronGeometry(0.0032).scale(0.75, 0.75, 1.7), [cos(a) * r, H - 0.013 + rnd() * 0.007, sin(a) * r], { tint: '#ddd8c4', turn: [rnd.of(-0.5, 0.5), rnd() * 6, 0] }); }
    fork(kit, [0.045, H + 0.004, 0.01], [0, 2.7, -0.13]);
  });
  on(kit, [0.02, 0, 0.17], 0.5, () => { on(kit, [0, 0.0135, 0], [PI, 0, 0], () => top(0)); });
  // The flask beside it stands on its own, with its cup
  on(kit, [-0.23, 0, 0.02], rnd() * 6, () => flask(kit, { h: 0.29, r: 0.042, look: rnd.pick(['#2f5a48', '#2b4a72', '#8f1f16']), off: true })); on(kit, [-0.19, 0, 0.16], rnd.of(1, 3), () => mug(kit, 0.04, 0.066, true, '#b9bfc0'));
  left(kit, rnd, ['news', 'sandwich', 'core', 'crisps', 'peel'], 0.31, [-0.1]);
}
export const LUNCHES = { cooler, pail, soft, tubs, tins };
const turns = new WeakMap();
export function lunch(kit, rnd) {
  if (!turns.get(kit)?.length) turns.set(kit, Object.keys(LUNCHES).map(n => [rnd(), n]).sort((a, b) => a[0] - b[0]).map(q => q[1]));
  LUNCHES[turns.get(kit).pop()](kit, rnd);
}
