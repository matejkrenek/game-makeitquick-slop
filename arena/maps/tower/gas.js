// The cage with bottles of gas: gas(kit, rnd) draws it as large as PIECES.gas in plan.js, its doors look along z. Bullets go through the wire and meet the frame and the bottles
import * as THREE from 'three';
import { soft } from '../../../duel/maps/large/kit.js';
import { corners, ring, rod, sweep } from '../shapes.js';
import { dirty } from './mixer.js';
import { PIECES } from './plan.js';
import { cyl } from './site.js';
import { print, turned, wrapped } from './small.js';

const { PI, cos, floor, max, sin } = Math, [[W, H, D]] = PIECES.gas, V = p => new THREE.Vector3(...p), BRASS = '#b3924c', ZINC = '#9da5a7', BLACK = '#1d2022', FRAME = '#7f888b';
const POST = 0.045, FLOOR = 0.115;   // m: how thick the tubes are, how high the bottles stand

// ---- Bottles, around y, they look along z ----
// Its valve: a stem of brass with an outlet to the side and a wheel
function valve(kit, rnd, y, wheel) {
  kit.put('iron', turned([[0.016, 0], [0.016, 0.012], [0.0125, 0.016], [0.0125, 0.05], [0.009, 0.054], [0.0065, 0.056], [0.0065, 0.068], [0, 0.068]], 10, 0.1), [0, y, 0], { tint: BRASS });
  cyl(kit, 'iron', 0.0095, 0.03, [0, y + 0.032, 0.02], { lie: 'z', seg: 8, tint: BRASS }); cyl(kit, 'iron', 0.0125, 0.012, [0, y + 0.032, 0.036], { lie: 'z', seg: 6, tint: '#c2a45e' }); cyl(kit, 'dark', 0.006, 0.001, [0, y + 0.032, 0.0426], { lie: 'z', seg: 8 });
  kit.put('plastic', new THREE.TorusGeometry(0.026, 0.0052, 5, 16).rotateX(PI / 2), [0, y + 0.068, 0], { tint: wheel }); const a = rnd() * 3; for (const t of [a, a + PI / 2]) kit.box('plastic', 0.05, 0.006, 0.007, [0, y + 0.065, 0], { tint: wheel, edge: 0, turn: t }); cyl(kit, 'plastic', 0.009, 0.01, [0, y + 0.069, 0], { seg: 8, tint: wheel });
}
// A tall one. top = the colour of its shoulder says what is in it
const KINDS = { oxygen: ['#4a5a63', '#c9ccc6', 'feeds'], acetylene: ['#6b2a20', '#8a3324', 'burns'], argon: ['#4a5a63', '#2f6b46', 'calm'], nitrogen: ['#565d60', '#1f2224', 'calm'] };
function tall(kit, rnd, kind, { capped = rnd() < 0.5 } = {}) {
  const [body, top, sign] = KINDS[kind], seed = rnd.of(1, 40), h = rnd.of(1.13, 1.2), r = 0.112, r2 = () => r;
  const wall = [[0, 0.012], [r - 0.02, 0.008], [r - 0.012, 0], [r - 0.004, 0.002], [r, 0.014], [r, h - 0.19]], shoulder = [[r, h - 0.19], [r, h - 0.13], [r * 0.965, h - 0.095], [r * 0.86, h - 0.06], [r * 0.68, h - 0.03], [r * 0.45, h - 0.01], [0.034, h], [0.03, h + 0.004]];
  kit.put('painted', dirty(turned(wall, 22, 0.085, 0.9), body, seed, (x, y) => 0.02 + 0.2 * soft(0.08, 0, y), 0.75), [0, 0, 0], { hit: 'metal' }); kit.put('painted', dirty(turned(shoulder, 22, 0.05, 0.9), top, seed + 3, () => 0.03, 0.6), [0, 0, 0], { hit: 'metal' });
  // Rings of rubber that keep it from ringing, the thread its cap sits on
  if (rnd() < 0.4) for (const y of [0.3, 0.86]) kit.put('rubber', new THREE.TorusGeometry(r + 0.002, 0.006, 5, 22).rotateX(PI / 2), [0, y, 0], { tint: BLACK });
  cyl(kit, 'iron', 0.033, 0.026, [0, h + 0.013, 0], { seg: 14, tint: ZINC }); for (const y of [0.006, 0.013, 0.02]) kit.put('iron', new THREE.TorusGeometry(0.033, 0.0016, 3, 14).rotateX(PI / 2), [0, h + y, 0], { tint: '#7d8587' });
  if (capped) { kit.put('painted', dirty(turned([[0.041, 0], [0.043, 0.004], [0.043, 0.03], [0.04, 0.036], [0.04, 0.095], [0.034, 0.118], [0.02, 0.13], [0.012, 0.131], [0.012, 0.128]], 16, 0.05), top, seed + 7, () => 0.05, 0.9), [0, h + 0.006, 0], { hit: 'metal' }); for (const s of [-1, 1]) { kit.put('dark', new THREE.CircleGeometry(0.0125, 12).scale(0.8, 1.5, 1), [s * 0.0405, h + 0.074, 0], { turn: s * PI / 2 }); } }
  else valve(kit, rnd, h + 0.024, rnd.pick(['#23282a', '#a3261a', '#2f5f86']));
  wrapped(kit, 'bottle', r2, 0.1, 1.35, h - 0.45, h - 0.3); wrapped(kit, sign, r2, 0.1, 0.95, h - 0.29, h - 0.29 + 0.105);
}
// A short fat one of propane with a collar around its valve
function propane(kit, rnd, tint = rnd.pick(['#b8481e', '#a3301f', '#c2662a'])) {
  const seed = rnd.of(1, 40), r = 0.128, h = 0.47;
  kit.put('painted', dirty(turned([[0, 0.05], [r * 0.7, 0.045], [r * 0.93, 0.07], [r, 0.11], [r, 0.255], [r + 0.0025, 0.258], [r + 0.0025, 0.268], [r, 0.271], [r, h - 0.1], [r * 0.95, h - 0.06], [r * 0.78, h - 0.025], [r * 0.45, h - 0.004], [0.025, h]], 24, 0.06, 0.9), tint, seed, () => 0.05, 0.6), [0, 0, 0], { hit: 'metal' });
  kit.put('painted', dirty(turned([[r * 0.8, 0.055], [r * 0.86, 0.004], [r * 0.9, 0], [r * 0.93, 0.004], [r * 0.86, 0.06]], 22, 0.05), tint, seed + 2, () => 0.12, 1), [0, 0, 0]);
  // The collar: a band bent around, open in front, with two holes for hands
  const R = 0.082, bow = Array.from({ length: 19 }, (_, i) => { const a = 0.75 + (2 * PI - 1.5) * i / 18; return V([sin(a) * R, h + 0.055, cos(a) * R]); }); kit.put('painted', dirty(sweep(bow, corners(0.004, 0.14, 0.0015, 1), { up: [0, 1, 0] }), tint, seed + 4, () => 0.05, 0.7), [0, 0, 0]); kit.put('painted', sweep(bow.map(p => V([p.x, p.y + 0.07, p.z])), ring(0.0058, 6)), [0, 0, 0], { tint });
  for (const s of [-1, 1]) kit.box('dark', 0.0055, 0.03, 0.07, [s * R, h + 0.074, 0], { edge: 0 });
  valve(kit, rnd, h - 0.002, BLACK); const wall = () => r; wrapped(kit, 'burns', wall, -0.42, 0.8, 0.13, 0.232); wrapped(kit, 'bottle', wall, 0.45, 0.85, 0.13, 0.24);
}
// What welders screw on: two dials and the start of a hose
function regulator(kit, y) {
  kit.within([0, y + 0.032, 0.075], 0, () => {
    cyl(kit, 'iron', 0.017, 0.045, [0, 0, 0], { lie: 'z', seg: 12, tint: BRASS }); cyl(kit, 'iron', 0.0215, 0.034, [0, 0, 0.034], { lie: 'z', seg: 14, tint: '#a8322a' });
    for (const [s, tint] of [[-1, '#dcdcd4'], [1, '#dcdcd4']]) kit.within([s * 0.034, 0.034, 0.006], [0, s * 0.18, 0], () => { cyl(kit, 'iron', 0.024, 0.018, [0, 0, 0], { lie: 'z', seg: 16, tint: BRASS }); cyl(kit, 'plastic', 0.021, 0.0012, [0, 0, 0.0096], { lie: 'z', seg: 16, tint }); kit.box('plastic', 0.0022, 0.017, 0.001, [0, 0, 0.0106], { tint: '#a3261a', edge: 0, turn: [0, 0, s * 0.9] }); for (let i = 0; i < 7; i++) { const a = -2.2 + i * 0.73; kit.box('plastic', 0.0016, 0.004, 0.0008, [sin(a) * 0.0165, cos(a) * 0.0165 - 0.002, 0.0104], { tint: BLACK, edge: 0 }); } });
  });
}

// ---- The cage ----
// A piece of square tube between two corners, along one of the axes
const tube = (kit, a, b, w = POST, o = {}) => { const lo = a.map((v, i) => Math.min(v, b[i])), hi = a.map((v, i) => max(v, b[i])), s = lo.map((v, i) => hi[i] - v || w); kit.box('iron', s[0], s[1], s[2], [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2 - s[1] / 2, (lo[2] + hi[2]) / 2], { tint: FRAME, edge: 0.004, hit: 'metal', ...o }); };
// Welded wire w x h around its middle, it faces z
const upright = new THREE.CylinderGeometry(1, 1, 1, 4, 1, true), across = upright.clone().rotateZ(PI / 2), WIRE = 0.0022;
function mesh(kit, w, h, step = 0.062) { const nx = Math.round(w / step), ny = Math.round(h / (step * 1.6)); for (let i = 1; i < nx; i++) kit.put('iron', upright, [-w / 2 + i * w / nx, 0, 0.002], { scale: [WIRE, h, WIRE], tint: ZINC }); for (let i = 1; i < ny; i++) kit.put('iron', across, [0, -h / 2 + i * h / ny, -0.002], { scale: [w, WIRE, WIRE], tint: ZINC }); }
export function gas(kit, rnd) {
  const x = W / 2 - POST / 2, z = D / 2 - 0.05, top = H - POST / 2;
  // The floor: feet for a forklift, a plate with drops pressed into it
  for (const s of [-1, 1]) { kit.box('iron', 0.1, 0.085, D - 0.08, [s * 0.38, 0, 0], { tint: '#565e61', edge: 0.006, hit: 'metal' }); kit.box('dark', 0.076, 0.06, 0.001, [s * 0.38, 0.012, D / 2 - 0.0395], { edge: 0 }); kit.box('dark', 0.076, 0.06, 0.001, [s * 0.38, 0.012, -D / 2 + 0.0395], { edge: 0 }); }
  kit.put('iron', dirty(new THREE.BoxGeometry(W - 0.01, 0.02, D - 0.07, 14, 1, 9), '#737b7e', 7, () => 0.28, 0.9), [0, FLOOR - 0.012, 0], { hit: 'metal' });
  const drop = new THREE.CylinderGeometry(0.004, 0.009, 0.0022, 6).scale(1.9, 1, 0.55); for (let i = 0; i < 19; i++) for (let j = 0; j < 3; j++) kit.put('iron', drop, [(i - 9) * 0.06, FLOOR - 0.001, z - 0.02 - j * 0.045], { turn: (i + j) % 2 ? PI / 4 : -PI / 4, tint: '#8f979a' });
  // The frame, welded: a bead where tubes meet
  for (const a of [-1, 1]) for (const b of [-1, 1]) { tube(kit, [a * x, 0, b * z], [a * x, H, b * z]); kit.box('iron', 0.075, 0.006, 0.075, [a * (x - 0.008), 0, b * (z - 0.0)], { tint: FRAME, edge: 0 }); for (const y of [FLOOR + 0.02, top - 0.028]) { kit.put('iron', new THREE.SphereGeometry(0.009, 6, 4), [a * (x - 0.024), y, b * (z + 0.012)], { tint: '#5a4a3c', scale: [0.7, 1.2, 1] }); } }
  for (const b of [-1, 1]) { tube(kit, [-x, top, b * z], [x, top, b * z]); tube(kit, [-x, FLOOR - 0.012, b * z], [x, FLOOR - 0.012, b * z]); } for (const a of [-1, 1]) { tube(kit, [a * x, top, -z], [a * x, top, z]); tube(kit, [a * x, FLOOR - 0.012, -z], [a * x, FLOOR - 0.012, z]); tube(kit, [a * x, 0.9, -z], [a * x, 0.9, z], 0.03); }
  tube(kit, [-x, 0.9, -z], [x, 0.9, -z], 0.03);
  // A roof of sheet with folds, it keeps the rain off
  kit.put('painted', dirty(new THREE.BoxGeometry(W + 0.004, 0.003, D - 0.05, 12, 1, 8), '#7d868a', 9, () => 0.3, 0.8), [0, H - 0.004, 0], { hit: 'metal' }); for (let i = 0; i < 7; i++) kit.put('painted', sweep([[0, H - 0.001, -D / 2 + 0.03], [0, H - 0.001, D / 2 - 0.03]].map(V), [[-0.022, 0], [-0.012, 0.012], [0.012, 0.012], [0.022, 0]].reverse()), [(i - 3) * 0.17, 0, 0], { tint: '#879094' });
  const low = FLOOR + 0.012, mid = (low + top) / 2, high = top - low - POST / 2;
  kit.within([0, mid, -z], 0, () => mesh(kit, W - 0.09, high)); for (const a of [-1, 1]) kit.within([a * x, mid, 0], PI / 2, () => mesh(kit, D - 0.14, high));
  // Two doors on hinges, a bolt between them with a lock on it
  for (const s of [-1, 1]) kit.within([s * (W / 4 - 0.022), mid, z + 0.004], 0, () => {
    const w = W / 2 - 0.054, h = high - 0.02; for (const q of [-1, 1]) { tube(kit, [q * (w / 2 - 0.0125), -h / 2, 0], [q * (w / 2 - 0.0125), h / 2, 0], 0.025, { tint: '#8c9598' }); tube(kit, [-w / 2 + 0.025, q * (h / 2 - 0.0125), 0], [w / 2 - 0.025, q * (h / 2 - 0.0125), 0], 0.025, { tint: '#8c9598' }); }
    mesh(kit, w - 0.04, h - 0.04); for (const y of [-h * 0.36, h * 0.36]) { cyl(kit, 'iron', 0.0095, 0.075, [s * (w / 2 + 0.006), y, 0.018], { seg: 10, tint: '#5f676a' }); cyl(kit, 'iron', 0.0065, 0.09, [s * (w / 2 + 0.006), y, 0.018], { seg: 8, tint: ZINC }); kit.box('iron', 0.034, 0.05, 0.005, [s * (w / 2 - 0.014), y - 0.025, 0.0145], { tint: '#6b7376', edge: 0.001 }); }
  });
  const y = 0.93, f = z + 0.026; rod(kit, [[-0.17, y, f], [0.075, y, f]], 0.0075, { name: 'chrome', tint: ZINC, seg: 8 }); rod(kit, [[-0.13, y, f], [-0.13, y - 0.055, f + 0.012]], 0.0055, { name: 'chrome', tint: ZINC, seg: 6 });
  for (const q of [-0.1, -0.045, 0.045]) kit.put('iron', new THREE.BoxGeometry(0.016, 0.034, 0.024), [q, y, f - 0.002], { tint: '#6b7376' });
  kit.within([0.062, y - 0.012, f + 0.009], [0, 0.25, 0.08], () => { kit.put('chrome', new THREE.TorusGeometry(0.012, 0.0032, 6, 10, PI), [0, -0.012, 0], { tint: '#c6cbcb' }); for (const s of [-1, 1]) cyl(kit, 'chrome', 0.0032, 0.014, [s * 0.012, -0.019, 0], { seg: 6, tint: '#c6cbcb' }); kit.box('iron', 0.042, 0.036, 0.017, [0, -0.06, 0], { tint: BRASS, edge: 0.003 }); cyl(kit, 'dark', 0.0032, 0.001, [0, -0.043, 0.009], { lie: 'z', seg: 8 }); });
  // Signs, wired on
  kit.within([-0.285, 1.33, z + 0.02], [0, 0, rnd.of(-0.03, 0.03)], () => { kit.box('painted', 0.36, 0.24, 0.002, [0, -0.12, 0], { tint: '#b5b7b0', edge: 0 }); print(kit, 'cage', 0.352, 0.2347, [0, 0, 0.002]); for (const a of [-1, 1]) for (const b of [-1, 1]) kit.put('chrome', new THREE.TorusGeometry(0.006, 0.0012, 4, 8), [a * 0.168, b * 0.108, 0.002], { tint: ZINC }); });
  kit.within([0.3, 1.36, z + 0.02], [0, 0, rnd.of(-0.05, 0.05)], () => print(kit, 'burns', 0.24, 0.24, [0, 0, 0])); kit.within([0, 1.3, -z - 0.012], PI, () => print(kit, 'cage', 0.36, 0.24, [0, 0, 0]));
  kit.within([0.36, 0.86, z + 0.024], [0, 0, 0.16], () => print(kit, 'tag', 0.062, 0.093, [0, -0.04, 0]));
  // Tall ones behind and at one side, propane before them. One place is empty
  const kinds = Object.keys(KINDS), side = rnd.pick([-1, 1]), gap = floor(rnd() * 4);
  for (let i = 0; i < 4; i++) if (i !== gap) kit.within([(i - 1.5) * 0.262, FLOOR, -0.18 + rnd.of(-0.01, 0.01)], rnd.of(-0.5, 0.5), () => tall(kit, rnd, rnd.pick(kinds)));
  kit.within([side * 0.4, FLOOR, 0.14], rnd.of(-0.2, 0.2), () => tall(kit, rnd, rnd.pick(['oxygen', 'argon']), { capped: false }));
  for (const i of [0, 1]) kit.within([side * (0.1 - i * 0.29), FLOOR, 0.135], rnd.of(-0.6, 0.6), () => propane(kit, rnd));
  if (rnd() < 0.6) kit.within([side * -0.19, FLOOR + 0.61, 0.13], [0, rnd.of(-0.4, 0.4), 0], () => propane(kit, rnd));
  // A chain before the tall ones
  const links = 34, link = new THREE.TorusGeometry(0.0095, 0.0022, 4, 8).scale(1.45, 1, 1); for (let i = 0; i < links; i++) { const u = i / (links - 1) * 2 - 1; kit.put('iron', link, [u * (x - 0.03), FLOOR + 0.93 - 0.075 * (1 - u * u), -0.045], { turn: [i % 2 ? PI / 2 : 0, 0, u * 0.14], tint: ZINC }); }
}
