// Barriers of plastic that are filled with water, two of them pinned together: barrier(kit, rnd) draws them along x, as large as PIECES.barrier in plan.js. Bullets meet what is drawn, people its box
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { soft } from '../../../duel/maps/large/kit.js';
import { ring, sweep } from '../shapes.js';
import { clouds, dirty } from './mixer.js';
import { PIECES } from './plan.js';
import { cyl, shade } from './site.js';
import { print, turned } from './small.js';

const { PI, abs, cos, max, sin, sqrt } = Math, mix = (a, b, k) => a + (b - a) * k, V = p => new THREE.Vector3(...p);
const [[WIDE, HIGH, DEEP]] = PIECES.barrier, LONG = WIDE / 2 - 0.06;   // m of one of them, between two there is room for the pin
const SIDE = [[0, 0.24], [0.012, 0.247], [0.17, 0.247], [0.19, 0.24], [0.36, 0.135], [0.39, 0.125], [0.84, 0.093], [0.875, 0.084], [0.893, 0.068], [HIGH, 0.045]];   // [height, half of how deep it is there]
const SLOT = { x: [0.24, 0.46], y: 0.085 }, PANEL = { x: [0.07, 0.6], y: [0.435, 0.79], deep: 0.016, soft: 0.012 };
const half = y => { for (let i = 1; i < SIDE.length; i++) if (y <= SIDE[i][0]) return mix(SIDE[i - 1][1], SIDE[i][1], (y - SIDE[i - 1][0]) / (SIDE[i][0] - SIDE[i - 1][0])); return SIDE.at(-1)[1]; };
const inside = (v, [a, b], e) => soft(a, a + e, v) * soft(b, b - e, v);
// How far its side is from its middle: rounded ends, two panels pressed in, the wall between them bulges from the water
function out(x, y, seed, s) {
  const a = abs(x), end = max(0, a - (LONG / 2 - 0.02)) / 0.02, panel = inside(a, PANEL.x, PANEL.soft) * inside(y, PANEL.y, PANEL.soft), foot = inside(a, [0.03, 0.69], 0.05) * inside(y, [0.2, 0.35], 0.03);
  return half(y) - 0.018 * (1 - sqrt(max(0, 1 - end * end))) - PANEL.deep * panel + 0.009 * (clouds(x + seed, y, s * 3, 3) - 0.45) * soft(0, 0.1, y) * soft(HIGH, 0.8, y) - 0.006 * foot * (sin(a * 60) > 0 ? 1 : 0);
}
function shell(seed, tint) {
  const xs = [...new Set([0, 0.035, ...[...PANEL.x.flatMap((v, i) => i ? [v - PANEL.soft, v] : [v, v + PANEL.soft]), 0.13, 0.18, ...SLOT.x.flatMap(v => [v - 0.0005, v + 0.0005]), 0.3, 0.35, 0.4, 0.52, 0.64, 0.68, LONG / 2 - 0.02, LONG / 2 - 0.012, LONG / 2 - 0.005, LONG / 2]].flatMap(v => [v, -v]))].sort((a, b) => a - b);
  const ys = [0, 0.012, 0.05, SLOT.y, 0.13, 0.17, 0.19, 0.23, 0.28, 0.33, 0.36, 0.39, ...PANEL.y.flatMap((v, i) => i ? [v - PANEL.soft, v] : [v, v + PANEL.soft]), 0.5, 0.56, 0.62, 0.68, 0.73, 0.84, 0.875, 0.893, HIGH].sort((a, b) => a - b);
  // Around it: up its front, over the top, down its back
  const loop = [...ys.map(y => [y, 1]), ...ys.toReversed().map(y => [y, -1])], m = loop.length, n = ys.length, pos = [], index = [];
  for (const x of xs) { const a = abs(x), cut = a > SLOT.x[0] && a < SLOT.x[1]; for (const [y, s] of loop) { const v = cut ? max(y, SLOT.y) : y; pos.push(x, v, s * out(x, v, seed, s)); } }
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; index.push(a, a + m, b + m, a, b + m, b); }
  for (const [i, turn] of [[0, 1], [xs.length - 1, 0]]) for (let j = 0; j < n - 1; j++) { const a = i * m + j, b = a + 1, c = i * m + m - 1 - j, d = c - 1; index.push(...turn ? [a, b, d, a, d, c] : [a, d, b, a, c, d]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals();
  return dirty(toCreasedNormals(g, 0.55), tint, seed, (x, y) => 0.24 * soft(0.2, 0, y) + 0.1 * soft(0.84, HIGH, y), 0);
}
function one(kit, rnd, red, said) {
  const seed = rnd.of(1, 40), tint = shade(rnd, red ? '#bf3a22' : '#d3d3cb', 0.05), dim = red ? '#98301d' : '#aeaea6';
  kit.put('plastic', shell(seed, tint), [0, 0, 0], { hit: 'plastic' });
  // Where it is filled: a lid with a grip across it. A plug at its foot lets the water out
  for (const x of [-0.42, 0.42]) { const cap = x > 0; cyl(kit, 'plastic', 0.041, 0.008, [x, HIGH + 0.002, 0], { seg: 18, tint: dim }); if (cap) { kit.put('plastic', turned([[0.034, 0], [0.034, 0.012], [0.031, 0.015], [0, 0.015]], 18, 0.2), [x, HIGH + 0.005, 0], { tint: BLACK }); kit.box('plastic', 0.052, 0.009, 0.011, [x, HIGH + 0.019, 0], { tint: BLACK, edge: 0.002, turn: rnd() * 3 }); } else cyl(kit, 'dark', 0.03, 0.001, [x, HIGH + 0.0065, 0], { seg: 16 }); }
  for (const s of [-1, 1]) kit.within([0, 0, 0], s > 0 ? 0 : PI, () => {
    const z = half(0.1); kit.put('plastic', turned([[0.034, 0], [0.034, 0.005], [0.024, 0.007], [0.023, 0.015], [0.02, 0.018], [0, 0.018]], 16, 0.2).rotateX(PI / 2), [0.05, 0.1, z], { tint: BLACK }); kit.box('plastic', 0.03, 0.007, 0.007, [0.05, 0.0965, z + 0.02], { tint: '#33373a', edge: 0.001 });
    // Stuck into the panels: stripes that shine, what one has to know. Sprayed on: whose it is
    const lean = Math.atan((0.125 - 0.093) / 0.45), stuck = (id, w, h, x, y, up = 0.0065) => print(kit, id, w, h, [x, y, half(y) - PANEL.deep + up], [-lean, 0, rnd.of(-0.02, 0.02)]);
    stuck('chevron', 0.48, 0.06, -0.335, 0.725); stuck('chevron', 0.48, 0.06, 0.335, 0.725);
    if (said === s) stuck('brand', 0.48, 0.12, red ? 0.335 : -0.335, 0.58); else stuck('stencil', 0.44, 0.055, -0.335, 0.6); if (said !== s || red) stuck('water', 0.17, 0.085, red ? -0.22 : 0.48, 0.52);
  });
}
const BLACK = '#1d2022';
export function barrier(kit, rnd) {
  const said = rnd.pick([-1, 1]), first = rnd() < 0.5;
  for (const [i, x] of [-WIDE / 4, WIDE / 4].entries()) { const red = first === !i; kit.within([x, 0, 0], 0, () => one(kit, rnd, red, red ? said : 0)); }
  // Ears that reach into each other and the pin through them
  for (const [i, y] of [0.14, 0.24, 0.45, 0.55, 0.72, 0.82].entries()) { const s = i % 2 ? 1 : -1; kit.put('plastic', sweep([[0, 0, 0], [0, 0.06, 0]].map(V), Array.from({ length: 12 }, (_, k) => { const a = k / 11 * PI; return [s * (sin(a) * 0.045), cos(a) * 0.045]; }).concat([[-s * 0.065, -0.045], [-s * 0.065, 0.045]]).map(([x, z]) => [z, x]), { up: [1, 0, 0] }), [0, y, 0], { tint: s > 0 === first ? '#d0d0c8' : '#b83822' }); }
  cyl(kit, 'iron', 0.0135, 0.8, [0, 0.5, 0], { seg: 10, tint: '#8f979a' }); kit.put('iron', sweep([[-0.045, 0.9, 0], [0.045, 0.9, 0]].map(V), ring(0.011, 8)), [0, 0, 0], { tint: '#8f979a' });
  // It leaks
  if (rnd() < 0.5) kit.put('wet', new THREE.PlaneGeometry(1.1, 0.7).rotateX(-PI / 2), [rnd.pick([-1, 1]) * 0.7, 0.002, 0.42 * said], { uv: 'own', turn: rnd.of(-0.4, 0.4) });
}
