// Boxes with tools that stand about on the building site. BOXES[name](kit, rnd): the middle of its bottom is at 0, its front looks along z, tools that somebody left on the ground lie before it.
// toolbox(kit, rnd) draws the next one: all of them have their turn before one comes again on the same floor. Hammers, saws and spanners are the ones of the board in the hospital, handTool()
import * as THREE from 'three';
import { upright } from '../../../duel/maps/large/kit.js';
import { handTool } from '../hospital-fine.js';
import { mark } from '../hospital-surfaces.js';
import { corners, mould, rod, sweep, tub, tyre } from '../shapes.js';
import { bar } from '../things.js';
import { board } from './signs.js';

const { PI, sin, cos, atan2, hypot, floor } = Math, BLACK = '#1b1d1f', ZINC = '#b4babc', DULL = '#8d9598', YELLOW = '#d39a16', GRIPS = ['#a3261a', '#c79a22', '#2f5f8a', '#2f6b46', '#26292b'], PAINTS = ['#8f1f16', '#2b5488', '#a8571a', '#3d5a44'];
const V = p => new THREE.Vector3(...p), cyl = (kit, name, r, long, at, { lie = '', seg = 12, ...o } = {}) => { const g = new THREE.CylinderGeometry(r, r, long, seg); kit.put(name, lie === 'x' ? g.rotateZ(PI / 2) : lie === 'z' ? g.rotateX(PI / 2) : g, at, o); };
const turned = (kit, name, profile, at, { seg = 10, ...o } = {}) => kit.put(name, upright(profile, seg, 0.001), at, o);
// A sheet with round corners: on a front that looks along z, `lie` = flat on its back
const plate = (kit, name, w, h, d, at, { r = 0.006, cut = 0.0012, n = 2, holes = [], ...o } = {}) => kit.put(name, mould(w, h, d, { r, soft: cut, n, holes }), at, o);
// A tub of sheet `thick` with a rolled rim, `beads` = heights of ribs pressed into it
const sheet = (h, { thick = 0.003, rim = 0.003, beads = [], low = 0.004 } = {}) => [[low, 0], [0, low], ...beads.flatMap(y => [[0, y - 0.007], [0.0035, y - 0.003], [0.0035, y + 0.003], [0, y + 0.007]]), [0, h - 0.008], [-rim, h - 0.006], [-rim, h - 0.001], [-rim + 0.001, h], [thick, h], [thick, thick + 0.001, 0.5]];
// A strip of metal between two points of a side that looks along x, with a rivet at each end
const link = (kit, x, [y0, z0], [y1, z1]) => { plate(kit, 'steel', hypot(y1 - y0, z1 - z0) + 0.016, 0.015, 0.003, [x, (y0 + y1) / 2, (z0 + z1) / 2], { r: 0.007, cut: 0.0005, tint: ZINC, turn: [0, PI / 2, atan2(y1 - y0, z0 - z1)] }); for (const [y, z] of [[y0, z0], [y1, z1]]) cyl(kit, 'chrome', 0.0042, 0.009, [x, y, z], { lie: 'x', seg: 8, tint: DULL }); };
// A bar one carries it by, bent over [-w / 2, w / 2], with a soft grip in its middle
function grip(kit, w, high, at, turn = 0, { r = 0.005, tint = BLACK, thick = 0.0125 } = {}) {
  kit.within(at, turn, () => {
    rod(kit, [[-w / 2, 0, 0], [-w / 2 + 0.012, high, 0], [w / 2 - 0.012, high, 0], [w / 2, 0, 0]], r, { name: 'chrome', tint: ZINC, seg: 8, r: 0.025 });
    kit.put('rubber', sweep(Array.from({ length: 12 }, (_, i) => V([(i / 11 - 0.5) * (w - 0.075), high, 0])), corners(thick * 2, thick * 1.7, thick * 0.7, 2), { size: i => i === 0 || i === 11 ? 0.82 : i % 2 ? 1 : 0.9 }), [0, 0, 0], { tint });
    for (const s of [-1, 1]) cyl(kit, 'steel', 0.0095, 0.012, [s * w / 2, 0.002, 0], { lie: 'x', seg: 10, tint: DULL });
  });
}
// A clasp on a front: plate, lever, the wire that holds the lid. open = it hangs down
function clasp(kit, x, y, z, { name = 'chrome', tint = ZINC, w = 0.034, h = 0.05, open = false } = {}) {
  kit.within([x, y, z], 0, () => {
    plate(kit, 'steel', w * 0.86, h * 0.7, 0.003, [0, -h * 0.25, 0.0015], { r: 0.003, tint: DULL }); for (const s of [-1, 1]) cyl(kit, 'chrome', 0.0024, 0.002, [s * w * 0.28, -h * 0.5, 0.0035], { lie: 'z', seg: 6, tint: BLACK });
    cyl(kit, 'chrome', 0.004, w, [0, -h * 0.12, 0.006], { lie: 'x', seg: 8, tint: DULL });
    kit.within([0, -h * 0.12, 0.006], [open ? 2.75 : 0.04, 0, 0], () => { plate(kit, name, w, h, 0.005, [0, h * 0.32, 0.004], { r: 0.005, cut: 0.0015, tint }); plate(kit, name, w * 0.8, 0.006, 0.011, [0, h * 0.8, 0.005], { r: 0.002, tint }); });
    if (!open) { rod(kit, [[-w * 0.36, 0, 0.004], [-w * 0.36, h * 0.92, 0.003], [w * 0.36, h * 0.92, 0.003], [w * 0.36, 0, 0.004]], 0.0017, { name: 'chrome', tint: DULL, seg: 5, r: 0.006, n: 2 }); plate(kit, 'steel', w * 0.95, 0.01, 0.007, [0, h * 0.95, 0.001], { r: 0.003, tint: DULL }); }
  });
}
// Dirt that lies on a sheet, [w, d] large
const dirty = (kit, rnd, w, h, at, turn = 0, what = 'dirt') => kit.put('grime', mark(new THREE.PlaneGeometry(w, h), what), at, { uv: 'own', turn });

// ---- Tools ----
// One of the board, flat on the ground or on `y`. Its handle points to where it is turned
const lay = (kit, rnd, name, x, z, turn = 0, y = 0) => kit.within([x, y - 0.0175, z], [-PI / 2, turn, 0], () => handTool(kit, rnd, name));
function driver(kit, rnd, at, turn, { long = 0.1, tint = rnd.pick(GRIPS), k = 1 } = {}) {
  kit.within(at, turn, () => {
    turned(kit, 'plastic', [[0, 0], [0, 0.008 * k], [0.004, 0.0125 * k], [0.03, 0.014 * k], [0.058, 0.0125 * k], [0.072, 0.009 * k], [0.082, 0.0105 * k], [0.092, 0.0065 * k], [0.092, 0]], [0, 0, 0], { tint, seg: 8 }); turned(kit, 'rubber', [[0.018, 0.0144 * k], [0.02, 0.0151 * k], [0.048, 0.0146 * k], [0.05, 0.013 * k]], [0, 0, 0], { tint: BLACK, seg: 8 });
    cyl(kit, 'chrome', 0.0031 * k, long, [0, 0.092 + long / 2, 0], { seg: 7, tint: ZINC }); kit.box('chrome', 0.0075 * k, 0.012, 0.0022, [0, 0.09 + long, 0], { edge: 0, tint: DULL });
  });
}
const flatDriver = (kit, rnd, x, z, turn, y = 0, o) => driver(kit, rnd, [x, y + 0.0145, z], [PI / 2, turn, 0], o);
// A tape measure, its end a little out
function tape(kit, at, turn, out = 0.05) {
  kit.within(at, turn, () => {
    plate(kit, 'plastic', 0.074, 0.07, 0.036, [0, 0.035, 0], { r: 0.022, cut: 0.005, n: 5, tint: YELLOW }); plate(kit, 'rubber', 0.078, 0.02, 0.031, [0, 0.0102, 0], { r: 0.006, cut: 0.003, tint: BLACK });
    for (const s of [-1, 1]) { cyl(kit, 'chrome', 0.021, 0.0015, [0, 0.038, s * 0.018], { lie: 'z', seg: 20, tint: ZINC }); cyl(kit, 'plastic', 0.016, 0.0022, [0, 0.038, s * 0.0181], { lie: 'z', seg: 16, tint: BLACK }); }
    kit.box('trim', out, 0.0008, 0.022, [0.036 + out / 2, 0.006, 0], { edge: 0, tint: '#d8b21e' }); kit.box('chrome', 0.0015, 0.013, 0.018, [0.036 + out, -0.002 + 0.004, 0], { edge: 0, tint: ZINC }); plate(kit, 'rubber', 0.018, 0.012, 0.016, [0.022, 0.071, 0], { r: 0.003, tint: BLACK });
  });
}
// A level, `long` m, on its side or upright in a bag
function level(kit, long, at, turn, tint = '#c79a22') {
  kit.within(at, turn, () => {
    for (const y of [0.0045, 0.0475]) kit.box('painted', long, 0.009, 0.022, [0, y - 0.0045, 0], { tint, edge: 0.0015 }); kit.box('painted', long - 0.01, 0.035, 0.007, [0, 0.009, 0], { tint, edge: 0 });
    for (const s of [-1, 1]) plate(kit, 'rubber', 0.014, 0.055, 0.026, [s * long / 2, 0.026, 0], { r: 0.005, cut: 0.002, tint: BLACK });
    for (const [x, lie] of [[0, 'x'], [-long * 0.36, ''], [long * 0.36, '']]) { plate(kit, 'plastic', 0.046, 0.03, 0.013, [x, 0.0265, 0], { r: 0.005, tint: BLACK }); cyl(kit, 'glass', 0.0062, 0.03, [x, 0.0265, 0.0045], { lie, seg: 10, tint: '#a8cf3a' }); if (lie) for (const q of [-0.006, 0.006]) cyl(kit, 'dark', 0.0065, 0.001, [x + q, 0.0265, 0.0045], { lie, seg: 10 }); }
  });
}
// A cordless drill that stands on its battery and looks along x
function drill(kit, at, turn, tint = '#2c6f73') {
  kit.within(at, turn, () => {
    const lathe = (name, list, o) => kit.put(name, upright(list, 16, 0.001).rotateZ(-PI / 2), [0, 0.185, 0], o);
    lathe('plastic', [[-0.085, 0], [-0.085, 0.018], [-0.078, 0.027], [-0.03, 0.031], [0.02, 0.031], [0.03, 0.028], [0.03, 0]], { tint }); lathe('plastic', [[0.028, 0.0245], [0.032, 0.0265], [0.05, 0.0265], [0.055, 0.0235], [0.055, 0]], { tint: BLACK }); lathe('chrome', [[0.053, 0.019], [0.058, 0.0215], [0.082, 0.02], [0.1, 0.009], [0.1, 0]], { tint: '#3a3f42' }); cyl(kit, 'chrome', 0.003, 0.07, [0.13, 0.185, 0], { lie: 'x', seg: 6, tint: ZINC });
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) kit.box('dark', 0.003, 0.018, 0.003, [-0.07 + i * 0.0075, 0.177, s * 0.0285], { edge: 0 });
    // The hand holds it here
    kit.put('plastic', sweep([[-0.018, 0.165, 0], [-0.026, 0.12, 0], [-0.034, 0.08, 0], [-0.034, 0.055, 0]].map(V), corners(0.031, 0.046, 0.013, 3), { up: [1, 0, 0], size: i => [1.05, 0.94, 0.96, 1.15][i] }), [0, 0, 0], { tint }); kit.put('rubber', sweep([[-0.034, 0.155, 0], [-0.042, 0.115, 0], [-0.049, 0.075, 0]].map(V), corners(0.024, 0.022, 0.009, 3), { up: [1, 0, 0] }), [0, 0, 0], { tint: BLACK });
    plate(kit, 'plastic', 0.012, 0.03, 0.013, [0.007, 0.142, 0], { r: 0.004, tint: '#a3261a', turn: [0, 0, -0.15] }); plate(kit, 'plastic', 0.105, 0.022, 0.066, [-0.025, 0.05, 0], { r: 0.008, cut: 0.004, tint }); plate(kit, 'plastic', 0.112, 0.036, 0.07, [-0.022, 0.0195, 0], { r: 0.008, cut: 0.005, tint: BLACK }); kit.box('plastic', 0.004, 0.011, 0.03, [0.034, 0.014, 0], { tint: '#a3261a', edge: 0 });
  });
}
// Screws, nuts and washers in a heap w x d
function screws(kit, rnd, n, w, d, [x, y, z]) {
  for (let i = 0; i < n; i++) {
    const at = [x + rnd.of(-w, w) / 2, y + rnd.of(0.003, 0.009), z + rnd.of(-d, d) / 2], turn = [rnd.of(-0.25, 0.25), rnd() * 6, 0], tint = rnd.pick([ZINC, '#c9b476', DULL]);
    if (i % 4 === 3) kit.put('chrome', new THREE.CylinderGeometry(0.0062, 0.0062, 0.005, 6), at, { turn, tint }); else kit.within(at, turn, () => { cyl(kit, 'chrome', 0.0019, 0.03, [0, 0, 0], { lie: 'x', seg: 4, tint }); cyl(kit, 'chrome', 0.0043, 0.0025, [-0.015, 0, 0], { lie: 'x', seg: 6, tint }); });
  }
}
// Sockets from the largest to the smallest, in a row on their rail
const sockets = (kit, n, [x, y, z], step = 0.026) => { kit.box('steel', n * step + 0.006, 0.004, 0.014, [x, y, z], { tint: DULL, edge: 0 }); for (let i = 0; i < n; i++) { const r = 0.0125 - i * 0.0011, at = [x + (i - (n - 1) / 2) * step, y + 0.003, z]; turned(kit, 'chrome', [[0, 0], [0, r * 0.88], [0.012, r * 0.88], [0.015, r], [0.028, r], [0.028, r * 0.68], [0.02, r * 0.66], [0.02, 0]], at, { seg: 10, tint: ZINC }); } };
// What somebody has left on the ground before the box
function left(kit, rnd, z = 0.36, names = ['hammer', 'pliers', 'spanner', 'wrench', 'hacksaw', 'tape', 'driver', 'level']) {
  const bag = [...names], next = () => bag.splice(floor(rnd() * bag.length), 1)[0];
  for (const x of rnd() < 0.5 ? [-0.2, 0.17] : [-0.24, 0.02, 0.25]) { const name = next(), at = z + rnd.of(-0.01, 0.07), turn = rnd.of(-0.5, 0.5) + PI / 2 * rnd.pick([0.6, -0.6]); if (name === 'tape') tape(kit, [x, 0, at], turn, rnd.of(0.03, 0.22)); else if (name === 'driver') { flatDriver(kit, rnd, x, at, turn); flatDriver(kit, rnd, x + 0.05, at + 0.03, turn + 0.4, 0, { long: 0.07 }); } else if (name === 'level') level(kit, 0.42, [x, 0.011, at + 0.05], [-PI / 2, turn * 0.3, 0]); else lay(kit, rnd, name, x, at, turn); }
  screws(kit, rnd, 6, 0.5, 0.16, [0, 0, z + 0.03]);
}

// ---- Boxes ----
// The old one of steel, shut: a lid like a roof, clasps, a lock
function steel(kit, rnd, { w = 0.5, d = 0.21, tint = rnd.pick(PAINTS), locked = true } = {}) {
  const h = 0.145, o = { tint, hit: 'metal' }, slope = atan2(0.052, 0.05);
  kit.put('steel', tub(w, d, 0.012, sheet(h, { beads: [0.034, 0.096] }), { n: 3 }), [0, 0.006, 0], o); for (const a of [-1, 1]) for (const b of [-1, 1]) cyl(kit, 'rubber', 0.012, 0.008, [a * (w / 2 - 0.03), 0.004, b * (d / 2 - 0.03)], { seg: 10, tint: BLACK });
  // The lid: its outline from the side, drawn along x
  const lid = [[d / 2 + 0.003, 0], [d / 2 + 0.003, 0.03], [d / 2 - 0.047, 0.082], [-d / 2 + 0.047, 0.082], [-d / 2 - 0.003, 0.03], [-d / 2 - 0.003, 0]], y = h + 0.0075, roof = (long, grow, o) => kit.put('steel', sweep([[-long / 2, 0, 0], [long / 2, 0, 0]].map(V), lid.map(([a, b]) => [a * (1 + grow / d * 2), b + (b ? grow : 0)])).toNonIndexed(), [0, y, 0], o);
  roof(w + 0.006, 0, o); for (const s of [-1, 1]) kit.within([s * (w / 2 - 0.008), 0, 0], 0, () => roof(0.014, 0.0022, o)); kit.box('dark', w + 0.002, 0.003, d + 0.002, [0, h + 0.005, 0], { edge: 0 });
  for (const s of [-1, 1]) plate(kit, 'steel', w * 0.72, 0.022, 0.004, [0, y + 0.057, s * (d / 2 - 0.0215)], { r: 0.01, cut: 0.0016, n: 3, tint, turn: [-s * (PI / 2 - slope), 0, 0] });
  // Hinge, corners with rivets, clasps
  for (let i = 0; i < 9; i++) cyl(kit, 'steel', 0.0042, (w - 0.06) / 9 - 0.002, [(i - 4) * (w - 0.06) / 9, y, -d / 2 - 0.004], { lie: 'x', seg: 7, tint: DULL });
  for (const a of [-1, 1]) for (const b of [-1, 1]) kit.within([a * (w / 2 + 0.0005), 0.028, b * (d / 2 + 0.0005)], 0, () => { plate(kit, 'steel', 0.034, 0.04, 0.0025, [-a * 0.016, 0, 0], { r: 0.004, tint: DULL }); plate(kit, 'steel', 0.034, 0.04, 0.0025, [0, 0, -b * 0.016], { r: 0.004, tint: DULL, turn: PI / 2 }); cyl(kit, 'chrome', 0.0035, 0.0045, [-a * 0.02, 0.006, 0], { lie: 'z', seg: 7, tint: ZINC }); cyl(kit, 'chrome', 0.0035, 0.0045, [0, 0.006, -b * 0.02], { lie: 'x', seg: 7, tint: ZINC }); });
  for (const x of [-w * 0.32, w * 0.32]) clasp(kit, x, h - 0.022, d / 2 + 0.001);
  kit.within([0, h - 0.01, d / 2 + 0.002], 0, () => {
    plate(kit, 'steel', 0.032, 0.075, 0.003, [0, 0.012, 0.0022], { r: 0.008, n: 3, tint: ZINC, holes: [[0, -0.02, 0.01, 0.02]] }); rod(kit, [[-0.0001, -0.0025, 0], [0, -0.0025, 0.015], [0, -0.0155, 0.015], [0, -0.0155, 0]], 0.0024, { name: 'chrome', tint: DULL, seg: 6, r: 0.007 });
    if (locked) kit.within([0, -0.022, 0.01], [0.06, 0.25, 0.08], () => { rod(kit, [[-0.0095, -0.022, 0], [-0.0095, 0.014, 0], [0.0095, 0.014, 0], [0.0095, -0.022, 0]], 0.0027, { name: 'chrome', tint: ZINC, seg: 7, r: 0.009 }); plate(kit, 'chrome', 0.034, 0.029, 0.014, [0, -0.034, 0], { r: 0.005, cut: 0.0025, n: 3, tint: '#b08d3c' }); cyl(kit, 'dark', 0.003, 0.001, [0, -0.038, 0.0073], { lie: 'z', seg: 8 }); });
  });
  for (const s of [-1, 1]) plate(kit, 'steel', 0.026, 0.024, 0.005, [s * 0.085, y + 0.09, 0], { r: 0.005, tint: DULL, turn: PI / 2 }); grip(kit, 0.17, 0.034, [0, y + 0.092, 0], [0.35, 0, 0]);
  // Stickers, a strip with a name, years of dirt
  const on = (x, fn) => kit.within([x, y + 0.057, d / 2 - 0.0185], [-(PI / 2 - slope), 0, 0], fn); on(w * 0.4, () => kit.put('boards', board(0.05, 0.05, rnd.pick(['hats', 'edge', 'days'])), [0, 0, 0.0005], { uv: 'own', turn: [0, 0, rnd.of(-0.2, 0.2)] })); if (w > 0.45) on(-w * 0.4, () => kit.put('boards', board(0.042, 0.042, rnd.pick(['gap', 'luxury'])), [0, 0, 0.0005], { uv: 'own', turn: [0, 0, rnd.of(-0.2, 0.2)] }));
  plate(kit, 'paper', 0.09, 0.022, 0.0008, [-w * 0.13, 0.066, d / 2 + 0.0006], { r: 0.001, cut: 0.0002, n: 1, tint: '#d8d2ba', turn: [0, 0, 0.03] }); for (let i = 0; i < 5; i++) kit.box('dark', rnd.of(0.006, 0.014), 0.0018, 0.0004, [-w * 0.13 - 0.032 + i * 0.016, 0.065 + rnd.of(-0.001, 0.001), d / 2 + 0.0012], { edge: 0 });
  dirty(kit, rnd, w * 0.9, 0.13, [0, 0.07, d / 2 + 0.0024], 0, 'run'); dirty(kit, rnd, w * 0.7, 0.11, [0.02, y + 0.083, 0], [-PI / 2, 0, 0], 'dirt2');
}
// The one of steel that opens like stairs to both sides, five trays
function trays(kit, rnd) {
  const tint = rnd.pick(PAINTS), W = 0.52, o = { tint, hit: 'metal' }, deep = 0.105, tray = (y, z, wide, h, beads = []) => kit.put('steel', tub(W, wide, 0.008, sheet(h, { thick: 0.0025, beads }), { n: 2 }), [0, y, z], o), wall = (x, y, z, wide, h) => kit.box('steel', 0.002, h, wide - 0.008, [x, y, z], { tint, edge: 0 });
  tray(0.006, 0, 0.215, 0.105, [0.05]); for (const a of [-1, 1]) for (const b of [-1, 1]) cyl(kit, 'rubber', 0.012, 0.008, [a * 0.22, 0.004, b * 0.08], { seg: 10, tint: BLACK });
  for (const s of [-1, 1]) {
    const middle = [0.128, s * 0.155], top = [0.198, s * 0.262]; tray(middle[0], middle[1], deep, 0.062); tray(top[0], top[1], deep, 0.062);
    for (const x of [-W / 2 - 0.0045, W / 2 + 0.0045]) { for (const q of [-0.034, 0.03]) link(kit, x, [0.085, q * 0.9 + s * 0.045], [middle[0] + 0.03, middle[1] + q]); for (const q of [-0.03, 0.034]) link(kit, x + Math.sign(x) * 0.0035, [middle[0] + 0.042, middle[1] + q], [top[0] + 0.03, top[1] + q]); }
    for (const x of [-0.13, 0, 0.13]) wall(x, top[0] + 0.004, top[1], deep, 0.045); wall(s * 0.09, middle[0] + 0.004, middle[1], deep, 0.045);
    grip(kit, 0.2, 0.05, [0, top[0] + 0.054, s * (0.262 + deep / 2 + 0.002)], [s * 1.75, 0, 0], { thick: 0.01 });
    // What lies in the trays
    const y = top[0] + 0.004, z = top[1]; screws(kit, rnd, 11, 0.1, 0.07, [-0.195, y, z]); screws(kit, rnd, 9, 0.1, 0.07, [0.065, y, z]); if (s > 0) { sockets(kit, 4, [-0.065, y, z - 0.022]); sockets(kit, 4, [-0.065, y, z + 0.02], 0.024); for (let i = 0; i < 7; i++) cyl(kit, 'chrome', 0.0022 + i * 0.0005, 0.075, [0.155 + i * 0.013, y + 0.005, z], { lie: 'z', seg: 6, tint: i % 2 ? '#6f7876' : '#b9a25a' }); } else { cyl(kit, 'plastic', 0.026, 0.02, [-0.065, y + 0.01, z], { seg: 16, tint: BLACK }); cyl(kit, 'dark', 0.014, 0.021, [-0.065, y + 0.0101, z], { seg: 12 }); screws(kit, rnd, 10, 0.1, 0.07, [0.195, y, z]); }
    const v = middle[0] + 0.004, q = middle[1]; for (let i = 0; i < 3; i++) flatDriver(kit, rnd, s * (0.245 - i * 0.004), q + (i - 1) * 0.029, -s * PI / 2 + rnd.of(-0.05, 0.05), v, { long: 0.04, k: 0.8, tint: GRIPS[(i + (s > 0 ? 0 : 2)) % 5] }); if (s > 0) lay(kit, rnd, 'pliers', -0.12, q, PI / 2, v); else { lay(kit, rnd, 'spanner', -0.035, q + 0.012, PI / 2 + 0.05, v); lay(kit, rnd, 'small', 0.02, q - 0.026, PI / 2, v); }
  }
  lay(kit, rnd, 'hammer', -0.12, 0.01, PI / 2 + 0.03, 0.03); lay(kit, rnd, 'wrench', 0.17, 0.035, -PI / 2 + 0.1, 0.035); tape(kit, [0.2, 0.012, -0.05], 0.3, 0.02); kit.put('cloth', new THREE.TorusGeometry(0.035, 0.018, 7, 14).rotateX(PI / 2).scale(1, 0.8, 1.3), [-0.18, 0.03, 0.03], { tint: '#77705c' }); dirty(kit, rnd, 0.5, 0.2, [0, 0.0106, 0], [-PI / 2, 0, 0]);
  dirty(kit, rnd, 0.46, 0.1, [0, 0.058, 0.1095], 0, 'run');
  left(kit, rnd, 0.42, ['pliers', 'spanner', 'tape', 'driver']);
}
// A large one of plastic, open: ribs, a tray that goes in on top, a drill
function plastic(kit, rnd) {
  const [w, d, h] = [0.56, 0.28, 0.2], tint = rnd.pick([YELLOW, '#b8411f', '#2f6a86']), black = { tint: BLACK, hit: 'metal' }, wall = [[0.02, 0], [0.012, 0.008], [0.004, h - 0.03], [0.004, h - 0.024], [-0.004, h - 0.02], [-0.004, h - 0.002], [-0.002, h], [0.012, h], [0.02, 0.012, 0.5]];
  kit.put('plastic', tub(w, d, 0.03, wall, { n: 4 }), [0, 0, 0], black);
  for (const s of [-1, 1]) { for (const x of [-0.23, -0.115, 0, 0.115, 0.23]) plate(kit, 'plastic', 0.02, h - 0.05, 0.012, [x, 0.084, s * (d / 2 - 0.006)], { r: 0.004, cut: 0.003, tint: BLACK, turn: [-s * 0.045, 0, 0] }); for (const z of [-0.07, 0.07]) plate(kit, 'plastic', 0.02, h - 0.05, 0.012, [s * (w / 2 - 0.006), 0.084, z], { r: 0.004, cut: 0.003, tint: BLACK, turn: PI / 2 }); plate(kit, 'plastic', 0.1, 0.024, 0.03, [s * (w / 2 + 0.006), 0.15, 0], { r: 0.008, cut: 0.004, n: 3, tint, turn: PI / 2 }); }
  plate(kit, 'plastic', 0.17, 0.05, 0.007, [0, 0.105, d / 2 + 0.002], { r: 0.008, cut: 0.002, n: 3, tint, turn: [-0.045, 0, 0] }); kit.put('boards', board(0.046, 0.046, 'hats'), [-0.055, 0.105, d / 2 + 0.0062], { uv: 'own', turn: [-0.045, 0, 0] }); for (const [y, l] of [[0.116, 0.085], [0.104, 0.085], [0.094, 0.05]]) kit.box('dark', l, 0.0045, 0.0008, [-0.02 + l / 2, y - 0.002, d / 2 + 0.0058], { edge: 0 });
  for (const x of [-0.19, 0.19]) clasp(kit, x, h - 0.018, d / 2 + 0.005, { name: 'plastic', tint, w: 0.056, h: 0.06, open: true });
  // The lid leans back, one looks into it
  kit.within([0, h + 0.004, -d / 2 - 0.008], [1.24, 0, 0], () => kit.within([0, -0.062, -d / 2], 0, () => {
    kit.put('plastic', tub(w + 0.012, d + 0.012, 0.032, [[0.022, 0], [0.01, 0.005], [0.004, 0.02], [0, 0.05], [0, 0.06], [0.002, 0.062], [0.012, 0.062], [0.018, 0.012, 0.55]], { n: 4 }), [0, 0, 0], black);
    for (const x of [-0.17, 0, 0.17]) kit.box('plastic', 0.006, 0.016, d - 0.05, [x, 0.012, 0], { tint: '#26292b', edge: 0 }); for (const z of [-0.06, 0.06]) kit.box('plastic', w - 0.06, 0.012, 0.006, [0, 0.012, z], { tint: '#26292b', edge: 0 });
    // Two shallow boxes for screws in its back, the handle
    for (const s of [-1, 1]) { plate(kit, 'plastic', 0.2, 0.19, 0.012, [s * 0.14, -0.003, -0.02], { r: 0.012, cut: 0.004, n: 3, tint, turn: [PI / 2, 0, 0] }); for (const x of [-0.05, 0.05]) for (const z of [-0.045, 0.045]) plate(kit, 'plastic', 0.082, 0.078, 0.003, [s * 0.14 + x, -0.01, -0.02 + z], { r: 0.006, tint: '#3a3f41', turn: [PI / 2, 0, 0] }); }
    kit.put('boards', board(0.09, 0.09, 'crew'), [0.085, 0.0145, 0], { uv: 'own', turn: [-PI / 2, 0, 0.04] }); level(kit, 0.44, [0, 0.03, -0.064], [-PI / 2, 0, 0], '#a3261a'); for (const x of [-0.12, 0.12]) plate(kit, 'rubber', 0.016, 0.075, 0.003, [x, 0.043, -0.0905], { r: 0.003, tint, turn: [-PI / 2, 0, 0] });
  }));
  for (const x of [-0.2, 0, 0.2]) cyl(kit, 'plastic', 0.008, 0.07, [x, h + 0.001, -d / 2 - 0.008], { lie: 'x', seg: 9, tint: BLACK });
  // Inside: the tray across one end, below it whatever there is
  kit.within([-0.1, 0.128, 0], [0, 0, 0.03], () => { kit.put('plastic', tub(0.3, 0.235, 0.02, [[0.008, 0], [0, 0.006], [0, 0.056], [-0.004, 0.058], [-0.004, 0.064], [0.004, 0.064], [0.006, 0.006, 0.7]], { n: 3 }), [0, 0, 0], { tint }); kit.box('plastic', 0.282, 0.05, 0.004, [0, 0.005, 0.02], { tint, edge: 0 }); kit.box('plastic', 0.004, 0.05, 0.09, [0.03, 0.005, 0.067], { tint, edge: 0 });
    for (let i = 0; i < 4; i++) flatDriver(kit, rnd, -0.13 + rnd.of(0, 0.02), -0.09 + i * 0.028, PI / 2 + rnd.of(-0.08, 0.08), 0.007 + (i % 2) * 0.004, { tint: GRIPS[i], long: 0.09 + i * 0.01 }); screws(kit, rnd, 14, 0.13, 0.065, [-0.06, 0.008, 0.066]); tape(kit, [0.085, 0.006, 0.068], 0.2, 0.004); });
  kit.within([0.165, 0.03, 0.01], 0, () => drill(kit, [0, 0, 0], [0, PI / 2 + 0.25, 0], '#2c6f73')); kit.box('dark', w - 0.05, 0.002, d - 0.05, [0, 0.0125, 0], { edge: 0 });
  dirty(kit, rnd, 0.5, 0.16, [0, 0.09, d / 2 + 0.0065], [-0.045, 0, 0], 'run');
  left(kit, rnd, 0.33);
}
// A bag of canvas with a bar over it, pockets all around and everything stands up in it
function bag(kit, rnd) {
  const [w, d, h] = [0.44, 0.24, 0.235], tint = rnd.pick(['#8a7447', '#4c5a48', '#39536b']), hide = '#6b4526', web = '#2a2723';
  kit.put('cloth', tub(w, d, 0.05, [[0.012, 0.02], [-0.002, 0.05], [-0.008, 0.11], [-0.002, 0.17], [0.008, h - 0.008], [0.007, h], [0.012, h + 0.003], [0.017, h - 0.002], [0.016, 0.15, 0.6], [0.02, 0.07, 0.3]], { n: 5 }), [0, 0, 0], { tint, hit: 'cloth' }); kit.put('rubber', tub(w + 0.006, d + 0.006, 0.052, [[0.014, 0], [0.004, 0.006], [0, 0.03], [0.001, 0.048], [0.008, 0.05]], { n: 5 }), [0, 0, 0], { tint: BLACK });
  kit.put('leather', tub(w + 0.002, d + 0.002, 0.05, [[0.007, h - 0.024], [0.0045, h - 0.022], [0.0045, h - 0.002], [0.009, h + 0.004]], { n: 5, band: true }), [0, 0, 0], { tint: hide });
  for (const s of [-1, 1]) kit.within([0, 0, 0], s > 0 ? 0 : PI, () => {
    for (const [i, x] of [-0.13, 0, 0.13].entries()) { const high = i === 1 ? 0.13 : 0.11, z = d / 2 + 0.013; plate(kit, 'cloth', 0.115, high, 0.026, [x, 0.05 + high / 2, z - 0.004], { r: 0.014, cut: 0.009, n: 4, tint }); plate(kit, 'leather', 0.112, 0.014, 0.028, [x, 0.046 + high, z - 0.004], { r: 0.005, cut: 0.003, tint: hide }); for (const q of [-1, 1]) cyl(kit, 'chrome', 0.004, 0.003, [x + q * 0.047, 0.046 + high, z + 0.011], { lie: 'z', seg: 9, tint: '#b99a4a' }); }
    for (const x of [-0.0655, 0.0655]) kit.box('leather', 0.018, 0.17, 0.004, [x, 0.045, d / 2 + 0.008], { tint: web, edge: 0 });
  });
  for (const s of [-1, 1]) { plate(kit, 'leather', 0.07, 0.13, 0.006, [s * (w / 2 + 0.005), 0.165, 0], { r: 0.012, cut: 0.002, n: 3, tint: hide, turn: PI / 2 }); for (const y of [0.115, 0.215]) for (const z of [-0.024, 0.024]) cyl(kit, 'chrome', 0.0045, 0.012, [s * (w / 2 + 0.004), y, z], { lie: 'x', seg: 9, tint: '#b99a4a' }); }
  rod(kit, [[-w / 2 - 0.012, 0.12, 0], [-w / 2 - 0.012, 0.35, 0], [w / 2 + 0.012, 0.35, 0], [w / 2 + 0.012, 0.12, 0]], 0.0085, { name: 'chrome', tint: ZINC, r: 0.045, seg: 10 }); kit.put('rubber', sweep(Array.from({ length: 13 }, (_, i) => V([(i - 6) * 0.017, 0.35, 0])), corners(0.031, 0.031, 0.013, 3), { size: i => i % 2 ? 1 : 0.9 }), [0, 0, 0], { tint: BLACK });
  kit.box('dark', w - 0.05, 0.004, d - 0.05, [0, 0.12, 0], { edge: 0 });
  // Handles and heads that look out of it
  const up = (name, x, y, z, lean, turn = 0) => kit.within([x, y, z], [lean, turn, 0], () => kit.within([0, 0, -0.03], 0, () => handTool(kit, rnd, name))), down = (name, x, y, z, lean, side = 0) => kit.within([x, y, z], [lean, 0, PI + side], () => kit.within([0, 0, -0.03], 0, () => handTool(kit, rnd, name)));
  up('hammer', -0.1, 0.4, -0.055, -0.1, 0.5); down('pliers', 0.1, 0.2, 0.06, 0.12, 0.1); down('pipes', 0.03, 0.06, -0.06, -0.1, -0.07); up('wrench', 0.16, 0.29, 0.03, 0.1, -0.5); level(kit, 0.36, [-0.165, 0.29, 0.04], [0.06, 0.2, PI / 2 + 0.06]);
  for (const [i, x] of [-0.155, -0.12, 0.115, 0.148].entries()) driver(kit, rnd, [x, 0.235 + (i % 2) * 0.012, d / 2 + 0.008], [PI - 0.06, 0, rnd.of(-0.08, 0.08)], { tint: GRIPS[(i * 2 + 1) % 5], k: 0.85, long: 0.05 }); for (const x of [-0.022, 0, 0.022]) bar(kit, 'wood', [x, 0.12, d / 2 + 0.01], [x + rnd.of(-0.01, 0.01), 0.215 + rnd.of(-0.01, 0.02), d / 2 + 0.014], 0.0042, { tint: x ? '#a3261a' : '#c79a22', seg: 6 });
  tape(kit, [0.05, 0.14, 0.02], [0, 0.4, 0.2], 0.002); kit.put('rubber', new THREE.TorusGeometry(0.05, 0.006, 6, 20), [-0.13, 0.12, -d / 2 - 0.028], { tint: '#c0561b' }); kit.put('rubber', new THREE.TorusGeometry(0.046, 0.006, 6, 20), [-0.128, 0.122, -d / 2 - 0.036], { tint: '#c0561b' });
  dirty(kit, rnd, 0.4, 0.16, [0, 0.12, d / 2 + 0.0225], 0, 'run');
  left(kit, rnd, 0.33, ['hacksaw', 'spanner', 'driver', 'tape', 'wrench']);
}
// Three boxes that click on each other, on wheels
function tower(kit, rnd) {
  const tint = rnd.pick([YELLOW, '#a3261a', '#2c6f73']), w = 0.54, box = (y, h, d, slim = 0) => kit.within([0, y, 0], 0, () => {
    const W = w - slim, lid = h * 0.72; kit.put('plastic', tub(W, d, 0.03, [[0.014, 0], [0.008, 0.006], [0.004, lid - 0.006], [0.009, lid - 0.004], [0.009, lid + 0.002], [0, lid + 0.004], [0, h - 0.014], [0.004, h - 0.005], [0.014, h]], { n: 4 }), [0, 0, 0], { tint: BLACK, hit: 'metal' });
    for (const s of [-1, 1]) for (const x of [-0.41, -0.14, 0.14, 0.41]) plate(kit, 'plastic', 0.03, lid - 0.03, 0.012, [x * W, lid / 2, s * (d / 2 - 0.006)], { r: 0.004, cut: 0.003, tint: '#26292b' });
    for (const x of [-0.27, 0.27]) clasp(kit, x * W, lid - 0.012, d / 2 + 0.001, { name: 'plastic', tint, w: 0.06, h: 0.052 });
    for (const x of [-0.36, 0, 0.36]) plate(kit, 'plastic', 0.1, d * 0.7, 0.008, [x * W, h + 0.001, 0], { r: 0.012, cut: 0.003, n: 3, tint: '#26292b', turn: [-PI / 2, 0, 0] });
    for (const s of [-1, 1]) { plate(kit, 'plastic', 0.12, 0.022, 0.026, [s * (W / 2 + 0.005), lid * 0.72, 0], { r: 0.007, cut: 0.004, n: 3, tint: '#26292b', turn: PI / 2 }); kit.box('dark', 0.003, 0.016, 0.09, [s * (W / 2 + 0.0015), lid * 0.72 - 0.03, 0], { edge: 0 }); }
  });
  box(0.045, 0.27, 0.34); box(0.319, 0.2, 0.33, 0.01); box(0.523, 0.12, 0.31, 0.02);
  // Hooks between them, wheels, the bar to pull it by
  for (const y of [0.317, 0.521]) for (const s of [-1, 1]) { plate(kit, 'plastic', 0.075, 0.062, 0.014, [s * (w / 2 + 0.002), y, 0.03], { r: 0.008, cut: 0.004, n: 3, tint, turn: PI / 2 }); cyl(kit, 'chrome', 0.004, 0.08, [s * (w / 2 + 0.006), y - 0.022, 0.03], { lie: 'z', seg: 7, tint: DULL }); }
  for (const s of [-1, 1]) { const at = [s * (w / 2 - 0.012), 0.09, -0.135]; kit.put('rubber', tyre(0.09, 0.044, 24), at, { tint: '#1a1b1c' }); cyl(kit, 'plastic', 0.056, 0.036, at, { lie: 'x', seg: 20, tint }); for (let i = 0; i < 6; i++) kit.put('plastic', new THREE.BoxGeometry(0.0385, 0.012, 0.09), at, { tint: '#26292b', turn: [i * PI / 6, 0, 0] }); cyl(kit, 'chrome', 0.014, 0.046, at, { lie: 'x', seg: 12, tint: ZINC }); plate(kit, 'plastic', 0.06, 0.045, 0.05, [s * 0.2, 0.0235, 0.12], { r: 0.008, cut: 0.004, tint: '#26292b' }); }
  const high = rnd() < 0.5 ? 0.98 : 0.72; rod(kit, [[-0.17, 0.1, -0.184], [-0.17, high, -0.184], [0.17, high, -0.184], [0.17, 0.1, -0.184]], 0.0105, { name: 'chrome', tint: ZINC, r: 0.05, seg: 10 }); for (const s of [-1, 1]) { rod(kit, [[s * 0.17, 0.06, -0.184], [s * 0.17, 0.52, -0.184]], 0.0145, { name: 'plastic', tint: BLACK, seg: 10 }); for (const y of [0.1, 0.5]) plate(kit, 'plastic', 0.055, 0.035, 0.05, [s * 0.17, y, -0.178], { r: 0.008, cut: 0.004, tint: '#26292b' }); }
  kit.put('rubber', sweep(Array.from({ length: 11 }, (_, i) => V([(i - 5) * 0.021, high, -0.184])), corners(0.034, 0.03, 0.013, 3), { size: i => i % 2 ? 1 : 0.92 }), [0, 0, 0], { tint: BLACK });
  // Names on the fronts, a sticker, something forgotten on top
  plate(kit, 'plastic', 0.13, 0.05, 0.005, [0, 0.16, 0.168], { r: 0.007, cut: 0.0015, n: 3, tint }); for (const [y, l] of [[0.17, 0.09], [0.158, 0.09], [0.147, 0.05]]) kit.box('dark', l, 0.005, 0.0008, [-0.045 + l / 2, y - 0.002, 0.1702], { edge: 0 }); kit.put('boards', board(0.075, 0.075, rnd.pick(['hats', 'gap', 'edge'])), [0, 0.4, 0.164], { uv: 'own', turn: [0, 0, rnd.of(-0.12, 0.12)] }); plate(kit, 'paper', 0.12, 0.028, 0.001, [0.0, 0.565, 0.153], { r: 0.001, cut: 0.0003, n: 1, tint: '#d8d2ba' }); for (let i = 0; i < 6; i++) kit.box('dark', rnd.of(0.008, 0.014), 0.0022, 0.0004, [-0.044 + i * 0.0175, 0.564 + rnd.of(-0.001, 0.001), 0.1537], { edge: 0 });
  const what = rnd(); if (what < 0.4) drill(kit, [-0.02, 0.6475, 0], [0, rnd.of(-0.6, 0.6), 0], '#a8571a'); else if (what < 0.75) { tape(kit, [0.12, 0.6475, 0.05], 2.6, 0.14); flatDriver(kit, rnd, -0.13, 0.02, 0.9, 0.6475); } else level(kit, 0.42, [0, 0.6475, 0.03], [0, 0.2, 0]);
  dirty(kit, rnd, 0.5, 0.25, [0, 0.17, 0.1755], 0, 'run'); dirty(kit, rnd, 0.48, 0.16, [0, 0.4, 0.17], 0, 'run');
  left(kit, rnd, 0.42, ['hammer', 'hacksaw', 'spanner', 'pliers']);
}
// A flat case with a drill in it, all its things have a bed in the foam
function drillCase(kit, rnd) {
  const [w, d, h] = [0.44, 0.34, 0.075], tint = rnd.pick(['#2c6f73', '#a8571a', '#2f5f8a']), shell = [[0.012, 0], [0.003, 0.008], [0, h - 0.016], [-0.005, h - 0.013], [-0.005, h - 0.001], [-0.003, h], [0.006, h], [0.008, h - 0.022, 0.8]], foam = '#33373a';
  const half = () => { kit.put('plastic', tub(w, d, 0.03, shell, { n: 4 }), [0, 0, 0], { tint, hit: 'metal' }); };
  half(); for (const s of [-1, 1]) { plate(kit, 'plastic', 0.05, 0.05, 0.012, [s * 0.14, h - 0.012, d / 2 + 0.008], { r: 0.006, cut: 0.003, tint: BLACK }); for (const x of [0.05, 0.1, 0.155, 0.2]) plate(kit, 'plastic', 0.012, h - 0.028, 0.008, [s * x, h / 2 - 0.006, d / 2 - 0.001], { r: 0.003, tint }); }
  kit.within([0, h * 0.62, d / 2 + 0.006], [PI / 2 - 0.15, 0, 0], () => { rod(kit, [[-0.07, 0, 0], [-0.07, 0.042, 0], [0.07, 0.042, 0], [0.07, 0, 0]], 0.009, { name: 'plastic', tint: BLACK, r: 0.02, seg: 9 }); });
  // The foam with places cut out: a dark one below each thing
  kit.box('rubber', w - 0.02, 0.006, d - 0.02, [0, h - 0.028, 0], { tint: foam, edge: 0.002 }); const bed = (x, z, a, b, turn = 0) => { plate(kit, 'dark', a, b, 0.002, [x, h - 0.0215, z], { r: Math.min(a, b) * 0.3, cut: 0.0004, n: 4, turn: [-PI / 2, turn, 0] }); }, y = h - 0.03;
  bed(-0.07, -0.055, 0.25, 0.09); bed(-0.095, 0.045, 0.09, 0.2); bed(0.135, -0.09, 0.13, 0.095); bed(0.06, 0.09, 0.17, 0.075); bed(0.18, 0.05, 0.05, 0.17);
  kit.within([-0.075, y + 0.03, 0.13], [-PI / 2, 0, 0], () => drill(kit, [0, 0, 0], 0, tint));
  // A second battery, bits in a holder, a charger's plug
  plate(kit, 'plastic', 0.105, 0.075, 0.045, [0.135, y + 0.02, -0.09], { r: 0.01, cut: 0.005, n: 3, tint: BLACK, turn: [-PI / 2, 0, 0] }); kit.box('chrome', 0.05, 0.002, 0.03, [0.135, y + 0.042, -0.09], { tint: '#b99a4a', edge: 0 }); for (let i = 0; i < 4; i++) kit.box('dark', 0.006, 0.0025, 0.03, [0.117 + i * 0.012, y + 0.042, -0.09], { edge: 0 });
  plate(kit, 'plastic', 0.15, 0.055, 0.016, [0.06, y + 0.012, 0.09], { r: 0.006, cut: 0.002, tint: '#a3261a', turn: [-PI / 2, 0, 0] }); for (let i = 0; i < 8; i++) if (rnd() < 0.85) cyl(kit, 'chrome', 0.003, 0.04, [-0.001 + i * 0.0175, y + 0.021, 0.09], { lie: 'z', seg: 6, tint: i % 3 ? ZINC : '#c9b476' }); for (let i = 0; i < 5; i++) cyl(kit, 'chrome', 0.0025 + i * 0.0007, 0.09 + i * 0.012, [0.162 + i * 0.009, y + 0.012, 0.05], { lie: 'z', seg: 6, tint: i % 2 ? '#6f7876' : ZINC });
  // The lid
  for (const x of [-0.15, 0.15]) cyl(kit, 'plastic', 0.008, 0.06, [x, h, -d / 2 - 0.009], { lie: 'x', seg: 9, tint: BLACK });
  kit.within([0, h + 0.002, -d / 2 - 0.01], [1.2, 0, 0], () => kit.within([0, -h, -d / 2 - 0.004], 0, () => { half(); plate(kit, 'rubber', w - 0.025, d - 0.025, 0.012, [0, h - 0.024, 0], { r: 0.025, cut: 0.004, n: 4, tint: foam, turn: [-PI / 2, 0, 0] }); for (let i = 0; i < 9; i++) kit.box('rubber', w - 0.06, 0.007, 0.014, [0, h - 0.0195, (i - 4) * 0.034], { tint: foam, edge: 0.003 }); plate(kit, 'plastic', 0.2, 0.07, 0.004, [0, 0.001, 0], { r: 0.01, tint: BLACK, turn: [PI / 2, 0, 0] }); kit.put('boards', board(0.1, 0.1, 'load'), [0.12, h - 0.0115, 0.04], { uv: 'own', turn: [-PI / 2, 0, 0.05] }); }));
  left(kit, rnd, 0.34, ['tape', 'level', 'hammer', 'driver']);
}
export { clasp, cyl, dirty, grip, plate, turned };
export const steelBox = steel;
export const BOXES = { steel(kit, rnd) { steel(kit, rnd); left(kit, rnd, 0.27); }, trays, plastic, bag, tower, case: drillCase };
const turns = new WeakMap();
export function toolbox(kit, rnd) {
  if (!turns.get(kit)?.length) turns.set(kit, Object.keys(BOXES).map(n => [rnd(), n]).sort((a, b) => a[0] - b[0]).map(q => q[1]));
  BOXES[turns.get(kit).pop()](kit, rnd);
}
