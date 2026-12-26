// What stands on a floor of the skyscraper that is being built. DRAW[id](kit, rnd, { high, walls, theme }) draws a thing around its middle, what stops people and bullets is taken from PIECES in plan.js, so the plan can be tried without it
import * as THREE from 'three';
import { bar, pipe } from '../things.js';
import { board } from './materials.js';
import { PIECES } from './plan.js';

const { PI, sin, cos, floor } = Math;
const SURFACE = { container: 'metal', crates: 'wood', bricks: 'concrete', brick: 'concrete', bags: 'sand', sheets: 'wood', rebar: 'metal', pipes: 'metal', scaffold: 'metal', rail: 'wood', toilet: 'metal', spool: 'wood', mixer: 'metal', generator: 'metal' };
const PAINT = [['#8f3b26', '#2e5a78', '#5d6a3c'], ['#a8842c', '#37505c', '#7a2f2a'], ['#3f6b5a', '#8a8f92', '#99501f']];
const cyl = (kit, name, r, long, at, { lie = '', seg = 14, r2 = r, ...o } = {}) => { const g = new THREE.CylinderGeometry(r2, r, long, seg); if (lie === 'x') g.rotateZ(PI / 2); if (lie === 'z') g.rotateX(PI / 2); kit.put(name, g, at, o); };
const shade = (rnd, c, much = 0.12) => '#' + new THREE.Color(c).multiplyScalar(1 + rnd.of(-much, much)).getHexString();

export const DRAW = {
  // Ribbed sheets in a frame of beams, its doors at one end, shut for good
  container(kit, rnd, { theme }) {
    const [[w, h, d]] = PIECES.container, tint = rnd.pick(PAINT[theme]), dim = shade(rnd, tint, 0.05), o = { tint, edge: 0.005 };
    kit.box('painted', w - 0.1, h - 0.16, d - 0.14, [0, 0.12, 0], { tint: dim, edge: 0 });
    for (const s of [-1, 1]) { for (let i = 0, n = 20; i < n; i++) kit.box('painted', 0.17, h - 0.36, 0.035, [(i - (n - 1) / 2) * 0.285, 0.2, s * (d / 2 - 0.06)], { tint: shade(rnd, tint, 0.05), edge: 0.012 }); for (const y of [0, h - 0.13]) kit.box('painted', w, 0.13, 0.1, [0, y, s * (d / 2 - 0.05)], o); }
    for (const a of [-1, 1]) for (const b of [-1, 1]) { kit.box('painted', 0.14, h, 0.14, [a * (w / 2 - 0.07), 0, b * (d / 2 - 0.07)], o); for (const y of [0, h - 0.14]) kit.box('iron', 0.18, 0.14, 0.18, [a * (w / 2 - 0.085), y + 0.001, b * (d / 2 - 0.085)], { tint: '#5a5f61', edge: 0.01 }); }
    for (const y of [0, h - 0.13]) for (const s of [-1, 1]) kit.box('painted', 0.1, 0.13, d, [s * (w / 2 - 0.05), y, 0], o);
    for (let i = 0; i < 18; i++) kit.box('painted', 0.12, 0.02, d - 0.24, [(i - 8.5) * 0.32, h - 0.03, 0], { tint: dim, edge: 0 });
    for (const s of [-1, 1]) { kit.box('painted', 0.04, h - 0.34, d / 2 - 0.12, [w / 2 - 0.045, 0.17, s * (d / 4 - 0.03)], { tint: shade(rnd, tint), edge: 0.01 }); for (const u of [0.28, 0.78]) { cyl(kit, 'iron', 0.018, h - 0.3, [w / 2 - 0.012, h / 2, s * u], { seg: 8, tint: '#9aa0a2' }); kit.box('iron', 0.03, 0.04, 0.3, [w / 2 - 0.006, 1.05, s * u - 0.12], { tint: '#9aa0a2', edge: 0.004 }); } }
    for (let i = 0; i < 4; i++) kit.box('rust', rnd.of(0.2, 0.8), 0.05, 0.004, [rnd.of(-2.4, 2.4), rnd.of(0.13, 0.18), rnd.pick([-1, 1]) * (d / 2 + 0.0005)], { edge: 0 });
    kit.put('boards', board(0.62, 0.62, rnd.pick(['crew', 'luxury', 'days', 'hats'])), [rnd.of(-1.6, 1.6), 1.5, d / 2 - 0.035], { uv: 'own' });
  },
  crates(kit, rnd) {
    const [[w, h, d]] = PIECES.crates, t = '#a88a5c', b = 0.1;
    kit.box('ply', w - 0.06, h - 0.04, d - 0.06, [0, 0.02, 0], { tint: '#6f5a3c', edge: 0, uv: 'grain' });
    for (const [turn, long] of [[0, w], [PI / 2, d], [PI, w], [-PI / 2, d]]) kit.within([0, 0, 0], turn, () => { const z = (turn % PI ? w : d) / 2 - 0.02; for (let i = 0; i < 7; i++) kit.box('ply', long, 0.155, 0.02, [0, 0.02 + i * 0.168, z - 0.012], { tint: shade(rnd, t), edge: 0.003, uv: 'grain' }); for (const s of [-1, 1]) kit.box('ply', b, h, 0.025, [s * (long / 2 - b / 2), 0, z + 0.008], { tint: shade(rnd, '#97794e'), edge: 0.004, uv: 'grain' }); kit.put('ply', new THREE.BoxGeometry(long * 1.28, b, 0.018), [0, h / 2, z + 0.006], { turn: [0, 0, 0.69], tint: shade(rnd, '#97794e'), uv: 'grain' }); });
    for (let i = 0; i < 8; i++) kit.box('ply', w, 0.02, 0.165, [0, h - 0.02, (i - 3.5) * 0.175], { tint: shade(rnd, t), edge: 0.003, uv: 'grain' });
  },
  bricks: (kit, rnd) => courses(kit, rnd, PIECES.bricks[0]), brick: (kit, rnd) => courses(kit, rnd, PIECES.brick[0]),
  // Cement in bags on a pallet, the ones on top are torn
  bags(kit, rnd) {
    const [[w, h, d]] = PIECES.bags;
    pallet(kit, rnd, w, d);
    for (let j = 0; j < 7; j++) for (let i = 0; i < 4; i++) { const across = j % 2, u = (i % 2 - 0.5) * (across ? 0.62 : 0.66), v = (floor(i / 2) - 0.5) * 0.51; kit.box('card', 0.62, 0.135, 0.49, [u + rnd.of(-0.02, 0.02), 0.13 + j * 0.13, v + rnd.of(-0.02, 0.02)], { tint: shade(rnd, j % 3 ? '#a89f8c' : '#b8b2a2', 0.07), edge: 0.045 }); }
    kit.put('concrete', new THREE.CircleGeometry(0.7, 16).rotateX(-PI / 2), [0.2, 0.006, d / 2], { tint: '#8d8b84' });
  },
  sheets(kit, rnd) {
    const [[w, h, d]] = PIECES.sheets;
    for (const x of [-0.95, 0, 0.95]) kit.box('ply', 0.1, 0.1, d, [x, 0, 0], { tint: '#8a7350', edge: 0.004, uv: 'grain' });
    for (let i = 0, n = 20; i < n; i++) kit.box('ply', w - 0.04, 0.036, d - 0.04, [rnd.of(-0.02, 0.02), 0.1 + i * 0.04, rnd.of(-0.02, 0.02)], { tint: shade(rnd, i % 6 === 5 ? '#6d4a30' : '#c4a572', 0.09), edge: 0, uv: 'grain' });
    kit.put('ply', new THREE.BoxGeometry(w - 0.04, 0.018, d - 0.04), [0.1, h - 0.004, 0.04], { turn: 0.05, tint: '#caa974', uv: 'grain' });
  },
  rebar(kit, rnd) {
    const [[w, h, d]] = PIECES.rebar;
    for (const x of [-1.9, 0, 1.9]) { kit.box('ply', 0.12, 0.12, d, [x, 0, 0], { tint: '#8a7350', edge: 0.004, uv: 'grain' }); for (const s of [-1, 1]) kit.box('rust', 0.06, h - 0.05, 0.05, [x, 0, s * (d / 2 - 0.03)], { edge: 0 }); }
    for (let j = 0; j < 7; j++) for (let i = 0; i < 8; i++) cyl(kit, 'rust', 0.036, w - rnd.of(0, 0.35), [rnd.of(-0.08, 0.08), 0.16 + j * 0.078, (i - 3.5) * 0.086 + (j % 2) * 0.02], { lie: 'x', seg: 6, tint: shade(rnd, '#d8b8a4') });
  },
  // Tubes on trestles, one slides under them
  pipes(kit, rnd) {
    const [[w, , d]] = PIECES.pipes, r = 0.145, tint = rnd.pick(['#9aa0a0', '#a2683a', '#6a8290']);
    for (const x of [-1.75, 1.75]) { kit.box('painted', 0.12, 0.08, d, [x, 1.12, 0], { tint: '#c9a227', edge: 0.005 }); for (const s of [-1, 1]) { kit.box('painted', 0.08, 1.14, 0.08, [x, 0, s * (d / 2 - 0.06)], { tint: '#c9a227', edge: 0.005 }); kit.box('painted', 0.08, 0.6, 0.05, [x, 1.2, s * (d / 2 - 0.02)], { tint: '#c9a227', edge: 0.005 }); } bar(kit, 'painted', [x, 0.12, -d / 2 + 0.08], [x, 1, d / 2 - 0.08], 0.02, { tint: '#c9a227' }); }
    for (const [j, n] of [3, 2].entries()) for (let i = 0; i < n; i++) { const y = 1.2 + r + j * 0.255, z = (i - (n - 1) / 2) * 0.295, long = w - rnd.of(0, 0.2); cyl(kit, 'iron', r, long, [0, y, z], { lie: 'x', seg: 20, tint: shade(rnd, tint, 0.08) }); for (const s of [-1, 1]) { cyl(kit, 'dark', r - 0.02, 0.006, [s * long / 2, y, z], { lie: 'x', seg: 20 }); cyl(kit, 'iron', r + 0.008, 0.05, [s * (long / 2 - 0.05), y, z], { lie: 'x', seg: 20, tint: '#c9ced0' }); } }
    for (const x of [-0.9, 0.9]) kit.box('stripes', 0.05, 0.012, 0.62, [x, 1.75, 0], { edge: 0 });
    kit.put('boards', board(0.3, 0.3, 'hats'), [0.4, 1.36, d / 2 + 0.01], { uv: 'own' });
  },
  scaffold(kit, rnd) {
    const [[w, , d, , y]] = PIECES.scaffold, tint = { tint: '#a9b0b2' };
    for (const x of [-w / 2 + 0.05, 0, w / 2 - 0.05]) for (const z of [-d / 2 + 0.05, d / 2 - 0.05]) { cyl(kit, 'iron', 0.03, y, [x, y / 2, z], { ...tint, seg: 10 }); kit.box('iron', 0.16, 0.012, 0.16, [x, 0, z], { ...tint, edge: 0 }); }
    for (const v of [0.35, y - 0.05]) { for (const z of [-d / 2 + 0.05, d / 2 - 0.05]) if (v > 1) cyl(kit, 'iron', 0.026, w, [0, v, z], { ...tint, lie: 'x', seg: 8 }); for (const x of [-w / 2 + 0.05, 0, w / 2 - 0.05]) if (v > 1) cyl(kit, 'iron', 0.026, d, [x, v, 0], { ...tint, lie: 'z', seg: 8 }); }
    for (const x of [-w / 2 + 0.05, w / 2 - 0.05]) { bar(kit, 'iron', [x, 0.1, -d / 2 + 0.05], [x, y - 0.1, d / 2 - 0.05], 0.02, { tint: '#c9a227' }); }
    for (let i = 0; i < 5; i++) kit.box('ply', w, 0.05, 0.275, [0, y + 0.05, (i - 2) * 0.295], { tint: shade(rnd, '#b39a6c'), edge: 0.004, uv: 'grain' });
  },
  rail(kit) {
    const [[w, h]] = PIECES.rail;
    for (const s of [-1, 0, 1]) { kit.box('painted', 0.06, h, 0.06, [s * (w / 2 - 0.05), 0, 0], { tint: '#c9a227', edge: 0.005 }); kit.box('painted', 0.1, 0.04, 0.6, [s * (w / 2 - 0.05), 0, 0], { tint: '#4c5356', edge: 0.005 }); }
    for (const y of [0.42, 0.82]) kit.box('stripes', w, 0.15, 0.03, [0, y, 0.03], { edge: 0.003 });
    kit.put('boards', board(0.42, 0.42, 'gap'), [0, 0.7, 0.052], { uv: 'own' });
  },
  long: (kit, rnd, how) => partition(kit, rnd, PIECES.long[0], how), short: (kit, rnd, how) => partition(kit, rnd, PIECES.short[0], how),
  toilet(kit) {
    const [[w, h, d]] = PIECES.toilet, blue = { tint: '#2a5f86', edge: 0.02 };
    kit.box('plastic', w, 0.12, d, [0, 0, 0], { tint: '#23282a', edge: 0.02 }); kit.box('plastic', w - 0.06, h - 0.3, d - 0.08, [0, 0.12, 0], blue); kit.box('plastic', w, 0.18, d, [0, h - 0.18, 0], { tint: '#c9d0d0', edge: 0.05 });
    kit.box('plastic', 0.72, 1.85, 0.03, [0, 0.16, d / 2 - 0.03], { tint: '#346f9a', edge: 0.012 }); kit.box('dark', 0.4, 0.05, 0.005, [0, 1.8, d / 2 - 0.013], { edge: 0 }); kit.box('iron', 0.06, 0.1, 0.03, [0.28, 1.05, d / 2 - 0.01], { tint: '#c9ced0', edge: 0.005 });
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) kit.box('dark', 0.004, 0.012, 0.5, [s * (w / 2 - 0.028), 1.75 + i * 0.03, 0], { edge: 0 });
    cyl(kit, 'plastic', 0.05, 0.3, [w / 2 - 0.15, h - 0.05, -d / 2 + 0.15], { tint: '#23282a' });
  },
  spool(kit, rnd) {
    const [[w, h, d]] = PIECES.spool, r = h / 2;
    for (const s of [-1, 1]) { cyl(kit, 'ply', r, 0.06, [0, r, s * (d / 2 - 0.03)], { lie: 'z', seg: 30, tint: '#a08659', hit: 'wood' }); for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; cyl(kit, 'iron', 0.014, 0.02, [cos(a) * r * 0.3, r + sin(a) * r * 0.3, s * (d / 2 + 0.005)], { lie: 'z', seg: 6, tint: '#8d9598' }); } }
    for (let i = 0; i < 10; i++) kit.put('rubber', new THREE.TorusGeometry(r * 0.72, 0.034, 8, 30), [0, r, (i - 4.5) * 0.066], { tint: '#1a1b1c' });
    cyl(kit, 'rubber', r * 0.7, d - 0.14, [0, r, 0], { lie: 'z', seg: 24, tint: '#1f2021' });
    for (const s of [-1, 1]) kit.box('ply', 0.16, 0.12, d, [s * 0.36, 0, 0], { tint: shade(rnd, '#8a7350'), edge: 0.01, uv: 'grain' });
  },
  mixer(kit) {
    const o = { tint: '#c7641e', edge: 0.006 };
    for (const s of [-1, 1]) { bar(kit, 'painted', [-0.42, 0, s * 0.32], [0, 0.72, s * 0.32], 0.025, { tint: '#2a2e30' }); bar(kit, 'painted', [0.42, 0, s * 0.32], [0, 0.72, s * 0.32], 0.025, { tint: '#2a2e30' }); }
    for (const x of [-0.42, 0.42]) cyl(kit, 'painted', 0.022, 0.7, [x, 0.03, 0], { lie: 'z', seg: 8, tint: '#2a2e30' });
    const g = new THREE.LatheGeometry([[0, -0.36], [0.24, -0.34], [0.37, -0.1], [0.37, 0.1], [0.22, 0.42], [0.2, 0.42], [0.34, 0.1], [0.3, 0]].map(p => new THREE.Vector2(...p)), 24);
    kit.put('painted', g, [0, 0.82, 0], { turn: [0, 0, -0.75], ...o }); kit.put('concrete', new THREE.CircleGeometry(0.31, 20).rotateX(-PI / 2), [0.03, 0.85, 0], { turn: [0, 0, -0.75], tint: '#8d8b84' });
    kit.box('painted', 0.3, 0.3, 0.26, [-0.42, 0.55, 0], { tint: '#2a2e30', edge: 0.02 }); cyl(kit, 'iron', 0.2, 0.03, [0.1, 0.8, 0.38], { lie: 'z', seg: 20, tint: '#8d9598' });
    kit.put('concrete', new THREE.CircleGeometry(0.55, 16).rotateX(-PI / 2), [0.4, 0.006, 0.1], { tint: '#8d8b84' });
  },
  generator(kit) {
    const [[w, h, d]] = PIECES.generator;
    kit.box('painted', w, 0.14, d, [0, 0, 0], { tint: '#23272a' }); kit.box('painted', w - 0.1, h - 0.2, d - 0.1, [0, 0.14, 0], { tint: '#b98a1e', edge: 0.04 }); kit.box('painted', w - 0.06, 0.06, d - 0.06, [0, h - 0.06, 0], { tint: '#23272a', edge: 0.02 });
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) kit.box('dark', 0.7, 0.022, 0.006, [-0.55, 0.28 + i * 0.055, s * (d / 2 - 0.049)], { edge: 0 });
    kit.box('dark', 0.5, 0.36, 0.01, [0.6, 0.4, d / 2 - 0.047], { edge: 0 }); for (const [i, c] of ['#2c8a3f', '#a32618', '#c9ced0'].entries()) cyl(kit, 'painted', 0.02, 0.02, [0.46 + i * 0.1, 0.5, d / 2 - 0.035], { lie: 'z', tint: c });
    cyl(kit, 'rust', 0.05, 0.4, [-0.85, h + 0.12, -0.2], {}); kit.put('rubber', pipe([[0.7, 0.35, d / 2 - 0.05], [0.9, 0.1, d / 2 + 0.1], [1.3, 0.02, d / 2 + 0.3], [1.9, 0.02, d / 2 + 0.2]], 0.018, 6, 16), [0, 0, 0], { tint: '#c0561b' });
  }
};
function pallet(kit, rnd, w, d) { for (const z of [-d / 2 + 0.07, 0, d / 2 - 0.07]) kit.box('ply', w, 0.09, 0.09, [0, 0, z], { tint: '#8f7a5a', edge: 0.004, uv: 'grain' }); for (let i = 0; i < 7; i++) kit.box('ply', 0.13, 0.022, d, [(i - 3) * (w - 0.13) / 6, 0.09, 0], { tint: shade(rnd, '#a18a66'), edge: 0, uv: 'grain' }); }
// A wall of blocks that somebody has begun
function courses(kit, rnd, [w, h, d]) {
  const n = 5, high = h / n, long = 0.5;
  kit.box('concrete', w - 0.02, h - 0.02, d - 0.04, [0, 0, 0], { tint: '#77746c', edge: 0 });
  for (let j = 0; j < n; j++) for (let u = -w / 2 - (j % 2) * long / 2; u < w / 2 - 0.02; u += long) { const a = Math.max(u, -w / 2), b = Math.min(u + long, w / 2); if (b - a > 0.06) kit.box('concrete', b - a - 0.012, high - 0.012, d, [(a + b) / 2, j * high, 0], { tint: shade(rnd, '#b3afa4', 0.1), edge: 0.006 }); }
}
// What one runs along: a dry wall whose last sheet is missing, or a wall of concrete with marks of its formwork
function partition(kit, rnd, [w, , d], { high, walls }) {
  if (walls === 'board') {
    const n = floor(w / 0.6), bare = rnd.pick([0, n - 1]), top = high;
    for (let i = 0; i <= n; i++) kit.box('iron', 0.05, top, 0.09, [-w / 2 + 0.025 + (w - 0.05) * i / n, 0, 0], { tint: '#b4babc', edge: 0 });
    for (const y of [0, top - 0.04]) kit.box('iron', w, 0.04, 0.1, [0, y, 0], { tint: '#b4babc', edge: 0 });
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) for (const [y0, y1] of [[0.02, 2.6], [2.6, top]]) { if (i === bare && s > 0 && y0 < 1) continue; const u = -w / 2 + (i + 0.5) * w / n; kit.box('plaster', w / n - 0.004, y1 - y0 - 0.004, 0.03, [u, y0, s * (d / 2 - 0.016)], { tint: shade(rnd, y0 > 1 ? '#93a596' : '#c9cabd', 0.03), edge: 0 }); }
    for (const s of [-1, 1]) for (let i = 1; i < n; i++) kit.box('trim', 0.05, top, 0.002, [-w / 2 + i * w / n, 0, s * (d / 2 - 0.0005)], { tint: '#dcdacb', edge: 0 });
    return;
  }
  const tall = high > 6 ? 5.2 : high;
  kit.box('concrete', w, tall, d, [0, 0, 0], { tint: '#a5a299', edge: 0.012 });
  for (const s of [-1, 1]) { for (let x = -w / 2 + 0.6; x < w / 2; x += 1.2) kit.box('dark', 0.008, tall, 0.004, [x, 0, s * d / 2], { edge: 0 }); for (let y = 1.25; y < tall; y += 1.25) kit.box('dark', w, 0.008, 0.004, [0, y, s * d / 2], { edge: 0 }); for (let x = -w / 2 + 0.3; x < w / 2; x += 0.6) for (const y of [0.45, 1.7, 2.95]) cyl(kit, 'dark', 0.018, 0.005, [x, y, s * d / 2], { lie: 'z', seg: 10 }); }
  if (high > 6) for (let x = -w / 2 + 0.15; x < w / 2; x += 0.3) for (const s of [-1, 1]) cyl(kit, 'rust', 0.01, rnd.of(0.5, 0.9), [x, tall + 0.3, s * 0.05], { seg: 5 });
}
// What stops people and bullets of a thing
export function stop(kit, id, { high, walls }) { for (const [w, h, d, x, y, z] of PIECES[id]) kit.solid(w, h || (high > 6 ? high : high + 0.05), d, [x, y, z], SURFACE[id] ?? (walls === 'board' ? 'cardboard' : 'concrete'), !SURFACE[id] && walls === 'board' ? { hollow: 0.015 } : id === 'container' ? { hollow: 0.004 } : id === 'pipes' && y ? { hollow: 0.01 } : {}); }
export { cyl, shade };
