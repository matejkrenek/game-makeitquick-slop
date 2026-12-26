// The generator of the building site: a canopy of steel on a skid. One of its doors is off, so one sees the engine, the other half has the panel and the sockets. Its front looks along z, it stands with its back to the railing
//   generator(kit, rnd);   as DRAW in things.js. Bullets meet the canopy and the engine themselves (`hit`), people the box in PIECES
import * as THREE from 'three';
import { canvasTexture, dice } from '../../../duel/maps/large/kit.js';
import { bar, pipe } from '../things.js';
import { PIECES } from './plan.js';
import { cyl, shade } from './site.js';

const { PI, sin, cos } = Math, BLACK = '#1d2022', DARK = '#2b3033', GREY = '#7f878a', PALE = '#c4c8c5', INK = '#15140f', YELLOW = '#d9a514';
const SPLIT = 0.14, SILL = 0.2, TOP = 0.93;   // m: where the open bay ends and the half with the panel begins, the lower and the upper edge of the canopy

export function generator(kit, rnd) {
  const [[w, , d]] = PIECES.generator, X = w / 2 - 0.05, Z = d / 2 - 0.05, tint = rnd.pick(['#c08f1e', '#a8481c', '#5f7f86']), paint = { tint, edge: 0.012 }, black = { tint: BLACK, edge: 0.006 };
  skid(kit, w, d);
  // The canopy: back, ends, roof and the closed half. The bay behind the door that is off stays hollow
  const wide = SPLIT + X, mid = (SPLIT - X) / 2;
  kit.box('painted', X - SPLIT, TOP - SILL, 2 * Z, [(X + SPLIT) / 2, SILL, 0], { ...paint, hit: 'metal' });
  kit.box('painted', wide, TOP - SILL, 0.05, [mid, SILL, 0.025 - Z], { ...paint, hit: 'metal' });
  kit.box('painted', 0.05, TOP - SILL, 2 * Z - 0.05, [0.025 - X, SILL, 0.025], { ...paint, hit: 'metal' });
  kit.box('painted', 2 * X + 0.05, 0.05, 2 * Z + 0.05, [0, TOP, 0], { tint: shade(rnd, tint, 0.05), edge: 0.02, hit: 'metal' });
  for (const s of [-1, 1]) kit.box('painted', 2 * X + 0.02, 0.022, 0.02, [0, TOP - 0.02, s * (Z + 0.012)], black);   // the gutter
  // The bay is lined with foam that keeps the noise in
  kit.box('rubber', wide - 0.06, TOP - SILL, 0.02, [mid + 0.02, SILL, 0.06 - Z], { tint: '#3a3d3f', edge: 0 }); kit.box('rubber', 0.02, TOP - SILL, 2 * Z - 0.08, [SPLIT - 0.012, SILL, 0.02], { tint: '#3a3d3f', edge: 0 });
  for (let i = 0; i < 6; i++) kit.box('rubber', wide - 0.1, 0.05, 0.016, [mid + 0.02, SILL + 0.06 + i * 0.115, 0.077 - Z], { tint: '#484c4e', edge: 0.007 });
  // The frame of the opening with its seal, holes and hinges of the missing door
  for (const x of [0.03 - X, SPLIT - 0.02]) { kit.box('painted', 0.06, TOP - SILL, 0.05, [x, SILL, Z - 0.025], { ...paint, hit: 'metal' }); kit.box('rubber', 0.012, TOP - SILL - 0.08, 0.014, [x + (x < 0 ? 0.03 : -0.03), SILL + 0.04, Z], black); }
  for (const y of [SILL, TOP - 0.06]) { kit.box('painted', wide, 0.05, 0.05, [mid, y, Z - 0.025], { ...paint, hit: 'metal' }); kit.box('rubber', wide - 0.1, 0.012, 0.014, [mid, y + (y < 0.5 ? 0.05 : -0.012), Z], black); }
  for (const y of [0.36, 0.76]) hinge(kit, 0.03 - X, y, Z);
  engine(kit, Z);
  front(kit, rnd, tint, X, Z);
  back(kit, tint, X, Z);
  ends(kit, tint, X, Z);
  roof(kit, X, Z);
  loose(kit, rnd, tint, X, Z);
}

// Two beams with pockets for forks, between them the tank that catches what leaks
function skid(kit, w, d) {
  const o = { tint: DARK, edge: 0.006 };
  for (const s of [-1, 1]) {
    kit.box('painted', w, 0.13, 0.012, [0, 0.03, s * (d / 2 - 0.03)], { ...o, hit: 'metal' }); for (const y of [0.02, 0.15]) kit.box('painted', w, 0.018, 0.06, [0, y, s * (d / 2 - 0.03)], o);
    for (const x of [-0.5, 0.5]) { kit.box('dark', 0.2, 0.075, 0.004, [x, 0.055, s * (d / 2 - 0.022)], { edge: 0 }); for (const y of [0.045, 0.13]) kit.box('iron', 0.23, 0.012, 0.022, [x, y, s * (d / 2 - 0.018)], { tint: GREY, edge: 0 }); for (const u of [-0.11, 0.11]) kit.box('iron', 0.012, 0.09, 0.022, [x + u, 0.048, s * (d / 2 - 0.018)], { tint: GREY, edge: 0 }); }
    for (const x of [-w / 2 + 0.1, 0, w / 2 - 0.1]) { cyl(kit, 'rubber', 0.045, 0.022, [x, 0.011, s * (d / 2 - 0.05)], { seg: 12, tint: BLACK }); cyl(kit, 'iron', 0.011, 0.012, [x, 0.115, s * (d / 2 - 0.018)], { lie: 'z', seg: 6, tint: PALE }); }
  }
  for (const s of [-1, 1]) { kit.box('painted', 0.06, 0.14, d - 0.05, [s * (w / 2 - 0.03), 0.025, 0], o); for (const z of [-0.36, 0.36]) kit.put('iron', new THREE.TorusGeometry(0.035, 0.009, 7, 14), [s * (w / 2 + 0.004), 0.1, z], { tint: GREY, turn: PI / 2 }); }
  kit.box('painted', w - 0.14, 0.155, d - 0.1, [0, 0.035, 0], { tint: '#232729', edge: 0, hit: 'metal' });
}
function hinge(kit, x, y, z) { kit.box('iron', 0.05, 0.075, 0.008, [x, y - 0.037, z + 0.002], { tint: GREY, edge: 0.002 }); cyl(kit, 'iron', 0.01, 0.085, [x + 0.028, y, z + 0.01], { seg: 8, tint: PALE }); for (const v of [-0.022, 0.022]) cyl(kit, 'iron', 0.006, 0.006, [x - 0.008, y + v, z + 0.013], { lie: 'z', seg: 6, tint: PALE }); }
// A handle that folds into a dish, with a lock
function latch(kit, x, y, z) { kit.box('dark', 0.066, 0.125, 0.004, [x, y - 0.062, z], { edge: 0 }); for (const s of [-1, 1]) { kit.box('iron', 0.008, 0.14, 0.01, [x + s * 0.036, y - 0.07, z], { tint: GREY, edge: 0 }); kit.box('iron', 0.08, 0.008, 0.01, [x, y + s * 0.066 - 0.004, z], { tint: GREY, edge: 0 }); } kit.box('iron', 0.026, 0.09, 0.012, [x, y - 0.035, z + 0.002], { tint: PALE, edge: 0.004 }); cyl(kit, 'iron', 0.012, 0.012, [x, y - 0.047, z + 0.006], { lie: 'z', seg: 12, tint: '#b99a4a' }); }
// Slats over a dark hole, w x h around [x, y], they look along z
function louvres(kit, w, h, x, y, z, tint, n) {
  kit.box('dark', w, h, 0.004, [x, y - h / 2, z], { edge: 0 });
  for (let i = 0; i < n; i++) kit.box('painted', w, 0.008, h / n * 0.62, [x, y - h / 2 + (i + 0.5) * h / n, z + 0.012], { tint, edge: 0, turn: [0.85, 0, 0] });
  for (const s of [-1, 1]) { kit.box('painted', 0.018, h + 0.036, 0.03, [x + s * (w / 2 + 0.009), y - h / 2 - 0.018, z + 0.012], { tint, edge: 0.005 }); kit.box('painted', w, 0.018, 0.03, [x, y + s * (h / 2 + 0.009) - 0.009, z + 0.012], { tint, edge: 0.005 }); }
}

// From left to right: radiator, fan, belt, a diesel of four cylinders, the flywheel, the alternator, which goes on behind the panel
function engine(kit, Z) {
  const green = { tint: '#47695a', edge: 0.012 }, cast = { tint: '#6d7577', edge: 0.008 }, y0 = 0.19;
  const X = -0.98, tube = (points, r, tint, name = 'rubber', seg = 8) => kit.put(name, pipe(points, r, seg, points.length * 5), [0, 0, 0], { tint });
  // Radiator with its tank and cap
  kit.box('iron', 0.06, 0.5, 0.7, [X, y0 + 0.05, 0], { tint: '#3b4144', edge: 0 }); for (const y of [y0 + 0.02, y0 + 0.55]) kit.box('painted', 0.09, 0.07, 0.74, [X, y, 0], { tint: BLACK, edge: 0.015 }); cyl(kit, 'iron', 0.026, 0.03, [X, y0 + 0.63, 0.25], { seg: 14, tint: PALE });
  for (let i = 0; i < 12; i++) kit.box('iron', 0.006, 0.46, 0.012, [X + 0.034, y0 + 0.08, (i - 5.5) * 0.058], { tint: '#6b7376', edge: 0 });
  // Fan in a ring behind wire
  kit.put('painted', new THREE.TorusGeometry(0.25, 0.022, 7, 28), [X + 0.09, 0.51, 0], { tint: BLACK, turn: PI / 2 }); for (let i = 0; i < 7; i++) { const a = i / 7 * 2 * PI; kit.box('plastic', 0.008, 0.19, 0.085, [X + 0.1, 0.51 + cos(a) * 0.13 - 0.095, sin(a) * 0.13], { tint: '#6f7674', edge: 0, turn: [a, 0.55, 0] }); } cyl(kit, 'iron', 0.045, 0.05, [X + 0.11, 0.51, 0], { lie: 'x', seg: 14, tint: GREY });
  for (const r of [0.1, 0.17, 0.24]) kit.put('iron', new THREE.TorusGeometry(r, 0.003, 4, 24), [X + 0.15, 0.51, 0], { tint: PALE, turn: PI / 2 });
  // Block, sump, head, cover
  const at = -0.5, long = 0.52;
  kit.box('painted', long - 0.04, 0.09, 0.24, [at, y0 + 0.01, -0.02], { tint: BLACK, edge: 0.025 }); kit.box('painted', long, 0.24, 0.32, [at, y0 + 0.1, -0.02], { ...green, hit: 'metal' }); kit.box('iron', long, 0.012, 0.33, [at, y0 + 0.34, -0.02], { tint: '#8d8f8a', edge: 0 }); kit.box('painted', long, 0.1, 0.3, [at, y0 + 0.352, -0.02], { ...green, hit: 'metal' });
  for (let i = 0; i < 5; i++) kit.box('painted', 0.022, 0.2, 0.02, [at + (i - 2) * 0.115, y0 + 0.12, 0.148], green); for (let i = 0; i < 7; i++) cyl(kit, 'iron', 0.009, 0.012, [at + (i - 3) * 0.08, y0 + 0.08, 0.108], { lie: 'z', seg: 6, tint: PALE });
  kit.box('painted', long - 0.06, 0.07, 0.17, [at, y0 + 0.45, -0.06], { ...cast, edge: 0.022 }); for (let i = 0; i < 3; i++) kit.box('painted', long - 0.12, 0.008, 0.012, [at, y0 + 0.519, -0.1 + i * 0.04], cast); cyl(kit, 'plastic', 0.03, 0.026, [at + 0.15, y0 + 0.53, -0.06], { seg: 12, tint: YELLOW });
  // Exhaust: four pipes into one, wrapped, out through the roof
  for (let i = 0; i < 4; i++) { const x = at + (i - 1.5) * 0.12; tube([[x, y0 + 0.4, 0.12], [x, y0 + 0.41, 0.19], [x + 0.02, y0 + 0.36, 0.215]], 0.021, '#c39a80', 'rust'); kit.box('rust', 0.062, 0.058, 0.012, [x, y0 + 0.372, 0.131], { tint: '#a98d7c', edge: 0.003 }); }
  cyl(kit, 'rust', 0.031, 0.46, [at + 0.02, y0 + 0.35, 0.225], { lie: 'x', seg: 12, tint: '#b99480' }); tube([[at - 0.2, y0 + 0.35, 0.225], [at - 0.27, y0 + 0.4, 0.2], [at - 0.27, y0 + 0.55, 0.08], [at - 0.27, TOP + 0.01, 0.02]], 0.031, '#c9c1ae', 'concrete', 10);
  // Injection: a pump, four thin pipes over the head, filters for oil and fuel
  for (let i = 0; i < 4; i++) { const x = at + (i - 1.5) * 0.12; cyl(kit, 'iron', 0.012, 0.05, [x, y0 + 0.475, 0.07], { seg: 8, tint: PALE }); tube([[x, y0 + 0.5, 0.07], [x + 0.03, y0 + 0.53, 0.1], [at + 0.2 + i * 0.012, y0 + 0.47, 0.165], [at + 0.2 + i * 0.012, y0 + 0.27, 0.19]], 0.005, '#c9b06a', 'iron', 5); }
  kit.box('iron', 0.1, 0.09, 0.08, [at + 0.215, y0 + 0.19, 0.18], { tint: '#9aa1a3', edge: 0.01 });
  for (const [x, c, r] of [[at - 0.13, '#c9551d', 0.047], [at + 0.02, '#d7dad8', 0.04]]) { cyl(kit, 'painted', r, 0.14, [x, y0 + 0.16, 0.215], { seg: 16, tint: c }); cyl(kit, 'painted', r * 0.8, 0.02, [x, y0 + 0.08, 0.215], { seg: 6, tint: BLACK }); cyl(kit, 'iron', r * 1.08, 0.03, [x, y0 + 0.24, 0.215], { seg: 16, tint: GREY }); kit.box('iron', 0.05, 0.04, 0.08, [x, y0 + 0.24, 0.17], { tint: GREY, edge: 0.004 }); }
  tube([[at + 0.09, y0 + 0.12, 0.15], [at + 0.1, y0 + 0.3, 0.19], [at + 0.1, y0 + 0.46, 0.18]], 0.004, YELLOW, 'painted', 5); kit.put('painted', new THREE.TorusGeometry(0.017, 0.004, 5, 12), [at + 0.1, y0 + 0.477, 0.18], { tint: YELLOW });   // the dipstick
  // Pulleys and the belt around them
  const round = [[0.51, 0, 0.06], [0.27, -0.02, 0.085], [0.46, 0.19, 0.04]], bx = at - long / 2 - 0.04;
  for (const [y, z, r] of round) { cyl(kit, 'iron', r, 0.03, [bx, y, z], { lie: 'x', seg: 20, tint: '#565d60' }); cyl(kit, 'iron', r * 0.35, 0.05, [bx, y, z], { lie: 'x', seg: 8, tint: PALE }); }
  for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const [ya, za, ra] = round[a], [yb, zb, rb] = round[b], long = Math.hypot(yb - ya, zb - za), ny = -(zb - za) / long, nz = (yb - ya) / long, q = (ny * (ya - 0.41) + nz * (za - 0.05)) > 0 ? 1 : -1; bar(kit, 'rubber', [bx, ya + q * ny * ra, za + q * nz * ra], [bx, yb + q * ny * rb, zb + q * nz * rb], 0.008, { tint: BLACK, seg: 5 }); }
  cyl(kit, 'iron', 0.06, 0.12, [bx + 0.1, 0.46, 0.21], { lie: 'x', seg: 16, tint: '#a9b0b2' });   // charges the battery
  // Hoses to the radiator
  tube([[at - 0.2, y0 + 0.46, 0.03], [at - 0.28, y0 + 0.57, 0.12], [X + 0.12, y0 + 0.6, 0.27], [X + 0.02, y0 + 0.57, 0.28]], 0.026, BLACK); tube([[at - 0.18, y0 + 0.13, 0.14], [at - 0.3, y0 + 0.07, 0.28], [X + 0.02, y0 + 0.07, 0.3]], 0.026, BLACK); cyl(kit, 'iron', 0.029, 0.014, [X + 0.1, y0 + 0.593, 0.255], { lie: 'x', seg: 12, tint: PALE });
  // Air: a round filter on top at the back and its hose
  cyl(kit, 'plastic', 0.085, 0.3, [at + 0.14, y0 + 0.6, -0.27], { lie: 'x', seg: 20, tint: BLACK }); for (const s of [-1, 1]) cyl(kit, 'plastic', 0.09, 0.02, [at + 0.14 + s * 0.12, y0 + 0.6, -0.27], { lie: 'x', seg: 20, tint: DARK });
  // Flywheel, starter, alternator with ribs
  cyl(kit, 'iron', 0.225, 0.07, [-0.2, 0.43, -0.02], { lie: 'x', seg: 26, tint: '#6d7577', hit: 'metal' }); for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI; cyl(kit, 'iron', 0.01, 0.084, [-0.2, 0.43 + sin(a) * 0.2, -0.02 + cos(a) * 0.2], { lie: 'x', seg: 6, tint: PALE }); }
  cyl(kit, 'painted', 0.205, 0.3, [-0.015, 0.43, -0.02], { lie: 'x', seg: 26, tint: '#37607a', hit: 'metal' }); for (let i = 0; i < 9; i++) { const a = -0.5 + i * 0.27; kit.box('painted', 0.24, 0.014, 0.02, [-0.01, 0.423 + sin(a) * 0.21, -0.02 + cos(a) * 0.21], { tint: '#37607a', edge: 0, turn: [-a, 0, 0] }); }
  cyl(kit, 'iron', 0.042, 0.16, [-0.3, 0.29, 0.2], { lie: 'x', seg: 14, tint: '#4a5053' }); cyl(kit, 'iron', 0.022, 0.1, [-0.3, 0.35, 0.21], { lie: 'x', seg: 10, tint: '#8d9598' });
  // Battery with its two leads
  kit.box('plastic', 0.2, 0.15, 0.14, [-0.01, y0 + 0.01, 0.37], { tint: BLACK, edge: 0.008 }); kit.box('plastic', 0.204, 0.03, 0.144, [-0.01, y0 + 0.145, 0.37], { tint: '#8f1f16', edge: 0.006 }); for (const [x, c] of [[-0.075, '#b3261a'], [0.055, '#23282a']]) { cyl(kit, 'iron', 0.012, 0.03, [x, y0 + 0.185, 0.37], { seg: 10, tint: PALE }); tube([[x, y0 + 0.195, 0.37], [x - 0.05, y0 + 0.23, 0.35], [x - 0.13, y0 + 0.16, 0.29], [-0.27, 0.32, 0.23]], 0.009, c, 'rubber', 6); }
  // A lamp under the roof still burns
  kit.box('painted', 0.36, 0.024, 0.05, [-0.45, TOP - 0.03, Z - 0.1], { tint: BLACK, edge: 0.004 }); kit.box('lit', 0.32, 0.008, 0.03, [-0.45, TOP - 0.037, Z - 0.1], { edge: 0, tint: '#ffe2b0' });
}

// The closed half: the panel behind a frame, sockets under it, an emergency stop, a lock, dirt
function front(kit, rnd, tint, X, Z) {
  const x = (SPLIT + X) / 2 + 0.02, z = Z;
  kit.put('genset', decal(X - SPLIT - 0.02, TOP - SILL - 0.03, 'dirt'), [x - 0.02, (TOP + SILL) / 2, z + 0.001], { uv: 'own' });
  kit.box('painted', 0.012, TOP - SILL - 0.02, 0.004, [SPLIT + 0.012, SILL + 0.01, z], { tint: BLACK, edge: 0 });
  // The panel, sunk into the canopy, its cover folded up
  const px = SPLIT + 0.33, py = 0.735, W = 0.5, H = 0.28;
  kit.box('dark', W + 0.03, H + 0.03, 0.004, [px, py - H / 2 - 0.015, z], { edge: 0 }); kit.put('genset', decal(W, H, 'panel'), [px, py, z + 0.0045], { uv: 'own' });
  for (const s of [-1, 1]) { kit.box('painted', 0.022, H + 0.066, 0.034, [px + s * (W / 2 + 0.022), py - H / 2 - 0.033, z + 0.012], { tint, edge: 0.006 }); kit.box('painted', W + 0.022, 0.022, 0.034, [px, py + s * (H / 2 + 0.022) - 0.011, z + 0.012], { tint, edge: 0.006 }); }
  const on = (u, v) => [px + (u - 0.5) * W, py + (0.5 - v) * H];   // where PANEL has it
  { const [a, b] = on(...PANEL.screen); kit.put('lit', new THREE.PlaneGeometry(0.115, 0.055), [a, b, z + 0.0055], { tint: '#1d3a22' }); kit.put('genset', decal(0.115, 0.055, 'screen'), [a, b, z + 0.0065], { uv: 'own' }); }
  for (const [i, c] of ['#2c8a3f', '#a32618', '#d9a514', '#dfe2db'].entries()) { const [a, b] = on(PANEL.buttons[0] + i * 0.1, PANEL.buttons[1]); cyl(kit, 'iron', 0.014, 0.008, [a, b, z + 0.007], { lie: 'z', seg: 14, tint: PALE }); cyl(kit, 'plastic', 0.0105, 0.014, [a, b, z + 0.01], { lie: 'z', seg: 14, tint: c }); }
  { const [a, b] = on(...PANEL.lamp); cyl(kit, 'iron', 0.012, 0.008, [a, b, z + 0.007], { lie: 'z', seg: 12, tint: PALE }); kit.put('lit', new THREE.SphereGeometry(0.008, 10, 6), [a, b, z + 0.011], { tint: '#ff5a1c' }); }
  { const [a, b] = on(...PANEL.key); cyl(kit, 'iron', 0.017, 0.012, [a, b, z + 0.008], { lie: 'z', seg: 16, tint: PALE }); kit.box('iron', 0.005, 0.034, 0.024, [a, b - 0.03, z + 0.022], { tint: '#b99a4a', edge: 0, turn: [0, 0, 0.6] }); }
  { const [a, b] = on(...PANEL.stop); cyl(kit, 'plastic', 0.013, 0.026, [a, b, z + 0.016], { lie: 'z', seg: 12, tint: BLACK }); cyl(kit, 'plastic', 0.026, 0.014, [a, b, z + 0.034], { lie: 'z', r2: 0.026, seg: 20, tint: '#b3261a' }); }
  for (const a of [-1, 1]) for (const b of [-1, 1]) cyl(kit, 'iron', 0.006, 0.005, [px + a * (W / 2 - 0.012), py + b * (H / 2 - 0.012), z + 0.006], { lie: 'z', seg: 6, tint: PALE });
  // Sockets with lids: blue and red, one lid is up and a plug is in
  kit.box('painted', 0.56, 0.17, 0.02, [px, 0.355, z], { tint: DARK, edge: 0.006 }); kit.box('painted', 0.6, 0.014, 0.06, [px, 0.532, z + 0.024], { tint, edge: 0.004, turn: [0.25, 0, 0] });
  for (const [i, [c, r]] of [['#2b62a0', 0.036], ['#2b62a0', 0.036], ['#b02a1c', 0.045], ['#b02a1c', 0.052]].entries()) {
    const a = px - 0.205 + [0, 0.115, 0.25, 0.4][i], y = 0.44, used = i === 2;
    kit.box('plastic', r * 2.2, r * 2.2, 0.014, [a, y - r * 1.1, z + 0.02], { tint: PALE, edge: 0.004 }); cyl(kit, 'plastic', r, 0.05, [a, y, z + 0.045], { lie: 'z', seg: 18, tint: c });
    for (const s of [-1, 1]) for (const v of [-1, 1]) cyl(kit, 'iron', 0.004, 0.004, [a + s * r * 0.95, y + v * r * 0.95, z + 0.035], { lie: 'z', seg: 6, tint: GREY });
    if (used) { cyl(kit, 'plastic', r * 1.12, 0.012, [a, y + r * 1.25, z + 0.095], { seg: 18, tint: c, turn: [0.35, 0, 0] }); cyl(kit, 'plastic', r * 0.94, 0.07, [a, y, z + 0.1], { lie: 'z', seg: 18, tint: c }); cyl(kit, 'plastic', r * 0.8, 0.05, [a, y, z + 0.155], { lie: 'z', r2: r * 0.42, seg: 16, tint: BLACK }); }
    else { cyl(kit, 'plastic', r * 1.12, 0.012, [a, y, z + 0.075], { lie: 'z', seg: 18, tint: c }); kit.box('plastic', r * 0.8, 0.018, 0.03, [a, y + r * 0.95, z + 0.055], { tint: c, edge: 0.003 }); }
  }
  // Under them where the wires of the house go in, and the screw for the earth
  kit.put('genset', decal(0.13, 0.13, 'shock'), [px - 0.215, 0.277, z + 0.002], { uv: 'own' }); kit.put('genset', decal(0.19, 0.095, 'plate'), [X - 0.215, 0.58, z + 0.002], { uv: 'own' });
  for (let i = 0; i < 3; i++) { cyl(kit, 'plastic', 0.018, 0.03, [px + 0.18 + i * 0.052, 0.275, z + 0.012], { lie: 'z', seg: 6, tint: BLACK }); }
  latch(kit, X - 0.065, 0.74, z + 0.003); for (const y of [0.36, 0.78]) hinge(kit, SPLIT + 0.035, y, z);
}

// Behind it the door of the other side, slats, its name. One sees it over the railing or from a jump
function back(kit, tint, X, Z) {
  kit.within([0, 0, 0], PI, () => {
    for (const s of [-1, 1]) { kit.box('painted', X - 0.03, TOP - SILL - 0.07, 0.014, [s * X / 2, SILL + 0.03, Z], { tint, edge: 0.006 }); latch(kit, s * 0.075, 0.58, Z + 0.016); }
    louvres(kit, 0.52, 0.3, 0.62, 0.62, Z + 0.015, tint, 9);
    kit.put('genset', decal(0.62, 0.31, 'name'), [-0.6, 0.66, Z + 0.0155], { uv: 'own' }); kit.put('genset', decal(2 * X - 0.1, 0.62, 'dirt'), [0, 0.56, Z + 0.0165], { uv: 'own' });
  });
}
// Left the grille the radiator blows through, right slats for the air it takes in
function ends(kit, tint, X, Z) {
  kit.within([0, 0, 0], -PI / 2, () => {
    kit.box('dark', 0.74, 0.54, 0.004, [0, 0.28, X], { edge: 0 }); for (let i = 0; i < 14; i++) kit.box('iron', 0.74, 0.007, 0.02, [0, 0.3 + i * 0.038, X + 0.008], { tint: '#596063', edge: 0 }); for (let i = 0; i < 5; i++) kit.box('iron', 0.01, 0.54, 0.012, [(i - 2) * 0.17, 0.28, X + 0.014], { tint: '#596063', edge: 0 });
    for (const s of [-1, 1]) { kit.box('painted', 0.03, 0.6, 0.03, [s * 0.385, 0.25, X + 0.012], { tint, edge: 0.006 }); kit.box('painted', 0.8, 0.03, 0.03, [0, 0.55 + s * 0.285 - 0.015, X + 0.012], { tint, edge: 0.006 }); }
    kit.put('genset', decal(0.12, 0.12, 'hot'), [0.4, 0.78, X + 0.029], { uv: 'own' });
  });
  kit.within([0, 0, 0], PI / 2, () => { louvres(kit, 0.6, 0.36, -0.08, 0.6, X + 0.002, tint, 10); kit.put('genset', decal(2 * Z - 0.06, 0.66, 'dirt'), [0, 0.56, X + 0.0015], { uv: 'own' }); });
}
// Exhaust with a flap against rain, the eye for the crane, the cap of the tank, soot and what somebody forgot there
function roof(kit, X, Z) {
  const y = TOP + 0.05, ex = -0.77, ez = 0.02;
  cyl(kit, 'iron', 0.085, 0.012, [ex, y + 0.006, ez], { seg: 20, tint: '#565d60' }); for (let i = 0; i < 6; i++) cyl(kit, 'iron', 0.008, 0.01, [ex + cos(i * PI / 3) * 0.07, y + 0.015, ez + sin(i * PI / 3) * 0.07], { seg: 6, tint: PALE });
  cyl(kit, 'rust', 0.038, 0.3, [ex, y + 0.15, ez], { seg: 16, tint: '#c7a694' }); cyl(kit, 'iron', 0.056, 0.17, [ex, y + 0.12, ez], { seg: 18, tint: '#9aa1a3' }); for (let i = 0; i < 3; i++) for (let k = 0; k < 9; k++) { const a = (k + i / 2) / 9 * 2 * PI; kit.box('dark', 0.004, 0.022, 0.014, [ex + cos(a) * 0.0565, y + 0.06 + i * 0.045, ez - sin(a) * 0.0565], { edge: 0, turn: a }); }
  cyl(kit, 'iron', 0.044, 0.02, [ex, y + 0.235, ez], { seg: 16, tint: PALE }); cyl(kit, 'dark', 0.034, 0.002, [ex, y + 0.301, ez], { seg: 14 }); cyl(kit, 'rust', 0.044, 0.006, [ex - 0.02, y + 0.33, ez], { seg: 16, tint: '#a98d7c', turn: [0, 0, 0.75] }); kit.box('iron', 0.02, 0.03, 0.02, [ex - 0.046, y + 0.28, ez], { tint: GREY, edge: 0 });
  kit.put('genset', decal(0.6, 0.6, 'soot').rotateX(-PI / 2), [ex + 0.03, y + 0.0015, ez], { uv: 'own' });
  kit.put('genset', decal(2 * X - 0.04, 2 * Z - 0.02, 'worn').rotateX(-PI / 2), [0, y + 0.001, 0], { uv: 'own' });
  // The eye: a strap of steel screwed to the frame
  for (const s of [-1, 1]) { kit.box('iron', 0.1, 0.01, 0.12, [s * 0.17, y, -0.05], { tint: GREY, edge: 0.003 }); for (const z of [-0.09, -0.01]) cyl(kit, 'iron', 0.01, 0.012, [s * 0.18, y + 0.015, z], { seg: 6, tint: PALE }); } kit.put('iron', pipe([[-0.14, y, -0.05], [-0.13, y + 0.045, -0.05], [-0.05, y + 0.07, -0.05], [0.05, y + 0.07, -0.05], [0.13, y + 0.045, -0.05], [0.14, y, -0.05]], 0.013, 8, 20), [0, 0, 0], { tint: YELLOW });
  // Diesel
  cyl(kit, 'iron', 0.06, 0.01, [0.78, y + 0.005, 0.12], { seg: 20, tint: '#565d60' }); cyl(kit, 'plastic', 0.042, 0.032, [0.78, y + 0.026, 0.12], { seg: 12, tint: BLACK }); kit.box('plastic', 0.07, 0.012, 0.016, [0.78, y + 0.04, 0.12], { tint: BLACK, edge: 0.003 }); kit.put('genset', decal(0.2, 0.1, 'diesel').rotateX(-PI / 2), [0.78, y + 0.0022, 0.26], { uv: 'own' });
  for (const z of [-0.41, 0.41]) kit.box('painted', 2 * X - 0.3, 0.008, 0.03, [0.05, y - 0.001, z], { tint: BLACK, edge: 0.003 });
  // A rag and a wrench
  kit.box('iron', 0.2, 0.008, 0.022, [0.42, y, -0.24], { tint: PALE, edge: 0.003, turn: 0.5 }); for (const s of [-1, 1]) cyl(kit, 'iron', 0.021, 0.01, [0.42 + s * 0.1 * cos(0.5), y + 0.005, -0.24 - s * 0.1 * sin(0.5)], { seg: 6, tint: PALE });
}
// Around it: the door that is off leans on the end, the cable, the earth, a stain of oil
function loose(kit, rnd, tint, X, Z) {
  kit.within([X + 0.2, 0.012, -0.03], PI / 2, () => kit.within([0, 0, 0], [-0.17, 0, 0], () => {
    kit.box('painted', 0.92, 0.68, 0.03, [0, 0, -0.015], { tint: shade(rnd, tint, 0.06), edge: 0.008 }); louvres(kit, 0.56, 0.3, -0.1, 0.42, 0.001, tint, 9); latch(kit, 0.36, 0.36, 0.003); kit.put('genset', decal(0.88, 0.64, 'dirt'), [0, 0.34, 0.0015], { uv: 'own' }); kit.put('genset', decal(0.24, 0.12, 'name'), [0.3, 0.6, 0.002], { uv: 'own' });
  }));
  const px = SPLIT + 0.33 + 0.045, z = Z + 0.18;
  kit.put('rubber', pipe([[px, 0.44, z], [px + 0.01, 0.4, z + 0.07], [px + 0.03, 0.18, z + 0.1], [px + 0.08, 0.03, z + 0.14], [px + 0.3, 0.016, z + 0.2], [px + 0.55, 0.016, z + 0.05], [px + 0.62, 0.016, z - 0.2], [px + 0.66, 0.016, z - 0.55]], 0.015, 7, 44), [0, 0, 0], { tint: '#c0561b' });
  const c = [-0.95, Z + 0.33]; for (let i = 0; i < 4; i++) kit.put('rubber', new THREE.TorusGeometry(0.17 + (i % 2) * 0.022, 0.014, 6, 26).rotateX(PI / 2), [c[0] + (i % 3) * 0.012, 0.016 + i * 0.022, c[1] - (i % 2) * 0.014], { tint: '#c0561b' });
  cyl(kit, 'iron', 0.01, 0.22, [X + 0.03, 0.11, Z + 0.13], { seg: 8, tint: '#b87b4a' }); kit.box('iron', 0.03, 0.024, 0.03, [X + 0.03, 0.17, Z + 0.13], { tint: PALE, edge: 0.003 }); kit.put('rubber', pipe([[X - 0.03, 0.1, Z + 0.035], [X - 0.02, 0.05, Z + 0.09], [X + 0.01, 0.1, Z + 0.12], [X + 0.03, 0.18, Z + 0.13]], 0.005, 5, 16), [0, 0, 0], { tint: '#7f9a2a' });
  kit.put('genset', decal(0.8, 0.5, 'oil').rotateX(-PI / 2), [-0.4, 0.0068, Z + 0.22], { uv: 'own' });
}

// ---- What is written on it: one sheet of 1024 x 1024 with holes ----
const SHEET = { panel: [0, 0, 640, 360], screen: [640, 0, 256, 124], shock: [896, 0, 128, 128], hot: [896, 128, 128, 128], plate: [640, 128, 256, 128], diesel: [640, 256, 256, 104], name: [0, 364, 512, 256], soot: [516, 364, 256, 256], oil: [776, 364, 248, 256], dirt: [0, 624, 620, 400], worn: [624, 624, 400, 400] };
const PANEL = { screen: [0.2, 0.27], lamp: [0.44, 0.2], buttons: [0.13, 0.68], key: [0.63, 0.68], stop: [0.86, 0.68] };   // shares of the panel
export function decal(w, h, name) { const [x, y, a, b] = SHEET[name], g = new THREE.PlaneGeometry(w, h), { uv } = g.attributes; for (let k = 0; k < 4; k++) uv.setXY(k, (x + 1 + uv.getX(k) * (a - 2)) / 1024, 1 - (y + 1 + (1 - uv.getY(k)) * (b - 2)) / 1024); return g; }
export const gensetSheet = () => canvasTexture(1024, 1024, g => {
  const rnd = dice(613), text = (t, x, y, px, color, { weight = 700, wide = 600, align = 'center' } = {}) => { g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color; g.font = `${weight} ${px}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.fillText(t, x, y, wide); };
  const round = (x, y, w, h, r, c) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = c; g.fill(); }, line = (c, w, ...p) => { g.beginPath(); g.lineCap = g.lineJoin = 'round'; p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.strokeStyle = c; g.lineWidth = w; g.stroke(); }, disc = (x, y, r, c) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = c; g.fill(); };
  const at = (name, fn) => { const [x, y, w, h] = SHEET[name]; g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); fn(w, h); g.restore(); };
  const smear = (x, y, r, a, c) => { const s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, `rgba(${c},${a})`); s.addColorStop(1, `rgba(${c},0)`); g.fillStyle = s; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
  at('panel', (w, h) => {
    g.fillStyle = '#2a2f32'; g.fillRect(0, 0, w, h); round(8, 8, w - 16, h - 16, 10, '#343a3d');
    round(w * 0.2 - 84, h * 0.27 - 46, 168, 92, 8, '#101313'); text('GENSET CONTROL', w * 0.2, 28, 20, '#cfd4d1'); text('ALARM', w * PANEL.lamp[0], h * 0.33, 19, '#cfd4d1', { weight: 600 });
    for (const [x, name, unit, top, k] of [[0.62, 'VOLTS', 'V', 500, 0.8], [0.85, 'AMPS', 'A', 120, 0.22]]) {
      const cx = w * x, cy = h * 0.27; round(cx - 62, cy - 62, 124, 124, 8, '#0f1213'); round(cx - 55, cy - 55, 110, 110, 6, '#dfe2db');
      for (let i = 0; i <= 10; i++) { const a = PI * (1.15 + 0.7 * i / 10), r = i % 5 ? 56 : 50; line('#16191a', i % 5 ? 2 : 3.5, [cx + cos(a) * r, cy + 34 + sin(a) * r], [cx + cos(a) * 64, cy + 34 + sin(a) * 64]); if (!(i % 5)) text(String(top * i / 10), cx + cos(a) * 38, cy + 36 + sin(a) * 38, 13, '#16191a', { weight: 600 }); }
      const a = PI * (1.15 + 0.7 * k); line('#b3261a', 3, [cx, cy + 34], [cx + cos(a) * 56, cy + 34 + sin(a) * 56]); disc(cx, cy + 34, 6, '#16191a'); text(unit, cx, cy + 14, 20, '#16191a'); text(name, cx, cy + 46, 12, '#16191a', { weight: 600 });
    }
    line('#5b6669', 2, [20, h * 0.5], [w - 20, h * 0.5]);
    ['START', 'STOP', 'TEST', 'LIGHT'].forEach((t, i) => text(t, w * (PANEL.buttons[0] + i * 0.1), h * 0.82, 20, '#cfd4d1', { weight: 600, wide: 60 }));
    disc(w * PANEL.key[0], h * PANEL.key[1], 32, '#23282a'); for (const [t, x, y] of [['OFF', -46, -22], ['ON', 0, -44], ['RUN', 48, -22]]) text(t, w * PANEL.key[0] + x, h * PANEL.key[1] + y, 17, '#cfd4d1', { weight: 600 });
    disc(w * PANEL.stop[0], h * PANEL.stop[1], 52, YELLOW); text('EMERGENCY STOP', w * PANEL.stop[0], h * 0.9, 19, YELLOW, { wide: 150 }); text('RATOS POWER', w * 0.3, h * 0.94, 17, '#8d9799', { weight: 600 });
    for (let i = 0; i < 26; i++) smear(rnd() * w, rnd() * h, rnd.of(12, 70), rnd.of(0.05, 0.16), '96,82,58'); for (let i = 0; i < 12; i++) { const x = rnd() * w, y = rnd() * h, a = rnd() * 7, l = rnd.of(10, 60); line('rgba(190,192,188,0.3)', rnd.of(0.8, 2), [x, y], [x + cos(a) * l, y + sin(a) * l]); }
  });
  at('screen', (w, h) => { g.fillStyle = '#7fae5f'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 4) { g.fillStyle = 'rgba(20,40,16,0.12)'; g.fillRect(0, y, w, 2); } text('400 V', 14, 32, 42, '#16240f', { align: 'left' }); text('50 Hz', w - 14, 32, 42, '#16240f', { align: 'right' }); text('FUEL 13 %', 14, 72, 34, '#16240f', { align: 'left', weight: 600 }); text('CHECK TENANTS', 14, 103, 27, '#16240f', { align: 'left', weight: 600 }); });
  const triangle = fn => (w, h) => { round(2, 2, w - 4, h - 4, 10, YELLOW); g.beginPath(); g.lineJoin = 'round'; g.moveTo(w / 2, 17); g.lineTo(w - 16, h - 22); g.lineTo(16, h - 22); g.closePath(); g.fillStyle = '#e8b51c'; g.fill(); g.strokeStyle = INK; g.lineWidth = 9; g.stroke(); fn(); };
  at('shock', triangle(() => { g.beginPath(); for (const [x, y] of [[70, 38], [50, 72], [63, 72], [54, 100], [80, 62], [66, 62], [76, 38]]) g.lineTo(x, y); g.fillStyle = INK; g.fill(); }));
  at('hot', triangle(() => { for (const x of [48, 64, 80]) line(INK, 5, [x, 90], [x - 5, 80], [x + 5, 70], [x, x === 64 ? 52 : 62]); }));
  at('plate', (w, h) => { round(3, 3, w - 6, h - 6, 6, '#b9bdb8'); round(3, 3, w - 6, 32, 6, '#22282a'); text('RATOS POWER', w / 2, 20, 24, '#d5d8d2'); [['TYPE', 'RP 60 D'], ['POWER', '60 kVA / 48 kW'], ['NOISE', '97 dB. THEY HEAR IT']].forEach(([a, b], i) => { const y = 54 + i * 27; text(a, 14, y, 19, '#22282a', { align: 'left', weight: 600 }); text(b, 98, y, 21, '#22282a', { align: 'left', wide: 146 }); g.fillStyle = '#6b7374'; g.fillRect(10, y + 13, w - 20, 1.5); }); for (const x of [12, w - 12]) for (const y of [20, h - 10]) disc(x, y, 4, '#6f7779'); });
  at('diesel', (w, h) => { round(3, 3, w - 6, h - 6, 8, '#d8d6cb'); text('DIESEL', w / 2, 38, 54, '#a3170f'); text('NOT COFFEE', w / 2, 80, 28, INK, { weight: 600 }); });
  at('name', (w, h) => { text('RATOS', w / 2, 82, 150, '#1a1d1f', { wide: 480 }); g.fillStyle = '#1a1d1f'; g.fillRect(24, 150, w - 48, 8); text('POWER 60', w / 2, 204, 76, '#1a1d1f', { wide: 460 }); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 40; i++) { const x = rnd() * w, y = rnd() * h, a = rnd() * 7, l = rnd.of(6, 50); line('rgba(0,0,0,0.8)', rnd.of(1, 4), [x, y], [x + cos(a) * l, y + sin(a) * l]); } g.globalCompositeOperation = 'source-over'; });
  at('soot', w => { for (let i = 0; i < 20; i++) smear(w / 2 + rnd.of(-26, 26), w / 2 + rnd.of(-26, 26), rnd.of(40, 98), 0.13, '12,11,10'); });
  at('oil', (w, h) => { for (const [x, y, r] of [[110, 120, 60], [150, 140, 50], [80, 150, 34], [190, 90, 18], [60, 70, 12], [205, 180, 14]]) { g.beginPath(); for (let i = 0; i < 40; i++) { const a = i / 40 * 2 * PI, q = r * (1 + 0.12 * sin(a * 3 + x) + 0.07 * sin(a * 7 + y)); g.lineTo(x + cos(a) * q * 1.15, y + sin(a) * q); } g.closePath(); g.fillStyle = 'rgba(12,10,8,0.82)'; g.fill(); } smear(w / 2, h / 2, 120, 0.4, '20,17,13'); });
  at('worn', (w, h) => {
    for (let i = 0; i < 60; i++) smear(rnd() * w, rnd() * h, rnd.of(14, 80), rnd.of(0.06, 0.2), '58,50,38');
    for (let i = 0; i < 9; i++) { const x = rnd() * w, y = rnd() * h, r = rnd.of(14, 44); g.beginPath(); g.ellipse(x, y, r * 0.7, r, 0, 0, 7); g.strokeStyle = 'rgba(52,44,32,0.35)'; g.lineWidth = rnd.of(1.5, 4); g.stroke(); smear(x, y, r, 0.16, '52,44,32'); }
    for (let i = 0; i < 26; i++) { const x = rnd() < 0.6 ? (rnd() < 0.5 ? rnd() * 10 : w - rnd() * 10) : rnd() * w, y = rnd() * h, r = rnd.of(2, 7); disc(x, y, r * 1.4, 'rgba(120,62,28,0.6)'); disc(x, y, r, '#54301d'); }
    for (let i = 0; i < 40; i++) { const x = rnd() * w, y = rnd() * h, a = rnd() * 7, l = rnd.of(8, 60); line('rgba(196,196,188,0.45)', rnd.of(0.7, 1.8), [x, y], [x + cos(a) * l * 0.55, y + sin(a) * l]); }
  });
  // Rain ran over it for months: dirt from below, streaks from above, rust where the paint is off
  at('dirt', (w, h) => {
    const s = g.createLinearGradient(0, h, 0, h * 0.4); s.addColorStop(0, 'rgba(70,58,40,0.8)'); s.addColorStop(1, 'rgba(70,58,40,0)'); g.fillStyle = s; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) smear(rnd() * w, h * (1 - 0.5 * rnd() ** 1.5), rnd.of(14, 60), rnd.of(0.06, 0.22), '66,54,38');
    for (let i = 0; i < 46; i++) { const x = rnd() * w, y = rnd() < 0.6 ? 0 : rnd() * h * 0.5, l = rnd.of(50, 290), q = rnd.of(2, 9), c = rnd() < 0.4 ? '96,48,20' : '38,32,24', v = g.createLinearGradient(0, y, 0, y + l); v.addColorStop(0, `rgba(${c},${rnd.of(0.25, 0.55)})`); v.addColorStop(1, `rgba(${c},0)`); g.fillStyle = v; g.fillRect(x, y, q, l); }
    for (let i = 0; i < 34; i++) { const x = rnd() * w, y = rnd() < 0.5 ? rnd.of(0, 14) : rnd.of(0.6, 1) * h, r = rnd.of(3, 12); for (const [k, c] of [[1.35, 'rgba(120,62,28,0.75)'], [1, '#54301d']]) { g.beginPath(); for (let j = 0; j < 9; j++) { const q = r * k * (0.65 + 0.35 * sin(j * 2.3 + i)); g.lineTo(x + cos(j * 0.7) * q * 1.4, y + sin(j * 0.7) * q); } g.closePath(); g.fillStyle = c; g.fill(); } }
    for (let i = 0; i < 26; i++) { const x = rnd() * w, y = rnd() * h, a = rnd.of(-0.4, 0.4), l = rnd.of(14, 110); line('rgba(196,196,188,0.5)', rnd.of(0.8, 2.4), [x, y], [x + cos(a) * l, y + sin(a) * l]); }
  });
});
