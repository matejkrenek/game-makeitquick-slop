// More of what stands on a building site: machines, stacks and boxes on wheels, DRAWN[id](kit, rnd, { theme }) as DRAW in things.js, sizes are in PIECES of plan.js. And small things that nobody bumps into: LITTER[id](kit, rnd)
import * as THREE from 'three';
import { bar, pipe } from '../things.js';
import { board } from './signs.js';
import { PIECES } from './plan.js';

const { PI, sin, cos } = Math, YELLOW = '#d39a16', ORANGE = '#c4581a', BLACK = '#1d2022', GREY = '#7f878a', PALE = '#c4c8c5';
export const PAINT = [['#8f3b26', '#2e5a78', '#5d6a3c'], ['#a8842c', '#37505c', '#7a2f2a'], ['#3f6b5a', '#8a8f92', '#99501f']];
export const cyl = (kit, name, r, long, at, { lie = '', seg = 14, r2 = r, ...o } = {}) => { const g = new THREE.CylinderGeometry(r2, r, long, seg); if (lie === 'x') g.rotateZ(PI / 2); if (lie === 'z') g.rotateX(PI / 2); kit.put(name, g, at, o); };
export const shade = (rnd, c, much = 0.12) => '#' + new THREE.Color(c).multiplyScalar(1 + rnd.of(-much, much)).getHexString();
// A wheel that stands across z: tyre with a profile, rim, bolts
function wheel(kit, r, wide, [x, y, z], rim = PALE) {
  const e = wide * 0.28, side = [[r * 0.55, -wide / 2], [r - e, -wide / 2], [r, -wide / 2 + e], [r, wide / 2 - e], [r - e, wide / 2], [r * 0.55, wide / 2]].map(p => new THREE.Vector2(...p));
  kit.put('rubber', new THREE.LatheGeometry(side, 22).rotateX(PI / 2), [x, y, z], { tint: '#1a1b1c' });
  cyl(kit, 'iron', r * 0.58, wide * 0.7, [x, y, z], { lie: 'z', seg: 18, tint: rim }); cyl(kit, 'iron', r * 0.2, wide * 0.92, [x, y, z], { lie: 'z', seg: 10, tint: GREY });
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) cyl(kit, 'iron', r * 0.05, 0.012, [x + cos(i * 1.2566) * r * 0.38, y + sin(i * 1.2566) * r * 0.38, z + s * wide * 0.36], { lie: 'z', seg: 6, tint: BLACK });
}
// Steps of a rail or a frame out of tubes: list of [from, to]
const tubes = (kit, name, r, list, o) => { for (const [a, b] of list) bar(kit, name, a, b, r, o); };
const pallet = (kit, rnd, w, d) => { for (const z of [-d / 2 + 0.06, 0, d / 2 - 0.06]) for (const x of [-w / 2 + 0.08, 0, w / 2 - 0.08]) kit.box('ply', 0.14, 0.09, 0.1, [x, 0.02, z], { tint: '#8f7a5a', edge: 0.004, uv: 'grain' }); for (const z of [-d / 2 + 0.06, 0, d / 2 - 0.06]) kit.box('ply', w, 0.02, 0.1, [0, 0, z], { tint: '#8f7a5a', edge: 0, uv: 'grain' }); for (let i = 0; i < 8; i++) kit.box('ply', 0.11, 0.022, d, [(i - 3.5) * (w - 0.11) / 7, 0.11, 0], { tint: shade(rnd, '#a18a66'), edge: 0.003, uv: 'grain' }); };

export const DRAWN = {
  // One walks through it: both ends are open, the doors folded back along its sides
  open(kit, rnd, { theme }) {
    const [w, h, d] = [6.06, 2.5, 2.44], tint = rnd.pick(PAINT[theme]), dim = shade(rnd, tint, 0.05), o = { tint, edge: 0.005 };
    for (const s of [-1, 1]) {
      kit.box('painted', w - 0.1, h - 0.2, 0.03, [0, 0.12, s * (d / 2 - 0.075)], { tint: dim, edge: 0 });
      for (let i = 0; i < 20; i++) for (const q of [-1, 1]) kit.box('painted', q > 0 ? 0.17 : 0.13, h - 0.36, 0.03, [(i - 9.5) * 0.285 + (q > 0 ? 0 : 0.14), 0.2, s * (d / 2 - 0.066 + q * 0.024)], { tint: shade(rnd, q > 0 ? tint : '#6d706c', 0.05), edge: 0.01 });
      for (const y of [0, h - 0.13]) kit.box('painted', w, 0.13, 0.1, [0, y, s * (d / 2 - 0.05)], o);
      for (const a of [-1, 1]) { kit.box('painted', 0.14, h, 0.14, [a * (w / 2 - 0.07), 0, s * (d / 2 - 0.07)], o); for (const y of [0, h - 0.14]) kit.box('iron', 0.18, 0.14, 0.18, [a * (w / 2 - 0.085), y + 0.001, s * (d / 2 - 0.085)], { tint: '#5a5f61', edge: 0.01 }); }
      // The doors
      kit.box('painted', d / 2 - 0.1, h - 0.34, 0.045, [w / 2 - 0.62, 0.17, s * (d / 2 + 0.05)], { tint: shade(rnd, tint), edge: 0.01 }); for (const u of [0.3, 0.8]) { cyl(kit, 'iron', 0.017, h - 0.3, [w / 2 - 0.12 - u, h / 2, s * (d / 2 + 0.09)], { seg: 8, tint: '#9aa0a2' }); kit.box('iron', 0.26, 0.035, 0.03, [w / 2 - 0.1 - u, 1.05, s * (d / 2 + 0.1)], { tint: '#9aa0a2', edge: 0.004 }); }
    }
    for (const a of [-1, 1]) for (const y of [0, h - 0.13]) kit.box('painted', 0.1, y ? 0.13 : 0.03, d - 0.2, [a * (w / 2 - 0.05), y, 0], o);
    for (let i = 0; i < 18; i++) kit.box('painted', 0.16, 0.025, d - 0.2, [(i - 8.5) * 0.32, h - 0.03, 0], { tint: dim, edge: 0.004 });
    kit.box('painted', w - 0.1, 0.03, d - 0.16, [0, h - 0.08, 0], { tint: '#6d706c', edge: 0 });
    for (let i = 0; i < 7; i++) kit.box('ply', w - 0.2, 0.018, 0.31, [0, 0.002, (i - 3) * 0.322], { tint: shade(rnd, '#8c734d'), edge: 0, uv: 'grain' });
    kit.box('iron', 0.7, 0.04, 0.09, [-0.6, h - 0.13, 0], { tint: BLACK, edge: 0 }); kit.box('lit', 0.62, 0.012, 0.05, [-0.6, h - 0.142, 0], { edge: 0 });
    for (let i = 0; i < 5; i++) kit.box('rust', rnd.of(0.2, 0.7), 0.05, 0.004, [rnd.of(-2.4, 2.4), rnd.of(0.13, 0.18), rnd.pick([-1, 1]) * (d / 2 + 0.0005)], { edge: 0 });
  },
  // The office of the site: a box with windows, somebody has left the light on
  cabin(kit, rnd) {
    const [[w, h, d]] = PIECES.cabin, white = { tint: '#cfd2cc', edge: 0.004 }, frame = { tint: rnd.pick(['#2f6a86', '#a7492a', '#5b6a48']), edge: 0.01 };
    kit.box('painted', w - 0.08, h - 0.28, d - 0.08, [0, 0.16, 0], white);
    for (const y of [0, h - 0.14]) { for (const s of [-1, 1]) kit.box('painted', w, y ? 0.14 : 0.18, 0.1, [0, y, s * (d / 2 - 0.05)], frame); for (const s of [-1, 1]) kit.box('painted', 0.1, y ? 0.14 : 0.18, d - 0.2, [s * (w / 2 - 0.05), y, 0], frame); }
    for (const a of [-1, 1]) for (const b of [-1, 1]) kit.box('painted', 0.12, h, 0.12, [a * (w / 2 - 0.06), 0, b * (d / 2 - 0.06)], frame);
    for (const s of [-1, 1]) for (let i = 0; i < 15; i++) kit.box('painted', 0.012, h - 0.4, 0.006, [(i - 7) * 0.3, 0.2, s * (d / 2 - 0.038)], { tint: '#a5a8a3', edge: 0 });
    // Windows with blinds, a door with steps, an air conditioner
    const window = (x, z, turn, lit) => kit.within([x, 1.02, z], turn, () => { kit.box('trim', 1.24, 1, 0.04, [0, 0, 0], { tint: '#e2e4df', edge: 0.008 }); kit.box(lit ? 'lit' : 'dark', 1.1, 0.86, 0.006, [0, 0.07, 0.021], { edge: 0, tint: lit ? '#ffd79a' : '#fff' }); for (let i = 0; i < (lit ? 9 : 15); i++) kit.box('trim', 1.08, 0.022, 0.012, [0, 0.9 - i * 0.055, 0.03], { tint: '#b9bbb2', edge: 0 }); kit.box('trim', 0.035, 0.88, 0.02, [0, 0.06, 0.036], { tint: '#e2e4df', edge: 0 }); });
    window(-1.35, d / 2 - 0.035, 0, true); window(1.5, d / 2 - 0.035, 0, rnd() < 0.5); window(0.9, -d / 2 + 0.035, PI, true); window(-1.2, -d / 2 + 0.035, PI, false);
    kit.box('painted', 0.86, 1.98, 0.05, [0.12, 0.18, d / 2 - 0.03], { ...frame, edge: 0.012 }); kit.box('dark', 0.36, 0.5, 0.006, [0.12, 1.4, d / 2 - 0.002], { edge: 0 }); kit.box('iron', 0.12, 0.03, 0.04, [0.42, 1.1, d / 2 + 0.01], { tint: PALE, edge: 0.005 });
    kit.box('iron', 0.86, 0.1, 0.24, [0.12, 0, d / 2 + 0.12], { tint: '#6d7578' });
    kit.box('trim', 0.72, 0.5, 0.26, [w / 2 + 0.1, 1.62, 0.3], { tint: '#d9dbd6', edge: 0.02, turn: PI / 2 }); for (let i = 0; i < 7; i++) kit.box('dark', 0.004, 0.014, 0.56, [w / 2 + 0.232, 1.7 + i * 0.05, 0.3], { edge: 0 });
    for (const s of [-1, 1]) for (const x of [-1.5, 1.5]) kit.box('iron', 0.1, 0.06, 0.12, [x, h - 0.03, s * (d / 2 - 0.2)], { tint: GREY });
    kit.put('boards', board(0.5, 0.5, 'crew'), [-0.55, 1.55, d / 2 - 0.028], { uv: 'own' }); kit.put('boards', board(0.5, 0.5, 'days'), [w / 2 - 0.028, 1.5, -0.65], { uv: 'own', turn: PI / 2 });
    kit.put('rubber', pipe([[-w / 2 + 0.2, 0.5, d / 2 - 0.03], [-w / 2 + 0.1, 0.1, d / 2 + 0.05], [-w / 2 - 0.3, 0.02, d / 2 + 0.2], [-w / 2 - 0.9, 0.02, d / 2 + 0.05]], 0.016, 6, 16), [0, 0, 0], { tint: '#c0561b' });
  },
  // An open box of steel full of rubble
  skip(kit, rnd) {
    const [[w, h, d]] = PIECES.skip, o = { tint: rnd.pick(['#a68a22', '#3e6a4c', '#7d3a26']), edge: 0.01 }, wall = (turn, z, long) => kit.within([0, 0, 0], turn, () => { kit.box('painted', long, h - 0.12, 0.05, [0, 0.08, z - 0.05], o); kit.box('painted', long, 0.1, 0.12, [0, h - 0.1, z - 0.06], o); for (let i = 0, n = Math.round(long / 0.55); i <= n; i++) kit.box('painted', 0.08, h - 0.16, 0.06, [-long / 2 + 0.05 + (long - 0.1) * i / n, 0.08, z - 0.03], o); });
    for (const t of [0, PI]) { wall(t, d / 2, w); wall(t + PI / 2, w / 2, d); }
    kit.box('painted', w - 0.1, 0.08, d - 0.1, [0, 0, 0], { tint: BLACK, edge: 0 }); kit.box('concrete', w - 0.12, h - 0.42, d - 0.12, [0, 0.08, 0], { tint: '#6d6a63', edge: 0 });
    for (const a of [-1, 1]) for (const b of [-1, 1]) cyl(kit, 'iron', 0.04, 0.12, [a * w * 0.32, 0.75, b * (d / 2 + 0.03)], { lie: 'z', seg: 10, tint: GREY });
    for (let i = 0; i < 46; i++) { const x = rnd.of(-w / 2 + 0.25, w / 2 - 0.25), z = rnd.of(-d / 2 + 0.22, d / 2 - 0.22), r = rnd.of(0.06, 0.2), y = h - 0.3 + 0.16 * (1 - (x / w * 2) ** 2) * rnd(); kit.put(rnd() < 0.8 ? 'concrete' : 'plaster', new THREE.DodecahedronGeometry(r, 0).scale(1, rnd.of(0.5, 0.9), 1.2), [x, y, z], { tint: shade(rnd, '#a19d92', 0.2), turn: [rnd() * 3, rnd() * 6, 0] }); }
    for (let i = 0; i < 6; i++) kit.box('ply', rnd.of(0.8, 1.5), 0.03, 0.12, [rnd.of(-0.9, 0.9), h - 0.18 + rnd() * 0.1, rnd.of(-0.4, 0.4)], { turn: [0, rnd() * 6, rnd.of(-0.2, 0.2)], tint: shade(rnd, '#a58c62'), uv: 'grain', edge: 0 });
    for (let i = 0; i < 4; i++) kit.put('rust', pipe([[0, 0, 0], [0.2, 0.18, 0.1], [0.5, 0.16, 0]], 0.01, 5), [rnd.of(-1.2, 0.8), h - 0.2, rnd.of(-0.4, 0.4)], { turn: rnd() * 6 });
    for (const s of [-1, 1]) kit.box('stripes', w * 0.34, 0.12, 0.006, [s * w * 0.27, h - 0.11, d / 2 + 0.002], { edge: 0 });
  },
  // Barriers of plastic in red and white, filled with water
  barrier(kit, rnd) {
    const [[w, h, d]] = PIECES.barrier, n = 2, long = w / n, form = new THREE.Shape([[-d / 2, 0], [d / 2, 0], [d / 2, 0.16], [0.13, 0.36], [0.09, h - 0.03], [0.06, h], [-0.06, h], [-0.09, h - 0.03], [-0.13, 0.36], [-d / 2, 0.16]].map(p => new THREE.Vector2(...p)));
    for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * long, tint = shade(rnd, i % 2 ? '#c9cac4' : '#b23a22', 0.05); kit.put('plastic', new THREE.ExtrudeGeometry(form, { depth: long - 0.09, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.02, bevelSegments: 2 }).translate(0, 0, -(long - 0.09) / 2).rotateY(PI / 2), [x, 0, 0], { tint }); for (const u of [-0.35, 0.35]) for (const s of [-1, 1]) kit.box('dark', 0.2, 0.06, 0.005, [x + u, 0.02, s * (d / 2 + 0.014)], { edge: 0 }); cyl(kit, 'plastic', 0.035, 0.03, [x + 0.4, h + 0.02, 0], { seg: 10, tint: BLACK }); }
    cyl(kit, 'iron', 0.02, h * 0.8, [0, h * 0.5, 0], { seg: 8, tint: GREY });
  },
  // Ducts for the air, one on the other, with flanges and foil
  ducts(kit, rnd) {
    const [[w, h, d]] = PIECES.ducts, one = (x, y, z, long, a, b, turn = 0) => kit.within([x, y, z], turn, () => {
      kit.box('iron', long, b, a, [0, 0, 0], { tint: shade(rnd, '#a9b1b4', 0.05), edge: 0.006 }); for (const s of [-1, 1]) { kit.box('iron', 0.035, b + 0.05, a + 0.05, [s * (long / 2 - 0.018), -0.025, 0], { tint: '#7e868a', edge: 0.004 }); kit.box('dark', 0.004, b - 0.05, a - 0.05, [s * (long / 2 + 0.001), 0.025, 0], { edge: 0 }); }
      for (let i = 1; i < 3; i++) for (const s of [-1, 1]) bar(kit, 'iron', [-long / 2 + (i - 1) * long / 2 + 0.05, 0.04, s * (a / 2 + 0.001)], [-long / 2 + i * long / 2 - 0.05, b - 0.04, s * (a / 2 + 0.001)], 0.006, { tint: '#8d9598' });
    });
    for (const x of [-0.8, 0.8]) kit.box('ply', 0.1, 0.1, d, [x, 0, 0], { tint: '#8a7350', edge: 0.004, uv: 'grain' });
    one(0, 0.12, -0.3, w, 0.54, 0.5); one(0.1, 0.12, 0.3, w - 0.3, 0.54, 0.5); one(-0.35, 0.66, -0.12, 1.7, 0.7, 0.42); one(0.9, 0.66, 0, 0.62, 0.62, 0.36, 0.3);
    cyl(kit, 'iron', 0.2, 0.9, [0.95, h - 0.04, 0], { lie: 'z', seg: 18, tint: '#b7bdbf' });
  },
  // What cools the house: grilles all around, two fans on top
  chiller(kit, rnd) {
    const [[w, h, d]] = PIECES.chiller, o = { tint: '#b9bdb7', edge: 0.012 };
    kit.box('painted', w, 0.16, d, [0, 0, 0], { tint: BLACK }); kit.box('painted', w - 0.06, h - 0.34, d - 0.06, [0, 0.16, 0], { tint: '#8f9490', edge: 0 }); kit.box('painted', w, 0.16, d, [0, h - 0.18, 0], o);
    for (const a of [-1, 1]) for (const b of [-1, 1]) kit.box('painted', 0.12, h - 0.2, 0.12, [a * (w / 2 - 0.06), 0.1, b * (d / 2 - 0.06)], o);
    for (const [turn, long, z] of [[0, w, d / 2], [PI, w, d / 2], [PI / 2, d, w / 2]]) kit.within([0, 0, 0], turn, () => { for (let i = 0; i < 17; i++) kit.box('iron', long - 0.26, 0.022, 0.05, [0, 0.26 + i * 0.072, z - 0.03], { tint: '#7c8386', edge: 0, turn: [0.5, 0, 0] }); });
    kit.box('painted', 0.012, h - 0.5, d - 0.3, [-w / 2 + 0.02, 0.24, 0], o); kit.box('dark', 0.02, 0.3, 0.42, [-w / 2 + 0.012, 1.0, 0], { edge: 0 }); kit.box('lit', 0.022, 0.06, 0.16, [-w / 2 + 0.01, 1.16, 0.02], { edge: 0, tint: '#79ff9a' });
    for (const s of [-1, 1]) { const x = s * w / 4; cyl(kit, 'iron', 0.47, 0.05, [x, h - 0.01, 0], { seg: 28, tint: '#5d6467' }); cyl(kit, 'dark', 0.43, 0.004, [x, h + 0.017, 0], { seg: 28 }); for (let i = 0; i < 5; i++) kit.box('iron', 0.36, 0.008, 0.15, [x + cos(i * 1.2566) * 0.21, h + 0.012, -sin(i * 1.2566) * 0.21], { tint: GREY, edge: 0, turn: [0, i * 1.2566, 0] }); for (const r of [0.14, 0.24, 0.34, 0.44]) kit.put('iron', new THREE.TorusGeometry(r, 0.005, 4, 26).rotateX(PI / 2), [x, h + 0.03, 0], { tint: '#2a2e30' }); }
    for (const z of [-0.3, -0.1]) { kit.put('iron', pipe([[w / 2 - 0.05, 0.4, z], [w / 2 + 0.2, 0.42, z], [w / 2 + 0.24, 0.3, z], [w / 2 + 0.24, 0.02, z]], 0.035, 8, 14), [0, 0, 0], { tint: z < -0.2 ? '#a5603a' : '#23282a' }); }
    kit.put('boards', board(0.36, 0.36, 'luxury'), [0.6, 1.35, d / 2 + 0.006], { uv: 'own' });
  },
  // A forklift, its forks on the ground
  forklift(kit, rnd) {
    const body = { tint: rnd.pick([YELLOW, ORANGE]), edge: 0.03 }, black = { tint: BLACK, edge: 0.012 };
    kit.box('painted', 1.75, 0.42, 1, [-0.3, 0.2, 0], body); kit.box('painted', 0.62, 0.5, 1.04, [-0.92, 0.42, 0], { ...body, edge: 0.09 }); kit.box('painted', 0.85, 0.3, 0.72, [-0.62, 0.62, 0], black); kit.box('painted', 0.5, 0.05, 0.9, [0.28, 0.4, 0], black);
    // Seat, wheel, levers
    kit.box('rubber', 0.46, 0.13, 0.5, [-0.42, 0.92, 0], { tint: '#1b1c1e', edge: 0.04 }); kit.box('rubber', 0.12, 0.42, 0.46, [-0.68, 0.98, 0], { tint: '#1b1c1e', edge: 0.05, turn: [0, 0, 0.12] });
    kit.box('painted', 0.24, 0.5, 0.62, [0.48, 0.44, 0], black); bar(kit, 'iron', [0.44, 0.9, 0], [0.2, 1.14, 0], 0.02, { tint: BLACK }); kit.put('rubber', new THREE.TorusGeometry(0.15, 0.015, 7, 22).rotateX(PI / 2), [0.2, 1.15, 0], { tint: BLACK, turn: [0, 0, -0.75] }); for (const z of [0.18, 0.24]) bar(kit, 'iron', [0.45, 0.92, z], [0.36, 1.14, z], 0.008, { tint: PALE });
    // The roof on four posts, a lamp that would turn
    for (const s of [-1, 1]) { tubes(kit, 'painted', 0.028, [[[0.55, 0.55, s * 0.46], [0.32, 2.04, s * 0.42]], [[-1.08, 0.88, s * 0.46], [-0.78, 2.04, s * 0.42]]], { tint: BLACK }); kit.box('painted', 1.16, 0.05, 0.05, [-0.23, 2.02, s * 0.43], black); }
    for (let i = 0; i < 6; i++) kit.box('painted', 0.04, 0.04, 0.86, [-0.76 + i * 0.212, 2.03, 0], black); cyl(kit, 'plastic', 0.05, 0.09, [-0.7, 2.11, 0.3], { tint: '#d97a12', seg: 12 });
    // The mast, chains, the forks
    for (const s of [-1, 1]) { kit.box('iron', 0.12, 2.1, 0.07, [0.78, 0.08, s * 0.3], { tint: '#383d40', edge: 0.006 }); kit.box('iron', 0.08, 1.9, 0.05, [0.84, 0.1, s * 0.23], { tint: '#565d60', edge: 0.005 }); cyl(kit, 'iron', 0.03, 1.7, [0.76, 1, s * 0.17], { tint: PALE, seg: 10 }); kit.box('iron', 0.012, 1.6, 0.03, [0.82, 0.4, s * 0.1], { tint: '#6b5a3c', edge: 0 }); kit.box('iron', 1, 0.035, 0.12, [1.36, 0.03, s * 0.25], { tint: '#454b4e', edge: 0.008 }); kit.box('iron', 0.05, 0.6, 0.12, [0.89, 0.04, s * 0.25], { tint: '#454b4e', edge: 0.008 }); }
    for (const y of [0.4, 1.1, 2.08]) kit.box('iron', 0.1, 0.09, 0.66, [0.78, y, 0], { tint: '#383d40', edge: 0.006 }); for (const y of [0.2, 0.52]) kit.box('iron', 0.05, 0.08, 0.86, [0.88, y, 0], { tint: '#565d60' });
    for (const s of [-1, 1]) { wheel(kit, 0.3, 0.2, [0.42, 0.3, s * 0.48], body.tint); wheel(kit, 0.23, 0.17, [-0.88, 0.23, s * 0.46], body.tint); kit.box('lit', 0.03, 0.1, 0.14, [0.62, 1.5, s * 0.42], { edge: 0.004, tint: '#8f8a7c' }); }
    kit.box('stripes', 0.006, 0.18, 0.8, [-1.234, 0.62, 0], { edge: 0 });
  },
  // A platform on scissors, folded
  lifter(kit, rnd) {
    const [[w, h, d]] = PIECES.lifter, blue = { tint: rnd.pick(['#2f6a9a', ORANGE, '#3f7a52']), edge: 0.02 };
    kit.box('painted', w - 0.1, 0.34, d - 0.16, [0, 0.14, 0], blue); for (const a of [-1, 1]) for (const b of [-1, 1]) wheel(kit, 0.17, 0.12, [a * (w / 2 - 0.3), 0.17, b * (d / 2 - 0.07)]);
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) for (const k of [-1, 1]) bar(kit, 'iron', [-w / 2 + 0.16, 0.52 + i * 0.1 + (k > 0 ? 0 : 0.09), s * 0.26], [w / 2 - 0.16, 0.52 + i * 0.1 + (k > 0 ? 0.09 : 0), s * 0.26], 0.022, { tint: '#6d7477' });
    kit.box('painted', w, 0.07, d, [0, 0.95, 0], blue); kit.box('iron', w - 0.06, 0.012, d - 0.06, [0, 1.02, 0], { tint: '#6d7477', edge: 0 });
    for (const a of [-1, 1]) for (const b of [-1, 1]) kit.box('painted', 0.04, h - 1.02, 0.04, [a * (w / 2 - 0.02), 1.02, b * (d / 2 - 0.02)], { tint: YELLOW, edge: 0.004 }); for (const b of [-1, 1]) kit.box('painted', w, 0.035, 0.035, [0, h - 0.04, b * (d / 2 - 0.02)], { tint: YELLOW, edge: 0.004 });
    kit.box('painted', 0.12, 0.14, 0.24, [w / 2 - 0.1, h - 0.14, d / 2 - 0.16], { tint: BLACK, edge: 0.015 }); kit.box('stripes', w - 0.2, 0.08, 0.006, [0, 0.955, d / 2 + 0.002], { edge: 0 });
  },
  // Panes of glass that lean on a frame of wood
  glass(kit, rnd) {
    const [[w, h, d]] = PIECES.glass, lean = 0.2;
    pallet(kit, rnd, w, d); for (const x of [-w / 2 + 0.15, 0, w / 2 - 0.15]) { for (const s of [-1, 1]) kit.box('ply', 0.09, h - 0.12, 0.06, [x, 0.13, s * 0.2], { tint: shade(rnd, '#a58c62'), edge: 0.004, uv: 'grain', turn: [-s * lean, 0, 0] }); kit.box('ply', 0.09, 0.06, 0.4, [x, 0.75, 0], { tint: '#97794e', edge: 0, uv: 'grain' }); }
    kit.box('ply', w, 0.07, 0.1, [0, h - 0.07, 0], { tint: '#97794e', edge: 0.004, uv: 'grain' });
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) kit.box('sheen', w - 0.3 - i * 0.12, h - 0.35 - i * 0.05, 0.012, [rnd.of(-0.04, 0.04), 0.135, s * (0.28 + i * 0.03)], { edge: 0, turn: [-s * lean, 0, 0], tint: shade(rnd, '#7fa39c', 0.08) });
    for (const x of [-0.7, 0.7]) for (const s of [-1, 1]) kit.box('rubber', 0.05, h - 0.5, 0.008, [x, 0.3, s * 0.41], { tint: ORANGE, edge: 0, turn: [-s * lean, 0, 0] });
  },
  // Rolls of insulation, two rows
  rolls(kit, rnd) {
    const [[w, h, d]] = PIECES.rolls, r = 0.3, tint = rnd.pick(['#b58f3c', '#a7a08a', '#9c6a5e']); pallet(kit, rnd, w, d);
    const roll = (x, y, z) => { cyl(kit, 'card', r, d - 0.05, [x, y, z], { lie: 'z', seg: 20, tint: shade(rnd, tint, 0.07) }); for (const s of [-1, 1]) for (const q of [0.24, 0.17, 0.1]) kit.put('dark', new THREE.TorusGeometry(q, 0.005, 4, 20), [x, y, z + s * (d / 2 - 0.022)], {}); for (const v of [-0.3, 0.3]) cyl(kit, 'plastic', r + 0.004, 0.12, [x, y, z + v], { lie: 'z', seg: 20, tint: '#c9cbc6' }); };
    for (let i = 0; i < 3; i++) roll((i - 1) * 0.6, 0.14 + r, 0); for (let i = 0; i < 2; i++) roll((i - 0.5) * 0.6, 0.14 + r + 0.5, 0);
  },
  // Boards for dry walls, on a pallet, a few leaning
  drywall(kit, rnd) {
    const [[w, h, d]] = PIECES.drywall; pallet(kit, rnd, w, d);
    for (let i = 0; i < 24; i++) kit.box('plaster', w - 0.03, 0.033, d - 0.03, [rnd.of(-0.015, 0.015), 0.14 + i * 0.0355, rnd.of(-0.015, 0.015)], { tint: shade(rnd, i % 2 ? '#c9cabd' : '#a3b0a2', 0.05), edge: 0 });
    for (const x of [-0.7, 0.7]) { kit.box('rubber', 0.025, 0.006, d, [x, h - 0.005, 0], { tint: BLACK, edge: 0 }); for (const s of [-1, 1]) kit.box('rubber', 0.025, h - 0.14, 0.006, [x, 0.14, s * d / 2], { tint: BLACK, edge: 0 }); }
    cyl(kit, 'plastic', 0.14, 0.26, [0.6, h + 0.13, 0.2], { r2: 0.16, seg: 18, tint: '#c9cbc6' }); kit.box('ply', 0.5, 0.02, 0.12, [-0.4, h, -0.1], { turn: 0.5, tint: '#a58c62', edge: 0, uv: 'grain' });
  },
  // A bench with a saw, what the joiner left
  bench(kit, rnd) {
    const [[w, h, d]] = PIECES.bench;
    for (const x of [-w / 2 + 0.22, w / 2 - 0.22]) { for (const s of [-1, 1]) bar(kit, 'ply', [x, 0, s * (d / 2 - 0.05)], [x, h - 0.06, s * 0.12], 0.035, { tint: '#8a7350', seg: 4 }); kit.box('ply', 0.07, 0.09, d - 0.1, [x, h - 0.15, 0], { tint: '#97794e', edge: 0.004, uv: 'grain' }); }
    for (let i = 0; i < 4; i++) kit.box('ply', w, 0.04, d / 4 - 0.008, [0, h - 0.06, (i - 1.5) * d / 4], { tint: shade(rnd, '#b39a6c'), edge: 0.004, uv: 'grain' });
    kit.box('painted', 0.5, 0.06, 0.4, [0.45, h - 0.02, 0], { tint: ORANGE, edge: 0.015 }); cyl(kit, 'iron', 0.15, 0.006, [0.45, h + 0.1, 0.02], { lie: 'z', seg: 30, tint: PALE }); kit.box('painted', 0.24, 0.13, 0.05, [0.4, h + 0.12, 0.02], { tint: BLACK, edge: 0.02 }); cyl(kit, 'painted', 0.06, 0.2, [0.42, h + 0.09, -0.13], { lie: 'z', tint: ORANGE });
    kit.box('painted', 0.42, 0.2, 0.22, [-0.6, h - 0.02, -0.15], { tint: '#8f1f16', edge: 0.015 }); kit.box('iron', 0.2, 0.03, 0.03, [-0.6, h + 0.2, -0.15], { tint: BLACK }); bar(kit, 'ply', [-0.75, h, 0.2], [-0.45, h, 0.28], 0.014, { tint: '#a58c62' }); kit.box('iron', 0.12, 0.035, 0.035, [-0.45, h - 0.018, 0.28], { tint: GREY, turn: 1.3 });
    cyl(kit, 'plastic', 0.035, 0.1, [-0.1, h + 0.03, 0.2], { r2: 0.042, tint: '#d7dad8', seg: 12 }); for (const [x, z, r] of [[0.45, 0.1, 0.42], [0.1, 0.35, 0.2], [0.75, 0.3, 0.16]]) kit.put('concrete', new THREE.SphereGeometry(r, 14, 5, 0, 2 * PI, 0, PI / 2).scale(1, 0.12, 0.8), [x, 0, z], { tint: '#c9ae78' });
    for (let i = 0; i < 5; i++) kit.box('ply', rnd.of(0.8, 1.7), 0.03, 0.1, [rnd.of(-0.1, 0.1), 0.02 + i * 0.03, rnd.of(-0.15, 0.15)], { tint: shade(rnd, '#b39a6c'), edge: 0, turn: rnd.of(-0.1, 0.1), uv: 'grain' });
  },
  // Bottles of gas in a cage
  gas(kit, rnd) {
    const [[w, h, d]] = PIECES.gas, o = { tint: '#6d7477', edge: 0.004 };
    kit.box('iron', w, 0.06, d, [0, 0, 0], o); for (const a of [-1, 1]) for (const b of [-1, 1]) kit.box('iron', 0.05, h, 0.05, [a * (w / 2 - 0.025), 0, b * (d / 2 - 0.025)], o);
    for (const y of [0.55, 1.1, h - 0.05]) { for (const b of [-1, 1]) kit.box('iron', w, 0.04, 0.025, [0, y, b * (d / 2 - 0.02)], o); for (const a of [-1, 1]) kit.box('iron', 0.025, 0.04, d, [a * (w / 2 - 0.02), y, 0], o); }
    kit.box('iron', w, 0.03, d, [0, h - 0.03, 0], o); for (const s of [-1, 1]) kit.put('wire', new THREE.PlaneGeometry(w - 0.08, h - 0.1), [0, h / 2, s * (d / 2 - 0.03)], {});
    for (let i = 0; i < 4; i++) for (const z of [-0.18, 0.18]) { const x = (i - 1.5) * 0.27, tint = rnd.pick(['#7a2a1e', '#2f4f74', '#9aa09a', '#b98a1e']), tall = rnd.of(1.2, 1.35); kit.put('painted', new THREE.LatheGeometry([[0, 0], [0.115, 0.005], [0.12, 0.03], [0.12, tall - 0.14], [0.1, tall - 0.07], [0.04, tall - 0.01], [0.03, tall + 0.04], [0, tall + 0.04]].map(p => new THREE.Vector2(...p)), 18), [x, 0.06, z], { tint }); kit.box('iron', 0.09, 0.05, 0.03, [x, tall + 0.1, z], { tint: '#b99a4a', edge: 0.004 }); }
  },
  // A compressor on two wheels with its hose
  compressor(kit, rnd) {
    const [[w, h, d]] = PIECES.compressor, tint = rnd.pick(['#b98a1e', '#8f2f1f', '#37607a']);
    kit.box('painted', w - 0.5, h - 0.42, d - 0.2, [-0.1, 0.36, 0], { tint, edge: 0.08 }); kit.box('painted', w - 0.44, 0.14, d - 0.14, [-0.1, 0.26, 0], { tint: BLACK }); for (const s of [-1, 1]) { wheel(kit, 0.29, 0.17, [-0.15, 0.29, s * (d / 2 - 0.09)]); kit.put('painted', new THREE.TorusGeometry(0.34, 0.03, 6, 16, PI), [-0.15, 0.3, s * (d / 2 - 0.09)], { tint: BLACK, scale: [1, 1, 2.6] }); }
    tubes(kit, 'iron', 0.03, [[[0.5, 0.32, 0.3], [w / 2 - 0.02, 0.32, 0]], [[0.5, 0.32, -0.3], [w / 2 - 0.02, 0.32, 0]], [[0.82, 0.32, 0], [0.82, 0.03, 0]]], { tint: BLACK });
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) kit.box('dark', 0.5, 0.02, 0.006, [-0.4, 0.55 + i * 0.045, s * (d / 2 - 0.1)], { edge: 0 }); kit.box('dark', 0.32, 0.2, 0.01, [0.35, 0.65, d / 2 - 0.098], { edge: 0 }); for (const x of [0.27, 0.42]) cyl(kit, 'trim', 0.04, 0.012, [x, 0.77, d / 2 - 0.09], { lie: 'z', tint: '#e2e4df' });
    cyl(kit, 'iron', 0.04, 0.16, [-0.7, h - 0.02, 0.2], { tint: '#383d40' }); for (let i = 0; i < 4; i++) kit.put('rubber', new THREE.TorusGeometry(0.26 + i * 0.012, 0.018, 6, 24).rotateX(PI / 2), [0.2, h - 0.04 + i * 0.03, 0], { tint: '#b7401f' });
    kit.put('rubber', pipe([[0.45, h - 0.02, 0], [0.75, 0.8, 0.35], [0.8, 0.05, 0.55], [1.3, 0.02, 0.8], [1.9, 0.02, 0.5]], 0.018, 6, 20), [0, 0, 0], { tint: '#b7401f' });
  },
  // Water in a white tank inside a cage of tubes
  tank(kit, rnd) {
    const [[w, h, d]] = PIECES.tank; pallet(kit, rnd, w, d); kit.box('plastic', w - 0.08, h - 0.2, d - 0.08, [0, 0.14, 0], { tint: '#c9cdc4', edge: 0.07 }); cyl(kit, 'plastic', 0.12, 0.05, [0, h - 0.02, 0], { tint: '#a3261a', seg: 20 });
    kit.box('plastic', w - 0.07, h * 0.42, d - 0.07, [0, 0.16, 0], { tint: '#9aa9a2', edge: 0.06 });
    for (const y of [0.2, 0.42, 0.64, 0.86, h - 0.08]) { for (const s of [-1, 1]) { cyl(kit, 'iron', 0.011, w, [0, y, s * (d / 2 - 0.011)], { lie: 'x', seg: 6, tint: '#9aa1a3' }); cyl(kit, 'iron', 0.011, d, [s * (w / 2 - 0.011), y, 0], { lie: 'z', seg: 6, tint: '#9aa1a3' }); } }
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) cyl(kit, 'iron', 0.011, h - 0.2, [(i - 3) * (w - 0.03) / 6, h / 2 + 0.05, s * (d / 2 - 0.02)], { seg: 6, tint: '#9aa1a3' }); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) cyl(kit, 'iron', 0.011, h - 0.2, [s * (w / 2 - 0.02), h / 2 + 0.05, (i - 2) * (d - 0.03) / 4], { seg: 6, tint: '#9aa1a3' });
    kit.box('trim', 0.34, 0.26, 0.01, [0, 0.62, d / 2 - 0.004], { tint: '#d9dbd6', edge: 0 }); cyl(kit, 'plastic', 0.045, 0.12, [0, 0.2, d / 2 + 0.03], { lie: 'z', tint: BLACK }); kit.box('plastic', 0.14, 0.02, 0.03, [0, 0.26, d / 2 + 0.06], { tint: '#a3261a' });
  },
  // A deck of boards on a frame, low enough to jump on and long enough to run over
  deck(kit, rnd) {
    const [[w, h, d]] = PIECES.deck, iron = { tint: '#9a7a1c', edge: 0.006 };
    for (const x of [-w / 2 + 0.08, 0, w / 2 - 0.08]) for (const z of [-d / 2 + 0.08, 0, d / 2 - 0.08]) { kit.box('iron', 0.09, h - 0.12, 0.09, [x, 0, z], { tint: GREY, edge: 0.006 }); kit.box('iron', 0.18, 0.015, 0.18, [x, 0, z], { tint: GREY, edge: 0 }); }
    for (const z of [-d / 2 + 0.08, 0, d / 2 - 0.08]) kit.box('painted', w, 0.1, 0.07, [0, h - 0.15, z], iron); for (const s of [-1, 1]) { bar(kit, 'iron', [-w / 2 + 0.1, 0.1, s * (d / 2 - 0.06)], [0, h - 0.18, s * (d / 2 - 0.06)], 0.018, { tint: GREY }); bar(kit, 'iron', [w / 2 - 0.1, 0.1, s * (d / 2 - 0.06)], [0, h - 0.18, s * (d / 2 - 0.06)], 0.018, { tint: GREY }); }
    kit.box('dark', w - 0.3, h - 0.2, d - 0.3, [0, 0, 0], { edge: 0 });
    for (let i = 0, n = 13; i < n; i++) kit.box('ply', w / n - 0.012, 0.05, d, [(i - (n - 1) / 2) * w / n, h - 0.05, 0], { tint: shade(rnd, i % 5 === 3 ? '#7d6a48' : '#ae9362', 0.1), edge: 0.004, uv: 'grain' });
    for (const s of [-1, 1]) kit.box('stripes', w, 0.05, 0.006, [0, h - 0.055, s * (d / 2 + 0.003)], { edge: 0 });
  },
  // A shaft for the lifts nobody has hung in yet: walls, two openings that are boarded up
  shaft(kit, rnd, { high }) {
    const [[w, , d]] = PIECES.shaft, tall = high > 6 ? 5.4 : high; cast(kit, w, tall, d, [0, 0, 0], { tint: '#bcb8ae', rnd, foot: true });
    for (const t of [0, PI / 2, PI, -PI / 2]) kit.within([0, 0, 0], t, () => worn(kit, rnd, w, tall, d / 2, { keep: t % PI ? [] : [[-0.9, 0, 1.1, 2.5]] }));
    for (const t of [0, PI]) kit.within([0, 0, 0], t, () => { const z = d / 2; kit.box('dark', 1.3, 2.25, 0.01, [0, 0, z], { edge: 0 }); for (const s of [-1, 1]) kit.box('iron', 0.08, 2.3, 0.05, [s * 0.68, 0, z + 0.015], { tint: '#5a5f61', edge: 0.005 }); kit.box('iron', 1.44, 0.08, 0.05, [0, 2.26, z + 0.015], { tint: '#5a5f61', edge: 0.005 });
      for (let i = 0; i < 4; i++) kit.box('ply', 1.62, 0.2, 0.03, [rnd.of(-0.05, 0.05), 0.25 + i * 0.46, z + 0.05], { tint: shade(rnd, '#b39a6c'), edge: 0.004, uv: 'grain', turn: [0, 0, rnd.of(-0.07, 0.07)] }); kit.put('boards', board(0.46, 0.46, 'gap'), [0, 1.3, z + 0.07], { uv: 'own' }); kit.box('painted', 0.12, 0.24, 0.03, [0.95, 1.1, z + 0.01], { tint: PALE }); });
    if (high > 6) for (let i = 0; i < 9; i++) for (const s of [-1, 1]) cyl(kit, 'rust', 0.01, rnd.of(0.5, 0.9), [(i - 4) * w / 9, tall + 0.3, s * (d / 2 - 0.1)], { seg: 5 });
  }
};

// ---- Small things on the ground ----
export const LITTER = {
  cone(kit, rnd) { const lies = rnd() < 0.35; kit.within([0, lies ? 0.14 : 0, 0], lies ? [0, 0, PI / 2 - 0.25] : 0, () => { kit.box('rubber', 0.36, 0.03, 0.36, [0, 0, 0], { tint: BLACK, edge: 0.01 }); cyl(kit, 'plastic', 0.13, 0.46, [0, 0.26, 0], { r2: 0.025, seg: 18, tint: '#c8451a' }); cyl(kit, 'plastic', 0.096, 0.1, [0, 0.27, 0], { r2: 0.073, seg: 18, tint: '#d9dbd6' }); }); },
  bucket(kit, rnd) { const tint = rnd.pick(['#1f2224', '#c9cbc6', '#b8761c']); cyl(kit, 'plastic', 0.13, 0.28, [0, 0.14, 0], { r2: 0.16, seg: 20, tint }); cyl(kit, 'concrete', 0.148, 0.004, [0, 0.283, 0], { seg: 20, tint: '#8d8b84' }); kit.put('iron', new THREE.TorusGeometry(0.155, 0.005, 5, 18, PI), [0, 0.26, 0], { tint: PALE, turn: [0.9, 0, 0] }); if (rnd() < 0.6) bar(kit, 'ply', [0.03, 0.2, 0], [0.12, 0.62, 0.05], 0.012, { tint: '#a58c62' }); },
  cans(kit, rnd) { for (let i = 0; i < 4; i++) { const x = (i % 2) * 0.24 + rnd.of(-0.03, 0.03), z = (i > 1) * 0.23; cyl(kit, 'iron', 0.1, 0.22, [x, 0.11, z], { seg: 18, tint: '#a9b0b2' }); cyl(kit, 'painted', 0.101, 0.13, [x, 0.11, z], { seg: 18, tint: rnd.pick(['#7d3a26', '#d7dad8', '#2f6a86', '#b98a1e']) }); } },
  tools(kit, rnd) { const tint = rnd.pick(['#8f1f16', '#b98a1e', '#2f4f74']); kit.box('painted', 0.5, 0.2, 0.24, [0, 0, 0], { tint, edge: 0.015 }); kit.box('painted', 0.5, 0.05, 0.24, [0, 0.21, 0], { tint: BLACK, edge: 0.012 }); kit.box('iron', 0.22, 0.03, 0.03, [0, 0.28, 0], { tint: PALE }); for (const x of [-0.15, 0.15]) kit.box('iron', 0.04, 0.05, 0.012, [x, 0.17, 0.122], { tint: PALE, edge: 0 }); bar(kit, 'iron', [0.35, 0.02, 0.1], [0.62, 0.02, 0.24], 0.012, { tint: GREY }); },
  shovel(kit, rnd) { bar(kit, 'ply', [-0.5, 0.03, 0], [0.45, 0.05, 0], 0.016, { tint: '#a58c62' }); kit.box('iron', 0.3, 0.008, 0.23, [0.62, 0.02, 0], { tint: '#8d9598', edge: 0, turn: [0, 0, 0.06] }); kit.box('ply', 0.03, 0.03, 0.14, [-0.51, 0.015, 0], { tint: '#8a7350' }); },
  coil(kit, rnd) { const tint = rnd.pick(['#c0561b', '#1f2224', '#2f4f74', '#b98a1e']); for (let i = 0; i < 6; i++) kit.put('rubber', new THREE.TorusGeometry(0.24 + rnd.of(-0.02, 0.05), 0.013, 6, 26).rotateX(PI / 2), [rnd.of(-0.02, 0.02), 0.014 + i * 0.016, rnd.of(-0.02, 0.02)], { tint }); kit.put('rubber', pipe([[0.26, 0.02, 0], [0.4, 0.015, 0.3], [0.9, 0.015, 0.2], [1.3, 0.015, 0.5]], 0.013, 6, 16), [0, 0, 0], { tint }); },
  heap(kit, rnd) { const g = new THREE.SphereGeometry(0.75, 18, 8, 0, 2 * PI, 0, PI / 2).scale(1, 0.26, 0.85), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.12 * sin(p.getX(i) * 13 + p.getZ(i) * 9); p.setY(i, p.getY(i) * k); } g.computeVertexNormals(); kit.put('concrete', g, [0, 0, 0], { tint: rnd.pick(['#a39373', '#8d8b84']) }); },
  wood(kit, rnd) { for (let i = 0; i < 7; i++) kit.box('ply', rnd.of(1, 2.1), 0.045, 0.09, [rnd.of(-0.1, 0.1), i > 3 ? 0.045 : 0, ((i % 4) - 1.5) * 0.13], { tint: shade(rnd, '#a58c62', 0.2), edge: 0.003, uv: 'grain', turn: rnd.of(-0.12, 0.12) }); },
  blocks(kit, rnd) { for (let i = 0; i < 5; i++) kit.box('concrete', 0.4, 0.19, 0.19, [rnd.of(-0.35, 0.35), i > 3 ? 0.19 : 0, (i % 4 - 1.5) * 0.24], { tint: shade(rnd, '#a9a59a', 0.1), edge: 0.008, turn: rnd.of(-0.6, 0.6) }); },
  lunch(kit, rnd) { for (const [x, z] of [[0, 0], [0.5, 0.35]]) { kit.box('plastic', 0.36, 0.28, 0.28, [x, 0, z], { tint: '#24508a', edge: 0.02 }); for (const s of [-1, 1]) kit.box('dark', 0.13, 0.04, 0.004, [x, 0.2, z + s * 0.141], { edge: 0 }); } cyl(kit, 'plastic', 0.035, 0.1, [0.1, 0.33, 0], { r2: 0.042, tint: '#d7dad8', seg: 12 }); cyl(kit, 'iron', 0.032, 0.115, [0.3, 0.033, -0.2], { lie: 'x', seg: 12, tint: '#8f1f16' }); kit.box('card', 0.2, 0.05, 0.14, [-0.08, 0.28, 0.02], { tint: '#b7a98a', edge: 0.01, turn: 0.4 }); },
  barrow(kit, rnd) { const o = { tint: rnd.pick(['#3f6b4a', '#b8411f', GREY]), edge: 0.02 }; kit.put('painted', new THREE.CylinderGeometry(0.42, 0.24, 0.3, 4, 1, true).rotateY(PI / 4).scale(1.25, 1, 0.85), [0, 0.5, 0], o); kit.box('concrete', 0.62, 0.03, 0.42, [0, 0.52, 0], { tint: '#8d8b84', edge: 0 }); kit.box('painted', 0.42, 0.02, 0.28, [0, 0.35, 0], o); for (const s of [-1, 1]) { bar(kit, 'iron', [0.62, 0.2, s * 0.05], [-0.95, 0.56, s * 0.28], 0.018, { tint: BLACK }); bar(kit, 'iron', [-0.3, 0.4, s * 0.2], [-0.34, 0.01, s * 0.24], 0.016, { tint: BLACK }); } wheel(kit, 0.19, 0.09, [0.66, 0.19, 0]); }
};
// A ladder that leans on a wall behind it, `high` m long
export function ladder(kit, high = 2.9) { kit.within([0, 0, 0.62], [-0.2, 0, 0], () => { for (const s of [-1, 1]) kit.box('iron', 0.06, high, 0.03, [s * 0.2, 0, 0], { tint: '#b4babc', edge: 0.004 }); for (let i = 0; i < high / 0.28 - 1; i++) cyl(kit, 'iron', 0.014, 0.38, [0, 0.25 + i * 0.28, 0], { lie: 'x', seg: 7, tint: '#8d9598' }); }); }
