// The water tank: a bottle of white plastic for 1000 litres in a cage of tubes on a pallet, half empty, one sees through its wall how far the water stands. A tap at the front (z) that drips, a hose, its lid on a chain.
//   tank(kit, rnd);   as DRAW in things.js. Bullets meet what is drawn (`hit`), people the box in PIECES. What is written on it is in machines.js
import * as THREE from 'three';
import { bend, form, mould, ring as circle, sweep } from '../shapes.js';
import { pipe } from '../things.js';
import { mark } from '../hospital-surfaces.js';
import { arc, nut, plate, tag, turned } from './machines.js';
import { clouds } from './mixer.js';
import { PIECES } from './plan.js';
import { cyl } from './site.js';
import { lumber } from './supplies.js';

const { PI, sin, cos, abs, max, min, hypot } = Math, ZINC = '#a4abad', BLACK = '#1d2022', RED = '#a3261a', METAL = 'metal';
const [[W, H, D]] = PIECES.tank, FOOT = 0.14, TOP = H - 0.075;   // m: height of the pallet, where the bottle ends

export function tank(kit, rnd) {
  const level = rnd.of(0.45, 0.85);
  pallet(kit, rnd); bottle(kit, level, rnd() * 40); cage(kit); lid(kit, rnd); tap(kit, rnd);
  // Labels on plates in the cage
  for (const s of [1, -1]) kit.within([0, 0, 0], s > 0 ? 0 : PI, () => {
    const z = D / 2 - 0.004; kit.box('iron', 0.42, 0.3, 0.003, [s > 0 ? -0.29 : 0.1, 0.66, z], { tint: '#c3c8c6', edge: 0 }); kit.put('machines', tag(0.36, 0.27, 'water'), [s > 0 ? -0.29 : 0.1, 0.81, z + 0.004], { uv: 'own' });
    if (s < 0) { kit.box('iron', 0.26, 0.12, 0.003, [-0.36, 0.72, z], { tint: '#c3c8c6', edge: 0 }); kit.put('machines', tag(0.24, 0.1, 'plate'), [-0.36, 0.78, z + 0.004], { uv: 'own' }); }
  });
}

// ---- What it stands on ----
function pallet(kit, rnd) {
  for (const z of [-D / 2 + 0.055, 0, D / 2 - 0.055]) { lumber(kit, rnd, [W - 0.01, 0.1, 0.018], [0, 0.009, z], { turn: [-PI / 2, 0, 0], tint: '#9c8560', nails: 0 }); for (const x of [-W / 2 + 0.08, 0, W / 2 - 0.08]) kit.box('ply', 0.14, 0.076, 0.1, [x, 0.018, z], { tint: '#94805c', edge: 0.004, uv: 'grain', hit: 'wood' }); lumber(kit, rnd, [W - 0.01, 0.1, 0.018], [0, 0.103, z], { turn: [-PI / 2, 0, 0], tint: '#9c8560', nails: 0 }); }
  for (let i = 0; i < 7; i++) if (i !== 4) lumber(kit, rnd, [D, 0.12, 0.018], [(i - 3) * (W - 0.13) / 6, 0.121, 0], { turn: [-PI / 2, PI / 2, 0], tint: i % 3 ? '#a48d67' : '#8f7a5a', nails: 1 });
  kit.box('iron', W - 0.05, 0.008, D - 0.05, [0, FOOT - 0.01, 0], { tint: '#6d7477', edge: 0, hit: METAL });
}

// ---- The bottle ----
// Blown plastic: round corners, a frame that is pressed in on each side, waves under the lid. Its colour says where the water is, how old the plastic is and where something green grows
function bottle(kit, level, seed) {
  const X = W / 2 - 0.035, Z = D / 2 - 0.035, r = 0.11, m = 72, line = [], half = [X - r, Z - r], total = 4 * (half[0] + half[1]) + 2 * PI * r;
  for (let i = 0; i < m; i++) { let s = i / m * total; for (const [q, [long, at]] of [[2 * half[0], 0], [2 * half[1], 1], [2 * half[0], 2], [2 * half[1], 3]].entries()) { const c = [[-half[0], half[1]], [half[0], half[1]], [half[0], -half[1]], [-half[0], -half[1]]][q], go = [[1, 0], [0, -1], [-1, 0], [0, 1]][q], out = [[0, 1], [1, 0], [0, -1], [-1, 0]][q]; if (s < long) { line.push([c[0] + go[0] * s + out[0] * r, c[1] + go[1] * s + out[1] * r, ...out, abs(s - long / 2) / long * 2]); break; } s -= long; if (s < PI / 2 * r) { const a = s / r, nx = out[0] * cos(a) + go[0] * sin(a), nz = out[1] * cos(a) + go[1] * sin(a), e = [c[0] + go[0] * long, c[1] + go[1] * long]; line.push([e[0] + nx * r, e[1] + nz * r, nx, nz, 1]); break; } s -= PI / 2 * r; } }
  const n = line.length, y0 = FOOT, y1 = TOP, round = 0.07, ups = [0, 0.012, 0.03, 0.06, 0.1, 0.16, 0.24, 0.32, 0.4, 0.48, 0.56, 0.64, 0.72, 0.8, 0.86, 0.9, 0.94, 0.97, 0.988, 1].map(k => y0 + (y1 - y0) * k), wet = [level - 0.012, level - 0.004, level + 0.004, level + 0.012], rows = [...ups.filter(y => wet.every(w => abs(w - y) > 0.012)), ...wet].sort((a, b) => a - b);
  // How far a place lies inside of the largest line around it
  const tuck = y => { const e = max(0, round - (y - y0), round - (y1 - y)); return round - Math.sqrt(max(0, round * round - e * e)); }, press = (k, y) => { const v = (y - y0) / (y1 - y0), f = min(1, max(0, (0.86 - k) * 14)) * min(1, max(0, (0.86 - abs(v - 0.5) * 2) * 9)); return 0.013 * f + (f > 0.5 ? 0.004 * (0.5 + 0.5 * cos(v * PI * 14)) : 0); };
  const at = (i, y) => { const [x, z, nx, nz, k] = line[i % n], e = tuck(y) + press(k, y); return [x - nx * e, y, z - nz * e]; };
  const pick = (i, y) => { const [x, z] = line[i % n], c = new THREE.Color('#d6d8cd'), spots = clouds(x + seed, y, z, 4); if (y < level) c.set('#8fa39c').lerp(new THREE.Color('#5f7d70'), 0.6 * min(1, (level - y) * 1.6)); if (abs(y - level) < 0.006) c.set('#e4ebe6'); c.lerp(new THREE.Color('#4f6a3c'), (y < level + 0.03 ? 0.5 : 0.08) * max(0, spots - 0.45) * 2.4); c.lerp(new THREE.Color('#8d8468'), 0.5 * max(0, 0.32 - (y - y0)) * 2 * spots + 0.25 * max(0, clouds(x, y * 0.4, z + seed, 9) - 0.55)); return c; };
  const g = form((u, v) => at(Math.round(u * n) % n, rows[Math.round(v * (rows.length - 1))]), n, rows.length - 1, { round: true }), col = g.attributes.color; rows.forEach((y, j) => { for (let i = 0; i < n; i++) pick(i, y).toArray(col.array, (j * n + i) * 3); });
  kit.put('plastic', g, [0, 0, 0], { hit: 'plastic' });
  // Its top, with ridges that run from the lid to the corners
  const top = form((u, v) => { const [x, y, z] = at(Math.round(u * n) % n, y1), k = 1 - v, a = Math.atan2(z, x), q = hypot(x, z) * k; return [x * k, y + 0.012 * min(1, v * 4) + (q > 0.17 ? 0.007 * max(0, sin(a * 8)) * min(1, v * 5) : 0), z * k]; }, n, 7, { round: true, shade: (u, v) => 0.86 + 0.12 * clouds(u * 9, v * 2, seed, 3) }); kit.put('plastic', top, [0, 0, 0], { tint: '#d0d2c6' });
  kit.put('machines', tag(0.13, 0.62, 'scale'), [0.236, 0.6, D / 2 - 0.0475], { uv: 'own' });
}

// ---- The cage ----
function cage(kit) {
  const x = W / 2 - 0.011, z = D / 2 - 0.011, r = 0.1, o = { tint: ZINC, hit: METAL }, heights = [0.2, 0.38, 0.56, 0.74, 0.92, H - 0.09];
  // Rings around it with round corners, uprights behind them, pressed flat and welded where they cross
  const around = y => { const p = [...arc(x - r, z - r, r, PI / 2, 0, 4), ...arc(x - r, -z + r, r, 0, -PI / 2, 4), ...arc(-x + r, -z + r, r, -PI / 2, -PI, 4), ...arc(-x + r, z - r, r, PI, PI / 2, 4)].map(([a, b]) => new THREE.Vector3(a, y, b)); return [...p, p[0].clone()]; };
  for (const y of heights) kit.put('iron', sweep(around(y), circle(0.0105, 7)), [0, 0, 0], o);
  for (const s of [-1, 1]) for (const [list, spot, turn] of [[[-0.48, -0.32, -0.16, 0, 0.16, 0.32, 0.48], u => [u, s * (z - 0.013)], 0], [[-0.38, -0.19, 0, 0.19, 0.38], u => [s * (x - 0.013), u], PI / 2]]) for (const u of list) {
    const [a, b] = spot(u); if (!turn && s > 0 && abs(u) < 0.01) { cyl(kit, 'iron', 0.0095, H - 0.09 - 0.38, [a, (H - 0.09 + 0.38) / 2, b], { seg: 7, ...o }); } else cyl(kit, 'iron', 0.0095, H - 0.09 - FOOT, [a, (H - 0.09 + FOOT) / 2, b], { seg: 7, ...o });
    for (const y of heights) if (turn || s < 0 || abs(u) > 0.01 || y > 0.3) kit.put('iron', new THREE.BoxGeometry(turn ? 0.012 : 0.034, 0.03, turn ? 0.034 : 0.012), [a + (turn ? s * 0.01 : 0), y, b + (turn ? 0 : s * 0.01)], { tint: '#8f9698' });
  }
  // Feet screwed to the pallet, two bars over the bottle
  for (const a of [-1, 1]) { for (const b of [-1, 1]) { kit.box('iron', 0.07, 0.006, 0.05, [a * 0.42, FOOT - 0.002, b * (z - 0.03)], { tint: '#8f9698', edge: 0 }); nut(kit, [a * 0.42, FOOT + 0.007, b * (z - 0.035)], 0.008, 'y'); } }
  for (const a of [-0.33, 0.33]) { kit.put('iron', sweep(bend([[a, H - 0.09, z], [a, H - 0.045, z - 0.03], [a, H - 0.045, -z + 0.03], [a, H - 0.09, -z]], 0.03, 3), [[0.02, -0.004], [0.02, 0.004], [-0.02, 0.004], [-0.02, -0.004]]), [0, 0, 0], o); for (const b of [-1, 1]) nut(kit, [a, H - 0.036, b * (z - 0.09)], 0.008, 'y'); }
}

// ---- The lid and the tap ----
function lid(kit, rnd) {
  const y = TOP + 0.006, on = rnd() * 3;
  turned(kit, 'plastic', [[0.118, 0], [0.118, 0.022], [0.1, 0.028]], [0, y, 0], { seg: 30, tint: '#c4c7bb' });
  turned(kit, 'plastic', [[0.112, 0.018], [0.112, 0.05], [0.106, 0.056], [0.088, 0.056], [0.084, 0.05], [0, 0.05]], [0, y, 0], { seg: 32, tint: RED, hit: 'plastic' });
  for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * PI; kit.put('plastic', new THREE.BoxGeometry(0.008, 0.03, 0.012), [cos(a) * 0.114, y + 0.034, sin(a) * 0.114], { tint: '#8c1f15', turn: -a }); }
  for (let i = 0; i < 2; i++) kit.box('plastic', 0.15, 0.014, 0.016, [0, y + 0.048, 0], { tint: '#8c1f15', edge: 0.003, turn: i * PI / 2 + on }); turned(kit, 'plastic', [[0.02, 0], [0.02, 0.016], [0.015, 0.02], [0, 0.02]], [0, y + 0.05, 0], { seg: 14, tint: '#d9dbd6' });
}
function tap(kit, rnd) {
  const y = 0.215, z = D / 2 - 0.06;
  // Pressed into the bottle: a dark pocket, a collar, the body with its handle across, a cap for the hose
  kit.put('plastic', mould(0.24, 0.17, 0.03, { r: 0.05, soft: 0.008, holes: [[0, 0, 0.19, 0.12]], n: 4 }), [0, y + 0.01, z + 0.012], { tint: '#b4b8ac' }); kit.box('dark', 0.19, 0.12, 0.004, [0, y - 0.05, z + 0.004], { edge: 0 });
  turned(kit, 'plastic', [[0.05, -0.02], [0.05, 0.01], [0.038, 0.014], [0.038, 0.05], [0.047, 0.052], [0.047, 0.062], [0.036, 0.066], [0.036, 0.09]], [0, y, z], { lie: 'z', seg: 20, tint: BLACK, hit: METAL });
  for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI; kit.put('plastic', new THREE.BoxGeometry(0.01, 0.01, 0.03), [cos(a) * 0.05, y + sin(a) * 0.05, z], { tint: '#26292b', turn: [0, 0, a] }); }
  cyl(kit, 'plastic', 0.012, 0.05, [0, y + 0.055, z + 0.032], { seg: 12, tint: BLACK }); kit.put('plastic', plate([[-0.018, -0.012], [0.1, -0.009], [0.108, 0], [0.1, 0.009], [-0.018, 0.012]], 0.009, { cut: 0.002 }), [0, y + 0.082, z + 0.032], { tint: RED, turn: [-PI / 2, 0, 0.35] });
  // A hose is pushed on it, a clamp holds it. It lies in rings before the tank and ends in a puddle
  const out = z + 0.085; cyl(kit, 'iron', 0.031, 0.014, [0, y, out + 0.024], { lie: 'z', seg: 16, tint: '#c4c8c5' }); kit.box('iron', 0.014, 0.012, 0.016, [0, y + 0.03, out + 0.024], { tint: ZINC, edge: 0 });
  const line = [[0, y, out], [0, y - 0.004, out + 0.06], [0.03, y - 0.09, out + 0.12], [0.1, 0.03, out + 0.13]]; for (let i = 0; i <= 26; i++) { const a = -0.4 + i / 26 * 4.4 * PI, r = 0.15 - 0.012 * (i / 26) + (i % 3) * 0.003; line.push([0.33 + cos(PI + a) * r * 1.05, 0.02 + i / 26 * 0.05, out + 0.02 + 0.1 + sin(PI + a) * r * 0.62]); } line.push([0.55, 0.021, out + 0.13], [0.62, 0.02, out + 0.07]);
  kit.put('rubber', pipe(line, 0.0185, 8, 150), [0, 0, 0], { tint: '#2f5d46' });
  kit.put('grime', mark(new THREE.PlaneGeometry(0.95, 0.6).rotateX(-PI / 2), 'dirt'), [0.5, 0.0045, out + 0.08], { uv: 'own', tint: '#3c4246' }); for (let i = 0; i < 3; i++) kit.put('sheen', new THREE.SphereGeometry(rnd.of(0.04, 0.09), 12, 4, 0, 2 * PI, 0, PI / 2).scale(1.5, 0.03, 0.9), [0.62 + rnd.of(-0.1, 0.1), 0.004, out + 0.1 + rnd.of(-0.04, 0.06)], { tint: '#4a565c' });
}
