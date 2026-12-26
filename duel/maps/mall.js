// Map of the duel: a shopping mall by day, 34 x 22 m, made for chaining moves. An atrium under a glass roof, two shops on each side of it, over them a gallery with an escalator and railings to go over, a bridge across.
// Shop windows and railings are glass: a bullet breaks it, and so does who runs into it. It stays broken for the whole match.
// Where everything stands, how high it is and which moves go over it is in mall/plan.js, this file only draws it. Both halves are equal, turned around the middle, only colours and names on the shops say which one it is
import * as THREE from 'three';
import { createMotes, makeSurface, pace, rough, tiled } from 'engine';
import { photo } from './surfaces/photo.js';
import { blend, blurred, canvasTexture, chamfer, createKit, dice, lamp, many, sheltered, sky, soft, sunlight, upright } from './large/kit.js';
import { cells } from './large/build.js';
import { tree, twigs } from './large/trees.js';
import { APART, AREA, CORE, DECK, EDGE, EDGES, HALF, LINES, ROOF, SHOP, SPAWNS, START, STEP, SURFACES, TREAD, UP, X, Z } from './mall/plan.js';

const { PI, sin, cos, abs, min, max, floor } = Math;
const SUN = [0.34, 0.86, 0.3], LOW = UP - DECK, WEST = -9.2, EAST = 9;   // where the sun is, the ceiling under the gallery, both ends of the shops
const OAK = '#c9a273', STEEL = '#3c4144', STONE = '#e6ddcf', WHITE = '#f1eee8', ACCENT = ['#1d8c86', '#d2603a'], PALE = ['#a9d6d0', '#efc0a4'];
// Names over the shops, all of them made up. [words, colour behind them, colour, font]
const SIGNS = [
  ['MOTH & OAK', '#17322f', '#f4ead6', '500 84px Georgia, serif'], ['QUILLFOX BOOKS', '#f3e9d5', '#2a4a45', '600 78px Georgia, serif'],
  ['VANTERRO', '#d2603a', '#fff6ea', '700 92px "Barlow Condensed", "Arial Narrow", sans-serif'], ['TOYLARK', '#ffd24a', '#c0392b', '700 92px "Barlow Condensed", "Arial Narrow", sans-serif'],
  ['SLOP COFFEE', '#2b1b12', '#f0c98d', '700 88px "Barlow Condensed", "Arial Narrow", sans-serif'], ['HALE & PINE', '#eef2ee', '#27563f', '500 80px Georgia, serif'],
  ['OPTIK NORD', '#0f2740', '#dff0ff', '700 86px "Barlow Condensed", "Arial Narrow", sans-serif'], ['BLOOMERY', '#f7dfe2', '#8c2f4a', '500 82px Georgia, serif'],
  ['CASSETTE', '#1a1a1d', '#ff6a5a', '700 92px "Barlow Condensed", "Arial Narrow", sans-serif'], ['MINT BARBER', '#d9f1e6', '#124a3c', '700 86px "Barlow Condensed", "Arial Narrow", sans-serif'],
  ['RIVET & SEAM', '#20344f', '#f2d7a0', '500 78px Georgia, serif'], ['PEBBLE HOME', '#efe9df', '#4a4038', '600 82px "Barlow Condensed", "Arial Narrow", sans-serif'],
  ['SALE  -50 %', '#c9252b', '#ffffff', '700 88px "Barlow Condensed", "Arial Narrow", sans-serif'], ['PHOTO', '#fff3d6', '#1c1c1c', '700 92px "Barlow Condensed", "Arial Narrow", sans-serif'],
  ['FIZZ', '#1e6fd0', '#ffffff', 'italic 700 96px "Barlow Condensed", "Arial Narrow", sans-serif'], ['LEVEL 1', '#2c3033', '#f3f1ea', '600 84px "Barlow Condensed", "Arial Narrow", sans-serif']
];
const NAMES = SIGNS.map(([s]) => s.split(' ')[0]), UPSTAIRS = [['HALE', 'OPTIK', 'BLOOMERY', 'CASSETTE'], ['RIVET', 'MINT', 'PEBBLE', 'BLOOMERY']], BELOW = [['MOTH', 'QUILLFOX'], ['VANTERRO', 'TOYLARK']];
const both = list => list.flatMap(({ min: a, max: b, ...o }) => [{ ...o, min: a, max: b }, { ...o, min: b.map(v => -v), max: a.map(v => -v) }]);

export default {
  area: AREA, start: START, air: 21, spawns: SPAWNS, apart: APART, lines: LINES,
  light: [-7, 1.7, -3],
  show: { at: [-8.4, -0.9], yaw: 0.86, eye: [-10.6, 1.35, 1.2], look: [-8.5, 1.12, -0.42], fov: 40 },
  room: 'hall', ground: 'marble',
  floors: both([{ ground: 'wood', min: [WEST, -Z], max: [0, -SHOP] }, { ground: 'carpet', min: [0, -Z], max: [EAST, -SHOP] }]),
  look: { exposure: 1.0, bloom: 0.09, aoReach: [0.55, 0.02], air: { beams: 0.45, lamps: 0.25, thick: 0.0025, reach: 30, tint: '#fff2dd' } },
  surfaces: createMaterials, build
};

async function build(stage, base, m) {
  const rest = pace(), { scene } = stage, kit = createKit(stage, m, base, { quiet: ['terrazzo', 'parquet', 'carpet', 'sign', 'picture', 'pane', 'rail', 'glow', 'warm'] }), plants = [];
  kit.ground(2 * X + 2, 2 * Z + 2, 'concrete');
  const draw = async (list, side) => {
    for (const o of list) {
      const [w, h, d] = o.max.map((v, i) => v - o.min[i]), at = [(o.min[0] + o.max[0]) / 2, o.min[1], (o.min[2] + o.max[2]) / 2];
      kit.within([0, 0, 0], side * PI, () => DRAW[o.kind](kit, { ...o, w, h, d, at, side, plants }));
      await rest();
    }
  };
  for (const side of [0, 1]) await draw(HALF, side);
  await draw(CORE, 0);
  for (const { min: a, max: b } of EDGES) kit.solid(b[0] - a[0], b[1], b[2] - a[2], [(a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2], SURFACES.edge, { shot: false });
  for (const side of [0, 1]) for (const part of [floors, hull, upstairs, roof, inside, hung]) { kit.within([0, 0, 0], side * PI, () => part(kit, side)); await rest(); }
  await kit.finish();
  green(kit, scene, m, plants);

  // ---- Light: the sun through the roof, in the shops lamps
  const sun = sunlight(scene, '#ffeccd', 5.2, SUN, [X, Z], { high: ROOF + 1.2 });
  scene.add(new THREE.HemisphereLight('#e6efff', '#b8a48c', 0.95));
  scene.environmentIntensity = 0.75;
  for (const s of [-1, 1]) {
    lamp(scene, new THREE.Vector3(s * -4.8, 2.3, s * -9.2), '#ffd9a6', 13, 7); lamp(scene, new THREE.Vector3(s * 4.6, 2.3, s * -9.2), '#ffe6c4', 13, 7);
    lamp(scene, new THREE.Vector3(s * -2.3, 2.2, 0), '#ffc684', 6, 4.5);
  }
  scene.add(sky({ low: [0.62, 0.74, 0.88], high: [0.16, 0.34, 0.72], sun: [1.3, 1.15, 0.9], way: SUN, clouds: 0.45, cloud: [0.85, 0.87, 0.9] }));
  const motes = createMotes(scene, { sun, count: 450, box: [14, 6, 10], size: 0.005, color: [1, 0.94, 0.82], drift: [0.02, -0.01, 0.012], power: 1.1 });
  return { surround: kit.surround, update(dt) { motes.update(dt); } };
}

// ---- What the plan is made of, all of it as it stands in the first half. at = the middle of the bottom, w, h, d along x, y, z
const BROKEN = [0.55, 0.52, 0.47];   // inside of a wall, as light
const stop = (kit, { w, h, d, at, kind }, how) => kit.solid(w, h, d, at, SURFACES[kind], how);
const DRAW = {
  wall(kit, { w, h, d, at: [x, , z], side }) {
    kit.block('plaster', w, h, d, [x, 0, z], 'concrete', { edge: 0, tint: WHITE, breaks: { color: BROKEN, closed: [false, false, true, true, false, false] } });
    if (d > w) for (const s of [-1, 1]) kit.box('satin', 0.02, 0.12, d, [x + s * (w / 2 + 0.008), 0, z], { edge: 0, tint: ACCENT[side], breaks: { shred: true } });
  },
  pier(kit, { w, h, d, at: [x, , z] }) {
    kit.block('stone', w, h, d, [x, 0, z], 'concrete', { edge: 0.012, tint: STONE, breaks: { color: BROKEN, closed: [false, false, true, true, false, false] } });
    if (w > 1) kit.box('steel', w + 0.01, 0.08, d + 0.02, [x, 0, z], { edge: 0.004, tint: STEEL });
  },
  lintel(kit, o) { const { w, h, d, at } = o; kit.box('steel', w, h, d + 0.02, at, { edge: 0.006, tint: STEEL }); stop(kit, o); },
  // Did not close: slats that hang down to the hips, on rails
  shutter(kit, o) {
    const { w, h, d, at: [x, y, z] } = o, along = w > d, n = Math.round(h / 0.1), size = (l, hi, t) => along ? [l, hi, t] : [t, hi, l], long = max(w, d);
    stop(kit, o, { hollow: 0.0015 });
    for (let i = 0; i < n; i++) kit.box('steel', ...size(long - 0.06, 0.092, 0.05), [x, y + 0.05 + i * (h - 0.05) / n, z], { edge: 0.016, tint: '#b9bdbd' });
    kit.box('steel', ...size(long - 0.04, 0.07, 0.09), [x, y, z], { edge: 0.012, tint: '#d8a72a' });
    for (const s of [-1, 1]) kit.box('steel', ...size(0.06, LOW, 0.12), along ? [x + s * (long / 2 - 0.03), 0, z] : [x, 0, z + s * (long / 2 - 0.03)], { edge: 0.006, tint: STEEL });
  },
  shelf(kit, o) {
    const { w, h, d, at: [x, , z], side } = o, books = x > 0, back = z - d / 2, rnd = dice(70 + side * 9 + books), bays = Math.round(w / 1.2);
    stop(kit, o);
    kit.box('dark', w - 0.04, h - 0.04, 0.05, [x, 0, back + 0.03], { edge: 0 });
    for (let i = 0; i <= bays; i++) kit.box('oak', 0.04, h, d, [x - w / 2 + 0.02 + i * (w - 0.04) / bays, 0, z], { uv: 'grain', edge: 0.004, tint: OAK });
    const levels = 5, gap = (h - 0.1) / levels; for (let j = 0; j <= levels; j++) kit.box('oak', w, 0.03, d - 0.01, [x, 0.06 + j * gap, z], { uv: 'grain', edge: 0.004, tint: OAK });
    for (let j = 0; j < levels; j++) for (let i = 0; i < bays; i++) {
      const y = 0.09 + j * gap, x0 = x - w / 2 + 0.06 + i * (w - 0.04) / bays, x1 = x0 + (w - 0.04) / bays - 0.08;
      if (!books) goods[side](kit, rnd, x0, x1, y, z, gap - 0.06); else goods[side + 2](kit, rnd, x0, x1, y, z, gap - 0.06);
    }
  },
  table(kit, o) {
    const { w, h, d, at: [x, , z], side } = o, rnd = dice(31 + side);
    stop(kit, o);
    kit.box('oak', w, 0.05, d, [x, h - 0.07, z], { uv: 'grain', tint: OAK }); kit.box('oak', w - 0.06, 0.04, d - 0.06, [x, 0.12, z], { uv: 'grain', tint: OAK });
    for (const s of [-1, 1]) for (const t of [-1, 1]) kit.box('steel', 0.05, h - 0.06, 0.05, [x + s * (w / 2 - 0.05), 0, z + t * (d / 2 - 0.05)], { tint: STEEL, edge: 0.005 });
    kit.box('dark', w - 0.24, h - 0.24, d - 0.2, [x, 0.14, z], { edge: 0 });
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) kit.box('cloth', 0.2, 0.075, 0.3, [x + s * (w / 2 - 0.13), 0.16 + j * 0.08, z - d / 2 + 0.28 + i * 0.38], { edge: 0.022, tint: rnd.pick(TONES[side]) });
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) kit.box('cloth', 0.34, 0.028, 0.32, [x + s * 0.21, h - 0.02, z - d / 2 + 0.24 + i * 0.4], { edge: 0.01, tint: rnd.pick(TONES[side]), turn: rnd.of(-0.05, 0.05) });
  },
  seat(kit, o) { const { w, h, d, at: [x, , z], side } = o; stop(kit, o); kit.box('oak', w - 0.1, 0.12, d - 0.1, [x, 0, z], { uv: 'grain', tint: '#8c6a48' }); for (let i = 0; i < 2; i++) kit.box('cloth', w, h - 0.12, d / 2 - 0.01, [x, 0.12, z + (i - 0.5) * d / 2], { edge: 0.05, tint: ACCENT[side] }); },
  till(kit, o) {
    const { w, h, d, at: [x, , z], side } = o; stop(kit, o);
    slats(kit, x, 0, z, w - 0.06, h - 0.05, d - 0.06, OAK); kit.box('stone', w + 0.04, 0.05, d + 0.04, [x, h - 0.05, z], { edge: 0.01, tint: WHITE });
    kit.box('dark', 0.05, 0.22, 0.34, [x + 0.12, h + 0.05, z - 0.55], { turn: [0, 0.2, 0.18] }); kit.box('steel', 0.05, 0.08, 0.05, [x + 0.12, h, z - 0.55], { tint: STEEL, edge: 0 }); kit.box('cloth', 0.24, 0.02, 0.32, [x, h, z + 0.4], { tint: PALE[side], edge: 0 });
  },
  deck(kit, o) {
    const { w, h, d, at: [x, y, z], side } = o; stop(kit, o);
    kit.box('white', w, h - 0.02, d - 0.05, [x, y, z - 0.02], { edge: 0 }); kit.box('tile', w, 0.02, d, [x, y + h - 0.02, z], { edge: 0 });
    fascia(kit, w, [x, y, z + d / 2], 0, side);
    for (let i = 0; i < 9; i++) downlight(kit, x - w / 2 + (i + 0.5) * w / 9, y, z);
    // The open end of it: a stripe on the floor and a tape somebody tore down
    kit.box('tape', 0.14, 0.004, d - 0.1, [EAST - 0.1, y + h, z], { edge: 0 }); fascia(kit, d, [EAST, y, z], PI / 2, side);
    for (const s of [-1, 1]) { kit.box('steel', 0.05, 1, 0.05, [EAST - 0.05, UP, z + s * (d / 2 - 0.12)], { tint: '#d8a72a', edge: 0.005 }); }
    kit.box('tape', 0.012, 0.07, 1.1, [EAST - 0.05, UP + 0.42, z - d / 2 + 0.52], { edge: 0, turn: [0.75, 0, 0] });
  },
  slab(kit, o) {
    const { w, h, d, at: [x, y, z], side } = o; stop(kit, o);
    kit.box('white', w, h, d, [x, y, z], { edge: 0 });
    // Rails with spots
    for (const u of [-9.85, -8.5]) { kit.box('dark', w - 0.8, 0.035, 0.04, [x, y - 0.035, u], { edge: 0 }); for (let i = 0; i < 12; i++) { const v = x - w / 2 + 0.9 + i * (w - 1.8) / 11, t = u < -9 ? -0.7 : 0.7; kit.put('dark', new THREE.CylinderGeometry(0.045, 0.045, 0.14, 12), [v, y - 0.12, u + sin(t) * 0.03], { turn: [-t, 0, 0] }); kit.put('warm', new THREE.CircleGeometry(0.036, 12).rotateX(PI / 2), [v, y - 0.12 - cos(t) * 0.072, u + sin(t) * 0.085], { turn: [-t, 0, 0], uv: 'own' }); } }
  },
  upper(kit, o) { const { w, h, d, at } = o; kit.block('plaster', w, h, d, at, 'concrete', { edge: 0, tint: WHITE, breaks: { color: BROKEN, closed: [false, false, true, true, false, true] } }); },
  bridge(kit, o) {
    const { w, h, d, at: [x, y, z] } = o; stop(kit, o);
    kit.box('white', w - 0.05, h - 0.02, d, [x, y, z], { edge: 0 }); kit.box('tile', w, 0.02, d, [x, y + h - 0.02, z], { edge: 0 });
    for (const s of [0, 1]) kit.within([0, 0, 0], s * PI, () => { fascia(kit, d, [w / 2, y, 0], PI / 2, s); for (const v of [-3.6, -2]) downlight(kit, 0, y, v); });
  },
  // Pillar under the bridge with the bar of a coffee shop
  core(kit, o) {
    const { w, h, d, at: [x, y, z] } = o; stop(kit, o); slats(kit, x, y, z, w - 0.06, h, d - 0.06, '#7a5636');
    for (const s of [0, 1]) kit.within([0, 0, 0], s * PI, () => {
      kit.box('dark', 0.05, 0.86, 1.72, [-w / 2 - 0.01, 1.62, 0], { edge: 0.008 }); kit.put('menu', new THREE.PlaneGeometry(1.64, 0.78), [-w / 2 - 0.04, 2.05, 0], { turn: -PI / 2, uv: 'own' });
      kit.box('oak', 0.22, 0.035, 1.7, [-w / 2 - 0.08, 1.2, 0], { uv: 'grain', tint: OAK }); const rnd = dice(8 + s); for (let i = 0; i < 13; i++) kit.put('china', upright([[0, 0.022], [0.07, 0.036], [0.072, 0.032], [0.01, 0.02], [0.01, 0]], 14, 0.002), [-w / 2 - 0.09, 1.235, -0.76 + i * 0.126], { tint: rnd.pick(['#f6f1e8', '#e8d7c0', '#2c4a46', '#c2603f']) });
      kit.put('sign', signOf('SLOP', 1.7, 0.3), [0, 2.5, -d / 2 - 0.012], { turn: PI, uv: 'own' });
    });
  },
  rail(kit, o) { const { w, h, d, at } = o; kit.box('steel', w, h, d, at, { edge: 0.014, tint: '#c4c8c8' }); stop(kit, o); },
  glass(kit, { w, h, d, at: [x, y, z], of }) {
    const along = w > d, long = max(w, d), size = (l, hi, t) => along ? [l, hi, t] : [t, hi, l], put = u => along ? [x + u, 0, z] : [x, 0, z + u];
    kit.pane(of === 'rail' ? 'rail' : 'pane', w, h, d, [x, y, z]);
    if (of === 'rail') { for (const u of [-0.42, 0.42]) { const [a, , b] = put(u); kit.box('steel', ...size(0.07, 0.09, 0.05), [a, UP, b], { edge: 0.006, tint: '#9da3a3' }); } return; }
    for (const s of [-1, 1]) { const [a, , b] = put(s * (long / 2 - 0.02)); kit.box('steel', ...size(0.04, h, 0.07), [a, 0, b], { edge: 0.005, tint: STEEL }); }
    kit.box('steel', ...size(long, 0.035, 0.08), [x, 0, z], { edge: 0.005, tint: STEEL });
  },
  tub(kit, o) {
    const { w, h, d, at: [x, y, z], plants, tree: grows } = o; stop(kit, o);
    kit.box('stone', w, h - 0.05, d, [x, y, z], { edge: 0.02, tint: '#d9cfc0' }); for (const s of [-1, 1]) { kit.box('oak', 0.16, 0.05, d, [x + s * (w / 2 - 0.08), y + h - 0.05, z], { uv: 'grain', tint: OAK }); kit.box('oak', w - 0.32, 0.05, 0.12, [x, y + h - 0.05, z + s * (d / 2 - 0.06)], { uv: 'grain', tint: OAK }); }
    kit.box('soil', w - 0.3, 0.03, d - 0.22, [x, y + h - 0.06, z], { edge: 0 });
    const n = Math.round(w * d * 11); for (let i = 0; i < n; i++) plants.push([kit.place(x + (kit.rnd() - 0.5) * (w - 0.42), y + h - 0.05, z + (kit.rnd() - 0.5) * (d - 0.34)), grows ? 0.3 : 0.36]);
  },
  tree(kit, { h, at: [x, y, z], w, side }) {
    kit.solid(w, h, w, [x, y, z], 'wood');
    kit.within([x, y - 0.05, z], side * 2, () => tree(kit, { names: { bark: 'bark', leaves: 'leaves' }, high: 5.5, thick: 0.085, from: 0.5, wide: 1.25, n: 130, size: 0.7, tints: ['#5f8f45', '#7ba653', '#4c7a3c', '#8cb35e'], seed: 5 + side, boughs: 6, bark: '#cbb79c' }));
    kit.hide(1.7, 2, 1.7, [x, 3.6, z]);
  },
  bench(kit, o) { const { w, h, d, at: [x, y, z] } = o; stop(kit, o); for (let i = 0; i < 5; i++) kit.box('oak', w, 0.045, d / 5 - 0.02, [x, y + h - 0.045, z - d / 2 + (i + 0.5) * d / 5], { uv: 'grain', tint: OAK }); for (const s of [-1, 1]) kit.box('stone', 0.18, h - 0.045, d - 0.08, [x + s * (w / 2 - 0.25), y, z], { tint: STONE }); },
  escalator(kit, o) {
    const { w, h, d, at: [x, , z] } = o, x0 = x - w / 2, mid = x0 + TREAD / 2;
    for (const wall of stop(kit, o).walls) wall.stair = true;
    kit.box('grooves', TREAD, 0.03, d, [mid, h - 0.03, z], { edge: 0 }); kit.box('grooves', 0.03, STEP, d, [x0 + 0.016, h - STEP, z], { edge: 0 });
    kit.box('satin', 0.025, 0.004, d, [x0 + 0.014, h, z], { edge: 0, tint: '#e0b02c' }); for (const s of [-1, 1]) kit.box('satin', TREAD, 0.004, 0.03, [mid, h, z + s * (d / 2 - 0.015)], { edge: 0, tint: '#e0b02c' });
  },
  // Both sides of the escalator, each one shape
  side(kit, o) {
    const { h, w, d, at: [x, y, z], n, side } = o, x0 = x - w / 2, x1 = WEST, T = d;
    kit.solid(w, h, d, [x, y, z], 'metal', { shot: false });
    if (n) return;
    const slab = (points, thick, off = 0) => { const s = new THREE.Shape(); points.forEach(([a, b], i) => i ? s.lineTo(a, b) : s.moveTo(a, b)); return new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false }).translate(0, 0, -thick / 2 + off); };
    kit.put('satin', slab([[x0 - 0.45, 0], [x1, 0], [x1, UP + 0.12], [x0 - 0.1, 0.24], [x0 - 0.45, 0.24]], T), [0, 0, z], { tint: '#dfe2e0' });
    kit.put('smoke', slab([[x0 - 0.4, 0.24], [x0 - 0.1, 0.24], [x1, UP + 0.12], [x1, UP + 1], [x0 - 0.05, 1.06], [x0 - 0.4, 1.0]], 0.05), [0, 0, z], { tint: '#8fa3a0' });
    kit.shape(slab([[x0 - 0.45, 0], [x1, 0], [x1, UP + 1], [x0 - 0.05, 1.08], [x0 - 0.45, 1.02]], T), [0, 0, z], 'metal', 0, { hollow: 0.002 });
    const rail = new THREE.CatmullRomCurve3([[x0 - 0.36, 0.5], [x0 - 0.47, 0.78], [x0 - 0.36, 1.03], [x0, 1.1], [x0 + 0.5, 1.36], [(x0 + x1) / 2, (1.08 + UP + 1.02) / 2 + 0.01], [x1 - 0.3, UP + 0.86], [x1, UP + 1.03]].map(([a, b]) => new THREE.Vector3(a, b, 0)));
    kit.put('rubber', new THREE.TubeGeometry(rail, 40, 0.042, 9).scale(1, 1, 0.9), [0, 0, z]);
    kit.box('glow', 0.9, 0.012, 0.01, [x0 + 0.25, 0.1, z + (z > -6.5 ? 1 : -1) * (T / 2 + 0.004)], { edge: 0, uv: 'own' });
    if (z > -6.5) kit.box('satin', x1 - x0 - 0.8, 0.05, 0.012, [(x0 + x1) / 2 + 0.3, 0.12, z + T / 2 + 0.005], { edge: 0, tint: ACCENT[side] });
  },
  column(kit, { w, h, d, at: [x, , z] }) { kit.block('stone', w, h, d, [x, 0, z], 'concrete', { edge: 0.03, tint: STONE, breaks: { color: BROKEN, closed: [false, false, true, true, false, false] } }); kit.box('steel', w + 0.05, 0.14, d + 0.05, [x, 0, z], { edge: 0.01, tint: STEEL }); kit.box('steel', w + 0.05, 0.05, d + 0.05, [x, h - 0.05, z], { edge: 0.006, tint: STEEL }); },
  // Cases for phones, in rows
  stand(kit, o) {
    const { w, h, d, at: [x, , z], side } = o, rnd = dice(17 + side); stop(kit, o);
    kit.box('satin', w - 0.08, h - 0.06, d - 0.08, [x, 0, z], { tint: WHITE, edge: 0.03 }); kit.box('satin', w, 0.06, d, [x, h - 0.06, z], { tint: ACCENT[side], edge: 0.02 }); kit.box('steel', w - 0.04, 0.09, d - 0.04, [x, 0, z], { tint: STEEL, edge: 0 });
    for (const s of [-1, 1]) for (let j = 0; j < 3; j++) { for (let i = 0; i < 9; i++) kit.box('satin', 0.075, 0.15, 0.018, [x - 0.4 + i * 0.1, 0.2 + j * 0.24, z + s * (d / 2 - 0.03)], { edge: 0.006, tint: rnd.pick(BRIGHT) }); for (let i = 0; i < 7; i++) kit.box('satin', 0.018, 0.15, 0.075, [x + s * (w / 2 - 0.03), 0.2 + j * 0.24, z - 0.33 + i * 0.11], { edge: 0.006, tint: rnd.pick(BRIGHT) }); }
  },
  // A wire box with things of a sale
  bin(kit, o) {
    const { w, h, d, at: [x, , z], side } = o, rnd = dice(23 + side), top = h - 0.1; stop(kit, o, { hollow: 0.002 });
    for (const y of [0.08, 0.34, 0.6, top]) for (const s of [-1, 1]) { kit.box('steel', w, 0.022, 0.022, [x, y, z + s * (d / 2 - 0.011)], { edge: 0, tint: '#aeb4b4' }); kit.box('steel', 0.022, 0.022, d, [x + s * (w / 2 - 0.011), y, z], { edge: 0, tint: '#aeb4b4' }); }
    for (let i = 0; i <= 8; i++) for (const s of [-1, 1]) { const u = (i / 8 - 0.5) * (w - 0.02); kit.box('steel', 0.012, top, 0.012, [x + u, 0.02, z + s * (d / 2 - 0.011)], { edge: 0, tint: '#aeb4b4' }); kit.box('steel', 0.012, top, 0.012, [x + s * (w / 2 - 0.011), 0.02, z + u], { edge: 0, tint: '#aeb4b4' }); }
    kit.box('dark', w - 0.14, 0.4, d - 0.14, [x, 0.1, z], { edge: 0 });
    for (let i = 0; i < 46; i++) kit.box('cloth', rnd.of(0.22, 0.36), rnd.of(0.08, 0.14), rnd.of(0.18, 0.3), [x + rnd.of(-0.31, 0.31), 0.44 + (i / 46) * 0.3, z + rnd.of(-0.31, 0.31)], { edge: 0.035, turn: [rnd.of(-0.35, 0.35), rnd() * 3, rnd.of(-0.35, 0.35)], tint: rnd.pick(TONES[side]) });
    kit.put('sign', signOf('SALE', 0.92, 0.17), [x, 0.23, z + d / 2 + 0.004], { uv: 'own' }); kit.put('sign', signOf('SALE', 0.92, 0.17), [x, 0.23, z - d / 2 - 0.004], { uv: 'own', turn: PI });
  },
  // A cart with flowers
  cart(kit, o) {
    const { w, h, d, at: [x, , z], side, plants } = o; stop(kit, o);
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) kit.box('oak', 0.03, 0.095, d - 0.02, [x + s * (w / 2 - 0.02), 0.3 + i * 0.1, z], { uv: 'grain', tint: i % 2 ? '#a9794c' : '#b98a5a' });
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) kit.box('oak', w - 0.02, 0.095, 0.03, [x, 0.3 + i * 0.1, z + s * (d / 2 - 0.02)], { uv: 'grain', tint: i % 2 ? '#b98a5a' : '#a9794c' });
    kit.box('dark', w - 0.08, 0.2, d - 0.08, [x, 0.24, z], { edge: 0 }); kit.box('soil', w - 0.1, 0.03, d - 0.1, [x, 0.8, z], { edge: 0 });
    for (const t of [-1, 1]) for (const s of [-1, 1]) wheel(kit, x + s * (w / 2 - 0.04), 0.24, z + t * (d / 2 - 0.42), 0.24);
    const rnd = dice(3 + side); for (let i = 0; i < 26; i++) plants.push([kit.place(x + rnd.of(-0.28, 0.28), 0.8, z + rnd.of(-0.8, 0.8)), 0.24]);
    for (let i = 0; i < 90; i++) kit.put('petal', new THREE.IcosahedronGeometry(rnd.of(0.02, 0.038), 0).scale(1, 0.6, 1), [x + rnd.of(-0.33, 0.33), rnd.of(0.9, 1.03), z + rnd.of(-0.86, 0.86)], { tint: rnd.pick(side ? ['#f0a04a', '#f6d35c', '#e96a3c', '#fff3df'] : ['#e58aa8', '#f7e9ef', '#b863a8', '#f3c1cf']) });
  },
  // Hangs from the bridge, one slides under it
  board(kit, o) {
    const { w, h, d, at: [x, y, z], side } = o; stop(kit, o, { hollow: 0.003 });
    kit.box('satin', w, h, d, [x, y, z], { tint: ACCENT[side], edge: 0.03 }); for (const s of [-1, 1]) { kit.box('steel', w + 0.03, 0.04, d + 0.03, [x, s < 0 ? y - 0.004 : y + h - 0.036, z], { tint: STEEL, edge: 0.008 }); kit.put('sign', signOf('SALE', d - 0.3, 0.52), [x + s * (w / 2 + 0.004), y + h * 0.56, z], { turn: s * PI / 2, uv: 'own' }); for (const t of [-1, 1]) kit.box('steel', 0.03, LOW - y - h, 0.03, [x + s * 0.2, y + h, z + t * (d / 2 - 0.3)], { edge: 0, tint: STEEL }); }
    kit.box('stripes', w + 0.012, 0.13, d + 0.012, [x, y + 0.04, z], { edge: 0 });
  },
  bar(kit, o) {
    const { w, h, d, at: [x, , z] } = o; stop(kit, o);
    slats(kit, x, 0.08, z, w - 0.1, h - 0.14, d - 0.1, '#9a6f49'); kit.box('dark', w - 0.16, 0.08, d - 0.16, [x, 0, z], { edge: 0 }); kit.box('stone', w + 0.06, 0.06, d + 0.06, [x, h - 0.06, z], { edge: 0.014, tint: '#4a4f50' });
    kit.box('warm', 0.012, 0.012, d - 0.2, [x - w / 2 + 0.02, h - 0.075, z], { edge: 0, uv: 'own' });
    for (const v of [-1.2, 0, 1.2]) { kit.put('dark', new THREE.CylinderGeometry(0.006, 0.006, ROOF - 2.55, 5), [x, (ROOF + 2.55) / 2, z + v]); kit.put('brass', upright([[0, 0.17], [0.05, 0.165], [0.17, 0.05], [0.24, 0.025], [0.24, 0]], 24, 0.003), [x, 2.32, z + v]); kit.put('warm', new THREE.CircleGeometry(0.14, 20).rotateX(PI / 2), [x, 2.335, z + v], { uv: 'own' }); }
  },
  // Two rows of seats, back to back
  sofa(kit, o) {
    const { w, h, d, at: [x, , z], side } = o, tint = side ? '#b8623f' : '#3f7a78'; stop(kit, o);
    kit.box('oak', w - 0.12, 0.09, d - 0.12, [x, 0, z], { uv: 'grain', tint: '#7d5b3d' }); kit.box('cloth', 0.22, h - 0.09, d, [x, 0.09, z], { tint, edge: 0.05 });
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { kit.box('cloth', 0.34, 0.36, d / 2 - 0.012, [x + s * (w / 2 - 0.17), 0.09, z + (i - 0.5) * d / 2], { tint, edge: 0.045 }); kit.box('cloth', 0.13, 0.3, d / 2 - 0.1, [x + s * 0.16, 0.42, z + (i - 0.5) * d / 2], { tint: PALE[side], edge: 0.05, turn: [0, 0, s * 0.14] }); }
  },
  booth(kit, o) {
    const { w, h, d, at: [x, , z], side } = o; stop(kit, o, { hollow: 0.003 });
    kit.box('satin', w, h, d, [x, 0, z], { tint: ACCENT[side], edge: 0.03 }); kit.box('steel', w + 0.03, 0.1, d + 0.03, [x, 0, z], { tint: STEEL });
    for (const s of [-1, 1]) { kit.put('sign', signOf('PHOTO', d - 0.14, 0.2), [x + s * (w / 2 + 0.004), h - 0.2, z], { turn: s * PI / 2, uv: 'own' }); kit.box('dark', 0.012, 1.24, 0.72, [x + s * (w / 2 + 0.002), 0.44, z], { edge: 0 }); for (let i = 0; i < 8; i++) kit.put('picture', faces((i * 3 + side) % 8), [x + s * (w / 2 + 0.01), 0.62 + (i % 4) * 0.29, z + (i < 4 ? -0.17 : 0.17)], { turn: s * PI / 2, uv: 'own', scale: [0.8, 1.35, 1] }); }
    for (const s of [-1, 1]) {
      const front = z + s * (d / 2 + 0.004), turn = s > 0 ? 0 : PI;
      kit.put('sign', signOf('PHOTO', w - 0.16, 0.26), [x, h - 0.2, front], { turn, uv: 'own' });
      const g = new THREE.PlaneGeometry(0.62, 1.4, 30, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.02 + 0.02 * sin(p.getX(i) * 52)); g.computeVertexNormals(); kit.put('cloth', g, [x - s * 0.3, 1.02, front], { turn, tint: '#2b2d33' });
      kit.box('dark', 0.5, 0.9, 0.012, [x + s * 0.36, 0.72, front], { edge: 0 }); for (let i = 0; i < 4; i++) kit.put('picture', faces(i + (s > 0 ? 0 : 4) + side), [x + s * 0.36, 0.84 + i * 0.215, front + s * 0.008], { turn, uv: 'own' });
    }
  },
  stage(kit, o) {
    const { w, h, d, at: [x, , z], side } = o; stop(kit, o);
    kit.box('dark', w, h - 0.05, d, [x, 0, z], { edge: 0 }); const n = 14; for (let i = 0; i < n; i++) kit.box('oak', w, 0.05, d / n - 0.006, [x, h - 0.05, z - d / 2 + (i + 0.5) * d / n], { uv: 'grain', edge: 0.003, tint: i % 3 ? '#a87c52' : '#b88b5e' });
    kit.within([x, 0, z + d / 2 - 0.02], 0, () => slats(kit, 0, 0, 0, w, h - 0.06, 0.05, '#8c6644')); kit.within([x - w / 2 + 0.02, 0, z], PI / 2, () => slats(kit, 0, 0, 0, d, h - 0.06, 0.05, '#8c6644'));
    kit.box('glow', w, 0.014, 0.012, [x, h - 0.075, z + d / 2 + 0.012], { edge: 0, uv: 'own' });
    // A curtain behind it and what plays there on Saturdays
    const g = new THREE.PlaneGeometry(w - 0.2, 4.1, 150, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.09 * sin(p.getX(i) * 13) + 0.03 * sin(p.getX(i) * 31)); g.computeVertexNormals(); kit.put('cloth', g, [x, h + 2.05, z - d / 2 + 0.14], { tint: side ? '#8f3b26' : '#1b5f5d' }); kit.box('steel', w, 0.08, 0.08, [x, h + 4.1, z - d / 2 + 0.14], { tint: STEEL });
  },
  step(kit, o) {
    const { w, h, d, at: [x, , z] } = o, front = z + d / 2; for (const wall of stop(kit, o).walls) wall.stair = true;
    kit.box('oak', w, 0.04, 0.32, [x, h - 0.04, front - 0.15], { uv: 'grain', tint: '#b88b5e' }); kit.box('dark', w - 0.04, h - 0.04, d - 0.02, [x, 0, z - 0.01], { edge: 0 }); kit.box('satin', w - 0.1, 0.004, 0.03, [x, h, front - 0.03], { edge: 0, tint: '#e0b02c' });
  },
  machine(kit, o) {
    const { w, h, d, at: [x, , z] } = o, front = z + d / 2; stop(kit, o, { hollow: 0.004 });
    for (const s of [-1, 1]) { const u = x + s * w / 4; kit.box('satin', w / 2 - 0.02, h, d - 0.03, [u, 0, z - 0.015], { tint: s < 0 ? '#1e4f9c' : '#a32a2a', edge: 0.025 }); kit.put('drinks', drinks(s > 0 ? 1 : 0), [u - 0.09, 1.13, front - 0.012], { uv: 'own' }); kit.box('dark', w / 2 - 0.16, 0.2, 0.02, [u, 0.2, front - 0.02], { edge: 0.005 }); kit.box('dark', 0.12, 0.34, 0.02, [u + w / 4 - 0.1, 0.98, front - 0.02], { edge: 0.004 }); kit.put('sign', signOf('FIZZ', w / 2 - 0.12, 0.18), [u, h - 0.13, front - 0.008], { uv: 'own' }); }
  }
};
const TONES = [['#e9e2d4', '#3d5b66', '#7e8f7a', '#c7a578', '#233140', '#b3bec0'], ['#e3873f', '#2d2f36', '#f0e2c8', '#a6402e', '#5a6c86', '#d9b15a']], BRIGHT = ['#e4574d', '#f0b43c', '#3aa89d', '#3d6fc4', '#f4efe6', '#8d5fb0', '#26282c'];
// What lies on the shelves between x0 and x1: clothes, shoes in boxes, books, toys
const goods = [
  (kit, rnd, x0, x1, y, z, high) => { for (let u = x0 + 0.17; u < x1 - 0.1; u += 0.35) { const n = 2 + floor(rnd() * 3), tint = rnd.pick(TONES[0]); for (let i = 0; i < n; i++) kit.box('cloth', 0.29, min(0.075, high / 5), 0.28, [u, y + i * 0.076, z + 0.03 + rnd.of(-0.01, 0.01)], { edge: 0.02, tint: rnd() < 0.7 ? tint : rnd.pick(TONES[0]) }); } },
  (kit, rnd, x0, x1, y, z) => { for (let u = x0 + 0.17; u < x1 - 0.1; u += 0.36) { if (rnd() < 0.5) { const n = 1 + floor(rnd() * 2); for (let i = 0; i < n; i++) kit.box('paper', 0.32, 0.12, 0.26, [u, y + i * 0.122, z + 0.04], { edge: 0.004, tint: rnd.pick(['#d2603a', '#efe2cc', '#33363c', '#c79a62']) }); } else for (const s of [-1, 1]) { const tint = rnd.pick(TONES[1]); kit.box('white', 0.09, 0.03, 0.27, [u + s * 0.06, y, z + 0.05], { edge: 0.012 }); kit.box('cloth', 0.085, 0.055, 0.25, [u + s * 0.06, y + 0.025, z + 0.05], { edge: 0.025, tint }); kit.box('cloth', 0.08, 0.07, 0.12, [u + s * 0.06, y + 0.06, z - 0.01], { edge: 0.025, tint }); } } },
  (kit, rnd, x0, x1, y, z, high) => { let u = x0; while (u < x1 - 0.06) { if (rnd() < 0.05) { u += rnd.of(0.08, 0.2); continue; } const w = rnd.of(0.022, 0.05), h = high * rnd.of(0.62, 0.92), d = rnd.of(0.17, 0.23); kit.box('paper', w - 0.002, h, d, [u + w / 2, y, z + 0.17 - d / 2 - rnd.of(0, 0.02)], { edge: 0, tint: rnd.pick(['#8c2f2a', '#254b6b', '#d9c6a0', '#2f5a45', '#e0d8c8', '#c9862f', '#3a2f3f', '#6f93a5', '#b5563c']) }); u += w; } },
  (kit, rnd, x0, x1, y, z, high) => { let u = x0 + 0.02; while (u < x1 - 0.14) { const w = rnd.of(0.13, 0.27), h = high * rnd.of(0.45, 0.9), tint = rnd.pick(BRIGHT); if (u + w > x1) break; if (rnd() < 0.25) kit.put('satin', new THREE.SphereGeometry(0.1, 14, 10), [u + 0.1, y + 0.1, z + 0.05], { tint }); else { kit.box('paper', w - 0.012, h, 0.24, [u + w / 2, y, z + 0.04], { edge: 0.004, tint }); kit.box('paper', w * 0.6, h * 0.3, 0.004, [u + w / 2, y + h * 0.5, z + 0.162], { edge: 0, tint: '#fff7e6' }); } u += w; } }
];

// ---- Parts of the building ----
// Narrow boards that stand beside each other, on all four sides of a box
function slats(kit, x, y, z, w, h, d, tint) {
  kit.box('dark', w - 0.03, h, d - 0.03, [x, y, z], { edge: 0 });
  for (const [long, deep, turn] of [[w, d, 0], [d, w, PI / 2]]) { if (long < 0.12) continue; const n = Math.round(long / 0.075); kit.within([x, y, z], turn, () => { for (let i = 0; i < n; i++) for (const s of deep < 0.12 ? [1] : [-1, 1]) kit.box('oak', long / n - 0.022, h, 0.022, [-long / 2 + (i + 0.5) * long / n, 0, s * (deep / 2 - 0.004)], { uv: 'grain', edge: 0, tint }); }); }
}
// The front of the gallery: wood with a line of light under it
function fascia(kit, long, [x, y, z], turn, side) {
  kit.within([x, y, z], turn, () => { kit.box('oak', long, DECK - 0.03, 0.045, [0, 0.015, -0.02], { uv: 'grain', edge: 0.004, tint: OAK }); kit.box('steel', long, 0.03, 0.06, [0, DECK - 0.026, -0.022], { edge: 0.005, tint: STEEL }); kit.box(side ? 'line1' : 'line0', long, 0.022, 0.012, [0, 0.03, 0.005], { edge: 0, uv: 'own' }); });
}
function downlight(kit, x, y, z) { kit.put('glow', new THREE.CircleGeometry(0.075, 20).rotateX(PI / 2), [x, y - 0.004, z], { uv: 'own' }); kit.put('steel', new THREE.TorusGeometry(0.085, 0.01, 5, 22).rotateX(PI / 2), [x, y - 0.002, z], { tint: '#d5d8d6' }); }
function wheel(kit, x, y, z, r) { kit.put('rubber', new THREE.TorusGeometry(r - 0.02, 0.02, 6, 26).rotateY(PI / 2), [x, y, z]); kit.put('steel', new THREE.CylinderGeometry(0.035, 0.035, 0.07, 12).rotateZ(PI / 2), [x, y, z], { tint: STEEL }); for (let i = 0; i < 4; i++) kit.put('oak', new THREE.BoxGeometry(0.02, 2 * r - 0.06, 0.03), [x, y, z], { turn: [i * PI / 4, 0, 0], tint: '#8c6644' }); }

function floors(kit) {
  const lay = (name, x0, z0, x1, z1, tint, y = 0) => kit.put(name, new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-PI / 2), [(x0 + x1) / 2, y, (z0 + z1) / 2], { tint });
  lay('terrazzo', -X, -4.75, X, 0, '#ffffff'); lay('terrazzo', -X, -SHOP, X, -4.95, '#d3c6b4'); lay('terrazzo', -X, -4.95, X, -4.75, '#5d5a57');
  lay('terrazzo', -X, -Z, WEST, -SHOP, '#d3c6b4'); lay('terrazzo', EAST, -Z, X, -SHOP, '#d3c6b4');
  lay('parquet', WEST, -Z, 0, -SHOP, '#ffffff'); lay('carpet', 0, -Z, EAST, -SHOP, '#ffffff');
  // Bands of dark stone and a thin line of brass around the middle of the atrium
  for (const [a, b, r] of [[6.9, 0, 0.12], [13.6, 0, 0.12]]) for (const s of [-1, 1]) kit.box('stone', r, 0.003, 4.7, [s * a, 0, b - 2.35], { edge: 0, tint: '#5d5a57' });
  kit.put('stone', new THREE.RingGeometry(5.0, 5.16, 60, 1, 0, PI).rotateX(-PI / 2).scale(1, 1, 0.8), [0, 0.003, 0], { tint: '#5d5a57' }); kit.put('brass', new THREE.RingGeometry(4.82, 4.86, 60, 1, 0, PI).rotateX(-PI / 2).scale(1, 1, 0.8), [0, 0.003, 0]);
}
// Outer walls. The ends of the atrium are glass from the floor to the roof, with the street behind it
function hull(kit, side) {
  const wall = (length, high, at, turn, y = 0) => kit.within(at, turn, () => kit.block('plaster', length, high, 0.3, [0, y, -0.15], 'concrete', { walk: false, edge: 0, tint: WHITE, breaks: { color: BROKEN, closed: [true, true, true, true, false, true] } }));
  wall(2 * X, ROOF, [0, 0, -Z], 0); wall(Z - EDGE, ROOF, [-X, 0, -(Z + EDGE) / 2], PI / 2); wall(Z - EDGE, ROOF, [-X, 0, (Z + EDGE) / 2], PI / 2);
  // Over the shops, behind the closed ones upstairs
  kit.block('plaster', EAST - WEST, ROOF - UP, Z - SHOP - 0.3, [(EAST + WEST) / 2, UP, -(Z + SHOP + 0.3) / 2], 'concrete', { edge: 0, tint: WHITE });
  kit.within([-X, 0, 0], PI / 2, () => {
    const w = 2 * EDGE;
    kit.solid(w, ROOF, 0.3, [0, 0, -0.17], 'metal', { walk: false });
    kit.put('street', new THREE.PlaneGeometry(w, ROOF), [0, ROOF / 2, -0.012], { uv: 'own' });
    for (let i = 0; i <= 6; i++) kit.box('steel', 0.07, ROOF, 0.1, [-w / 2 + 0.035 + i * (w - 0.07) / 6, 0, 0.02], { tint: STEEL, edge: 0.006 });
    for (const y of [0, 2.45, 4.8, ROOF - 0.1]) kit.box('steel', w, 0.09, 0.09, [0, y, 0.018], { tint: STEEL, edge: 0.006 });
    for (const s of [-1, 1]) kit.box('steel', 0.03, 1.3, 0.05, [s * 0.14, 0.5, 0.09], { tint: '#d5d8d6' });
    kit.box('rubber', 3.4, 0.012, 1.6, [0, 0, 1], { edge: 0 });
    kit.put('sign', signOf('LEVEL', 1.4, 0.24), [3.6, 2.2, 0.075], { uv: 'own' });
  });
  poster(kit, [-X, 0.7, -7.9], PI / 2, side * 2); poster(kit, [-X, 0.7, 7.9], PI / 2, 3 - side * 2); poster(kit, [-X, 3.9, -7.9], PI / 2, side * 2 + 1); poster(kit, [WEST, 3.7, -9.2], -PI / 2, 2 - side * 2); poster(kit, [EAST, 3.7, -9.2], PI / 2, 3 - side * 2);
  // A closed shop in the corner behind the escalator
  front(kit, -15, -Z, 0, 2.6, 'BLOOMERY'); kit.box('stone', 2 * X, 0.14, 0.03, [0, 0, -Z + 0.012], { edge: 0.004, tint: '#8f877c' });
}
// A shop that is closed: a shutter, a frame and its name
function front(kit, x, z, y, w, name) {
  kit.box('slats', w, 2.35, 0.03, [x, y, z + 0.015], { edge: 0 }); for (const s of [-1, 1]) kit.box('steel', 0.09, 2.42, 0.1, [x + s * (w / 2), y, z + 0.05], { tint: STEEL, edge: 0.006 });
  kit.box('steel', w + 0.09, 0.62, 0.12, [x, y + 2.38, z + 0.06], { tint: STEEL, edge: 0.01 }); kit.put('sign', signOf(name, w - 0.06, 0.48), [x, y + 2.69, z + 0.126], { uv: 'own' });
}
// An advertisement in a frame with a light in it
function poster(kit, at, turn, i) { kit.within(at, turn, () => { kit.box('steel', 2.3, 2.84, 0.07, [0, 0, 0.035], { tint: STEEL, edge: 0.01 }); kit.put('poster', posterOf(i), [0, 1.42, 0.074], { uv: 'own' }); }); }
function upstairs(kit, side) {
  const at = -SHOP, w = (EAST - WEST) / 4;
  UPSTAIRS[side].forEach((name, i) => { const x = WEST + (i + 0.5) * w; if (i === 1 || i === 2) shown(kit, x, at, w - 0.9, name, side + i); else front(kit, x, at, UP, w - 0.9, name); });
  kit.box('stone', EAST - WEST, 0.12, 0.02, [(EAST + WEST) / 2, UP, at + 0.01], { edge: 0, tint: '#8f877c' });
}
// The same with a lit window
function shown(kit, x, z, w, name, seed) {
  const rnd = dice(90 + seed);
  kit.put('window', new THREE.PlaneGeometry(w, 2.35), [x, UP + 1.18, z + 0.008], { uv: 'own', tint: rnd.pick(['#ffffff', '#ffe9d2', '#e4f0ff']) });
  for (const s of [-1, 0, 1]) kit.box('steel', 0.07, 2.42, 0.08, [x + s * w / 2, UP, z + 0.04], { tint: STEEL, edge: 0.006 }); kit.box('steel', w, 0.1, 0.09, [x, UP, z + 0.045], { tint: STEEL, edge: 0.006 });
  kit.box('steel', w + 0.09, 0.62, 0.12, [x, UP + 2.38, z + 0.06], { tint: STEEL, edge: 0.01 }); kit.put('sign', signOf(name, w - 0.06, 0.48), [x, UP + 2.69, z + 0.126], { uv: 'own' });
}
// Half of the roof: closed over the shops, glass on ribs of steel over the atrium
function roof(kit) {
  const T = 0.2, top = 1.15, n = 20, long = Math.hypot(EDGE, top), lean = Math.atan2(top, EDGE);
  kit.box('white', 2 * X, T, Z - EDGE, [0, ROOF, -(Z + EDGE) / 2], { edge: 0 }); kit.solid(2 * X, T, Z - EDGE, [0, ROOF, -(Z + EDGE) / 2], 'concrete', { walk: false });
  kit.box('dark', 2 * X + 0.6, 0.1, Z - EDGE + 0.3, [0, ROOF + 0.45, -(Z + EDGE) / 2 - 0.15], { edge: 0 });   // shadows begin at the lower side of a box: without it the sun shines on the ceiling
  kit.box('steel', 2 * X, 0.42, 0.12, [0, ROOF - 0.16, -EDGE], { tint: STEEL, edge: 0.01 });
  kit.within([0, ROOF, 0], 0, () => {
    for (let i = 0; i <= n; i++) kit.put('steel', chamfer(i % 4 ? 0.045 : 0.11, i % 4 ? 0.09 : 0.2, long, 0.006), [-X + 0.06 + i * (2 * X - 0.12) / n, top / 2, -EDGE / 2], { turn: [-lean, 0, 0], tint: STEEL });
    for (const k of [0.33, 0.67, 0.985]) kit.box('steel', 2 * X, 0.07, 0.05, [0, k * top, -EDGE * (1 - k)], { tint: STEEL, edge: 0 });
    for (let i = 0; i <= n; i += 4) kit.put('steel', new THREE.CylinderGeometry(0.014, 0.014, EDGE, 6).rotateX(PI / 2), [-X + 0.06 + i * (2 * X - 0.12) / n, 0.05, -EDGE / 2], { tint: '#b9bdbd' });
  });
  for (const x of [-15.4, -12.6, -9.8, -7, -4.2, -1.4, 1.4, 4.2, 7, 9.8, 12.6, 15.4]) downlight(kit, x, ROOF, -6);
}
// Names in the shops, on the wall over their shelves, and over their windows outside
function inside(kit, side) {
  BELOW[side].forEach((name, i) => {
    const x = i ? 4.6 : -4.7;
    kit.put('sign', signOf(name, 2.6, 0.34), [x, 2.45, -Z + 0.02], { uv: 'own' }); kit.box('steel', 2.68, 0.4, 0.02, [x, 2.25, -Z + 0.006], { edge: 0, tint: STEEL });
    for (const u of i ? [2.3, 6.9] : [-7.5, -2.9]) kit.within([u, 2.24, -SHOP + 0.52], 0, () => { kit.box('steel', 0.08, 0.36, 0.86, [0, 0, 0], { tint: STEEL, edge: 0.01 }); for (const s of [-1, 1]) { kit.put('sign', signOf(name, 0.8, 0.3, 0.98), [s * 0.044, 0.18, 0], { turn: s * PI / 2, uv: 'own' }); kit.box('steel', 0.02, 0.1, 0.02, [0, 0.36, s * 0.3], { edge: 0, tint: STEEL }); } });
  });
}
// Banners from the roof, over the heads of who is upstairs
function hung(kit, side) {
  for (const x of [-5.4, 5.4]) { const z = -2.1, y = 5.15, h = 2; for (const s of [-1, 1]) kit.put('banner', bannerOf(side * 2 + (x > 0)), [x + s * 0.006, y + h / 2, z], { turn: s * PI / 2, uv: 'own' }); for (const v of [0, h]) kit.box('steel', 0.035, 0.035, 1.24, [x, y + v - 0.017, z], { tint: STEEL, edge: 0.006 }); for (const t of [-0.5, 0.5]) kit.box('dark', 0.008, ROOF + 0.5 - y - h, 0.008, [x, y + h, z + t], { edge: 0 }); }
}
// Low plants in the tubs, all in one draw
function green(kit, scene, m, list) {
  const g = new THREE.PlaneGeometry(0.11, 1, 2, 5).translate(0, 0.5, 0), p = g.attributes.position, rnd = dice(77), N = 7;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), x = p.getX(i); p.setXYZ(i, x * sin(min(1, y * 0.94 + 0.1) * PI) ** 0.8, y * (1 - 0.3 * y), 0.55 * y * y + abs(x) * 0.6); }
  g.computeVertexNormals();
  const all = list.flatMap(([at, high]) => { const hue = floor(rnd() * 4); return Array.from({ length: N }, (_, i) => ({ at, a: i * 2.4 + rnd(), s: high * rnd.of(0.6, 1.1), lean: rnd.of(-0.1, 0.5), hue })); });
  many(scene, g, m.leaf, all.length, (o, i) => { const { at, a, s, lean } = all[i]; o.position.copy(at); o.rotation.set(0, a, 0); o.rotateX(lean); o.scale.set(s * 2.2, s, s); }, { color: i => ['#4f8a3e', '#76a552', '#3b6f45', '#9ab765'][all[i].hue] });
}

// ---- Pictures ----
// A plane that shows a part of a sheet, u and v from its lower left corner
function cut(w, h, u0, v0, u1, v1) { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let k = 0; k < 4; k++) uv.setXY(k, u0 + (u1 - u0) * uv.getX(k), v0 + (v1 - v0) * uv.getY(k)); return g; }
// The name of a shop, w x h m. Its picture is 8 times as wide as high, more of the plain colour is cut off on both sides. whole = all of the words have to be there however narrow it is
function signOf(name, w, h, whole = 0) { const i = NAMES.indexOf(name), half = whole ? 0.5 * widthOf[i] / whole : min(0.5, w / h / 16), u = (i % 2 + 0.5) / 2, v = 1 - floor(i / 2) / 8; return cut(w, h, u - half / 2, v - 1 / 8, u + half / 2, v); }
const widthOf = SIGNS.map(() => 1);   // share of its picture the words take, known when it is painted
const bannerOf = i => cut(1.15, 2, i / 4, 0, (i + 1) / 4, 1), posterOf = i => cut(2.16, 2.7, i / 4, 0, (i + 1) / 4, 1), faces = i => cut(0.4, 0.2, (i % 4) / 4, floor(i / 4) % 2 / 2, (i % 4 + 1) / 4, (floor(i / 4) % 2 + 1) / 2), drinks = i => cut(0.62, 1.16, i / 2, 0, (i + 1) / 2, 1);

// ---- Surfaces ----
function createMaterials() {
  const cloud = rough('mall-cloud', 3, 3, 5), grit = rough('mall-grit', 64, 64, 2), chips = cells(61, 40), small = cells(19, 84);
  const plain = o => new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), shine = (r, g, b, more) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), ...more }), make = o => makeSurface({ size: 512, vertexColors: true, ...o });
  // Polished stone chips in light cement, in slabs with thin joints of brass
  const terrazzo = make({ metres: 1.2, size: 1024, sharp: 16, paint(p, x, y) {
    const a = chips(x, y), chip = soft(0.012, 0.05, a.next - a.near) * soft(0.5, 0.36, a.near) * (a.id > 0.35 ? 1 : 0), k = a.id, b = small(x, y), bit = soft(0.4, 0.25, b.near) * (b.id > 0.55 ? 1 : 0), joint = 1 - soft(0.0012, 0.0024, min(x, 1 - x, y, 1 - y)), c = cloud(x, y);
    const stone = k < 0.55 ? [0.44, 0.4, 0.36] : k < 0.72 ? [0.62, 0.47, 0.34] : k < 0.86 ? [0.3, 0.33, 0.33] : [0.82, 0.8, 0.76];
    p.color = blend(blend(blend([0.66, 0.635, 0.595], [0.72, 0.695, 0.655], c), [0.5, 0.46, 0.41], bit * 0.4), stone, chip * 0.5); p.color = blend(p.color, [0.5, 0.4, 0.24], joint); p.height = -joint * 0.0004; p.rough = 0.17 + 0.09 * grit(x, y) + 0.05 * c + joint * 0.2;
  } });
  const stone = make({ metres: 1.5, close: 0.5, paint(p, x, y) { const band = cloud((x * 0.4) % 1, (y * 3) % 1), g = grit(x, y), hole = soft(0.72, 0.8, grit((x * 0.5) % 1, (y * 2) % 1)); p.color = blend([0.8, 0.765, 0.7], [0.93, 0.905, 0.86], band * 0.7 + g * 0.3).map(v => v * (1 - 0.14 * hole)); p.height = -hole * 0.0008 + g * 0.0003; p.rough = 0.42 + 0.15 * g; } });
  const tile = make({ metres: 1.2, size: 1024, sharp: 16, paint(p, x, y) { const n = 2, i = floor(x * n), j = floor(y * n), u = x * n - i, v = y * n - j, joint = 1 - soft(0.004, 0.008, min(u, 1 - u, v, 1 - v)), c = cloud(x, y), g = grit(x, y); p.color = blend(blend([0.5, 0.475, 0.44], [0.6, 0.575, 0.535], c * 0.7 + ((i * 3 + j) % 4) * 0.08), [0.33, 0.31, 0.29], joint).map(q => q * (0.95 + 0.08 * g)); p.height = -joint * 0.0012; p.rough = 0.36 + 0.12 * g + joint * 0.4; } });
  const fine = tiled('mall-fine', 256);
  const carpet = make({ metres: 1, close: 0.5, paint(p, x, y) { const n = fine(x, y) * 0.6 + grit(x, y) * 0.4, seam = 1 - soft(0.004, 0.01, min(abs(x * 2 % 1), 1 - x * 2 % 1, abs(y * 2 % 1), 1 - y * 2 % 1)), turnIt = (floor(x * 2) + floor(y * 2)) % 2, rows = sin((turnIt ? x : y) * 2 * PI * 60) * 0.5 + 0.5; p.color = [0.29, 0.33, 0.345].map(c => c * (0.7 + 0.35 * n + 0.2 * rows) * (1 - seam * 0.3)); p.height = n * 0.002 + rows * 0.0008; p.rough = 0.97; } });
  const steel = make({ metres: 1.2, close: 0.3, paint(p, x, y) { const h = fine((x * 0.1) % 1, y); p.color = [1, 1, 1].map(v => v * (0.88 + 0.12 * h)); p.rough = 0.36 + 0.12 * h; p.height = 0; }, metalness: 0.55 });
  const grooves = make({ metres: 0.16, size: 256, close: 0.4, metalness: 0.7, paint(p, x, y) { const k = soft(0.2, 0.45, abs((y * 10) % 1 - 0.5) * 2); p.color = blend([0.62, 0.64, 0.65], [0.12, 0.12, 0.125], k); p.height = -k * 0.004; p.rough = 0.4 + 0.3 * k; } });
  const slatsOf = make({ metres: 0.4, size: 256, metalness: 0.5, paint(p, x, y) { const v = (y * 5) % 1, k = sin(v * PI); p.color = [0.68, 0.7, 0.7].map(c => c * (0.45 + 0.55 * soft(0, 0.12, min(v, 1 - v))) * (0.92 + 0.1 * grit(x, y))); p.height = k * 0.008; p.rough = 0.45; } });
  const paint = make({ metres: 1.6, close: 0.5, paint(p, x, y) { const c = cloud(x, y), g = grit(x, y); p.color = [0.9, 0.885, 0.86].map(v => v * (0.95 + 0.05 * c)); p.height = g * 0.0005 + c * 0.0004; p.rough = 0.78 + 0.1 * g; } });
  const cloth = make({ metres: 0.4, size: 256, side: THREE.DoubleSide, paint(p, x, y) { const w = (abs(sin(x * 50 * PI)) + abs(sin(y * 50 * PI))) / 2; p.color = [1, 1, 1].map(v => v * (0.8 + 0.2 * w)); p.height = w * 0.0004; p.rough = 0.92; } });
  const signs = canvasTexture(2048, 1024, (g, W, H) => {
    g.textAlign = 'center'; g.textBaseline = 'middle';
    SIGNS.forEach(([words, back, ink, font], i) => { const x = i % 2 * 1024, y = floor(i / 2) * 128; g.save(); g.beginPath(); g.rect(x, y, 1024, 128); g.clip(); g.fillStyle = back; g.fillRect(x, y, 1024, 128); g.fillStyle = ink; g.font = font; try { g.letterSpacing = '6px'; } catch {} g.fillText(words, x + 512, y + 68); widthOf[i] = min(1, (g.measureText(words).width + 90) / 1024); g.restore(); });
  });
  const banners = canvasTexture(1024, 448, (g, W, H) => {
    const w = W / 4, looks = [['#1d8c86', '#f3ead8', '#0f4f4b'], ['#f3ead8', '#1d8c86', '#e58a62'], ['#d2603a', '#fff1dc', '#8f3b26'], ['#fff1dc', '#d2603a', '#e6b04a']];
    looks.forEach(([back, ink, third], i) => { const x = i * w; g.save(); g.beginPath(); g.rect(x, 0, w, H); g.clip(); g.fillStyle = back; g.fillRect(x, 0, w, H); g.fillStyle = third; g.beginPath(); g.arc(x + w * (i % 2 ? 0.2 : 0.85), H * 0.72, w * 0.62, 0, 7); g.fill(); g.fillStyle = ink; g.beginPath(); g.arc(x + w * (i % 2 ? 0.78 : 0.24), H * 0.86, w * 0.26, 0, 7); g.fill(); g.textAlign = 'center'; g.font = '700 92px "Barlow Condensed", "Arial Narrow", sans-serif'; g.fillText(i % 2 ? 'NEW' : 'OPEN', x + w / 2, H * 0.24); g.font = '600 44px "Barlow Condensed", "Arial Narrow", sans-serif'; g.fillText(i % 2 ? 'SEASON' : '9 to 21', x + w / 2, H * 0.37); g.restore(); });
  });
  // Large advertisements, four of them
  const posters = canvasTexture(2048, 640, (g, W, H) => {
    const w = W / 4, say = (words, x, y, font, ink) => { g.fillStyle = ink; g.font = font; g.fillText(words, x + w / 2, y); }, heavy = n => `700 ${n}px "Barlow Condensed", "Arial Narrow", sans-serif`, disc = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    g.textAlign = 'center';
    const back = (i, a, b) => { const s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, a); s.addColorStop(1, b); g.fillStyle = s; g.fillRect(i * w, 0, w, H); };
    back(0, '#f4c65a', '#e88c3a'); disc(w / 2, 330, 170, '#fff2cf'); g.save(); g.translate(w / 2, 340); g.rotate(0.24); g.fillStyle = '#1e6fd0'; g.beginPath(); g.roundRect(-58, -150, 116, 300, 26); g.fill(); g.fillStyle = '#cfd6da'; g.fillRect(-46, -162, 92, 14); g.fillStyle = '#fff'; g.font = heavy(74); g.save(); g.rotate(-PI / 2); g.fillText('FIZZ', 0, 26); g.restore(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-46, -140, 14, 280); g.restore(); say('LOUD. COLD.', 0, 100, heavy(68), '#7a2f12'); say('drink it before it is flat', 0, 596, heavy(38), '#7a2f12');
    back(1, '#12343a', '#1d5a58'); g.save(); g.translate(w * 1.5, 340); g.fillStyle = '#f0e6d2'; g.beginPath(); g.moveTo(-60, -130); g.lineTo(60, -130); g.lineTo(150, -60); g.lineTo(112, 0); g.lineTo(80, -24); g.lineTo(80, 170); g.lineTo(-80, 170); g.lineTo(-80, -24); g.lineTo(-112, 0); g.lineTo(-150, -60); g.fill(); g.fillStyle = '#12343a'; g.beginPath(); g.arc(0, -132, 42, 0, PI); g.fill(); g.restore(); say('MOTH & OAK', w, 104, '500 70px Georgia, serif', '#f0e6d2'); say('one good jumper', w, 590, '400 42px Georgia, serif', '#e7b98a');
    back(2, '#f1ede6', '#d9d0c2'); for (const [q, c] of [[0, '#d2603a'], [1, '#2d2f36']]) { g.save(); g.translate(w * 2.5 - 40 + q * 90, 300 + q * 100); g.rotate(-0.22); g.fillStyle = c; g.beginPath(); g.moveTo(-150, 40); g.lineTo(-140, -70); g.lineTo(-60, -70); g.quadraticCurveTo(-10, -20, 90, -8); g.quadraticCurveTo(150, 4, 150, 40); g.fill(); g.fillStyle = '#fff'; g.fillRect(-154, 38, 308, 26); g.restore(); } say('VANTERRO', w * 2, 104, heavy(96), '#d2603a'); say('go over it', w * 2, 594, heavy(46), '#33302c');
    back(3, '#3f7fb5', '#a9d3ea'); disc(w * 3.5, 420, 250, '#5e9a4c'); disc(w * 3.24, 470, 170, '#4b8340'); g.fillStyle = '#fff7ea'; g.fillRect(w * 3.5 - 60, 250, 120, 130); g.fillStyle = '#c0483a'; g.beginPath(); g.moveTo(w * 3.5 - 84, 254); g.lineTo(w * 3.5, 170); g.lineTo(w * 3.5 + 84, 254); g.fill(); g.fillStyle = '#4a4038'; g.fillRect(w * 3.5 - 18, 316, 36, 64); say('PEBBLE HOME', w * 3, 104, heavy(80), '#ffffff'); say('stay in for once', w * 3, 600, heavy(44), '#ffffff');
  });
  const pictures = canvasTexture(512, 256, (g, W, H) => { const rnd = dice(12); for (let i = 0; i < 8; i++) { const x = i % 4 * 128, y = floor(i / 4) * 128; g.fillStyle = rnd.pick(['#d9e6ea', '#f0dfc6', '#e7cfd4', '#cfe0cf']); g.fillRect(x, y, 128, 128); for (const u of [40, 88]) { g.fillStyle = rnd.pick(['#6b4a36', '#caa079', '#e6bf9c', '#a97a58']); g.beginPath(); g.ellipse(x + u, y + 58, 17, 22, 0, 0, 7); g.fill(); g.fillStyle = rnd.pick(BRIGHT); g.beginPath(); g.ellipse(x + u, y + 118, 32, 36, 0, 0, 7); g.fill(); g.fillStyle = rnd.pick(['#2a1c14', '#6a4526', '#c9a15c']); g.beginPath(); g.ellipse(x + u, y + 42, 19, 14, 0, PI, 7); g.fill(); } g.strokeStyle = '#fff'; g.lineWidth = 8; g.strokeRect(x, y, 128, 128); } });
  const bottles = canvasTexture(512, 512, (g, W, H) => { const rnd = dice(44); for (let k = 0; k < 2; k++) { const x0 = k * 256, s = g.createLinearGradient(x0, 0, x0 + 256, 0); s.addColorStop(0, '#dfeaf2'); s.addColorStop(0.5, '#ffffff'); s.addColorStop(1, '#dfeaf2'); g.fillStyle = s; g.fillRect(x0, 0, 256, H); for (let j = 0; j < 6; j++) { const y = j * 85 + 78; for (let i = 0; i < 7; i++) { const x = x0 + 10 + i * 35, tint = BRIGHT[(j * 3 + k + floor(i / 2)) % BRIGHT.length]; g.fillStyle = tint; g.fillRect(x, y - 50, 25, 50); g.fillRect(x + 8, y - 64, 9, 16); g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(x, y - 34, 25, 15); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + 4, y - 50, 4, 50); } g.fillStyle = '#6d7478'; g.fillRect(x0, y, 256, 6); } } });
  const menu = canvasTexture(1024, 488, (g, W, H) => { g.fillStyle = '#1d1a17'; g.fillRect(0, 0, W, H); g.fillStyle = '#f0c98d'; g.font = '700 70px "Barlow Condensed", "Arial Narrow", sans-serif'; g.fillText('SLOP COFFEE', 50, 90); g.font = '500 44px "Barlow Condensed", "Arial Narrow", sans-serif'; [['Espresso', '2.10'], ['Flat white', '3.40'], ['Filter of the day', '2.90'], ['Oat something', '3.80']].forEach(([a, b], i) => { g.fillStyle = '#f4efe6'; g.fillText(a, 50, 175 + i * 76); g.fillStyle = '#f0c98d'; g.fillText(b, 420, 175 + i * 76); }); g.fillStyle = '#f0c98d'; g.fillRect(560, 60, 3, 380); g.fillStyle = '#c77b45'; g.beginPath(); g.arc(785, 250, 130, 0, 7); g.fill(); g.fillStyle = '#f7ead7'; g.beginPath(); g.arc(785, 250, 104, 0, 7); g.fill(); g.fillStyle = '#7a4524'; g.beginPath(); g.arc(785, 250, 88, 0, 7); g.fill(); g.fillStyle = '#e8c9a0'; g.beginPath(); g.ellipse(765, 240, 26, 46, 0.6, 0, 7); g.ellipse(805, 240, 26, 46, -0.6, 0, 7); g.fill(); });
  // A street on a bright day, out of focus
  const street = canvasTexture(1024, 800, (g, W, H) => {
    const rnd = dice(5), s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#9cc3ea'); s.addColorStop(0.55, '#dbe9f3'); s.addColorStop(1, '#eee9de'); g.fillStyle = s; g.fillRect(0, 0, W, H);
    blurred(g, W, H, 5, g => {
      for (let i = 0, x = -30; x < W; i++) { const w = rnd.of(120, 230), h = rnd.of(300, 520), y = 640 - h; g.fillStyle = ['#c9b59c', '#b9a08a', '#d8cdbd', '#a9b0b5'][i % 4]; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(70,88,104,.55)'; for (let v = y + 24; v < 560; v += 52) for (let u = x + 16; u < x + w - 26; u += 40) g.fillRect(u, v, 20, 30); x += w; }
      g.fillStyle = '#a8a39a'; g.fillRect(0, 640, W, 160); g.fillStyle = '#d0cabe'; g.fillRect(0, 712, W, 88);
      for (let i = 0; i < 5; i++) { const x = 90 + i * 215, r = rnd.of(70, 100); g.fillStyle = '#6c5a48'; g.fillRect(x - 7, 500, 14, 180); for (let k = 0; k < 16; k++) { g.fillStyle = rnd.pick(['#7f9d5c', '#93ad6b', '#6b8a50']); g.beginPath(); g.arc(x + rnd.of(-r, r) * 0.7, 430 + rnd.of(-r, r) * 0.8, r * 0.45, 0, 7); g.fill(); } }
      for (const [x, c] of [[250, '#b5443a'], [640, '#e8e8e8'], [850, '#34506e']]) { g.fillStyle = c; g.beginPath(); g.roundRect(x, 652, 150, 38, 14); g.fill(); g.beginPath(); g.roundRect(x + 28, 628, 88, 34, 14); g.fill(); }
    });
  });
  // A lit room behind a window: things on stands, somebody will buy them tomorrow
  const room = canvasTexture(1024, 640, (g, W, H) => {
    const rnd = dice(61), s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#fff4e0'); s.addColorStop(0.7, '#d9c5aa'); s.addColorStop(1, '#8a735a'); g.fillStyle = s; g.fillRect(0, 0, W, H);
    blurred(g, W, H, 2, g => {
      g.fillStyle = 'rgba(110,84,58,.55)'; for (const y of [170, 290, 410]) g.fillRect(60, y, W - 120, 10); for (const y of [170, 290, 410]) for (let x = 76; x < W - 110; x += rnd.of(34, 80)) { const h = rnd.of(26, 84); g.fillStyle = rnd.pick([...BRIGHT, '#efe2cb', '#c9b08c', '#8fa7a0']); g.fillRect(x, y - h, rnd.of(18, 44), h); }
      for (const x of [230, 500, 780]) { g.fillStyle = '#f3eadb'; g.fillRect(x - 60, 520, 120, 120); g.fillStyle = rnd.pick(BRIGHT); g.beginPath(); g.ellipse(x, 474, 40, 50, 0, 0, 7); g.fill(); }
    });
  });
  const stripes = canvasTexture(256, 256, (g, n) => { g.fillStyle = '#d8a61c'; g.fillRect(0, 0, n, n); g.fillStyle = '#151515'; for (let k = -n; k < n; k += n / 2) { g.beginPath(); g.moveTo(k, n); g.lineTo(k + n / 4, n); g.lineTo(k + n * 1.25, 0); g.lineTo(k + n, 0); g.fill(); } }); stripes.wrapS = stripes.wrapT = THREE.RepeatWrapping; stripes.repeat.set(2.6, 2.6);
  const clear = o => new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: 0.03, metalness: 0.1, envMapIntensity: 1.5, ...o });
  return sheltered({
    terrazzo, stone, tile, carpet, steel, grooves, slats: slatsOf, cloth,
    plaster: paint, oak: photo('timber', { vertexColors: true, tone: [0.98, 0.94, 0.88], close: 0.4, along: [0.12, 1] }), parquet: photo('parquet', { vertexColors: true, tone: [0.52, 0.38, 0.25], sharp: 12, close: 0.3, roughness: 1.6 }), bark: photo('bark', { vertexColors: true, tone: [0.5, 0.42, 0.34] }),
    white: plain({ color: '#e9e6df', roughness: 0.8 }), satin: plain({ roughness: 0.38 }), paper: plain({ roughness: 0.65 }), china: plain({ roughness: 0.2 }), petal: plain({ roughness: 0.7 }), soil: plain({ color: '#33261c', roughness: 0.95 }), dark: plain({ color: '#1d1e20', roughness: 0.7 }), rubber: plain({ color: '#17181a', roughness: 0.75 }), brass: plain({ color: '#c89a4e', metalness: 0.95, roughness: 0.3 }),
    smoke: plain({ roughness: 0.12, metalness: 0.2 }), pane: clear({ color: '#cfe2dc', opacity: 0.16, side: THREE.DoubleSide }), rail: clear({ color: '#bfe0d6', opacity: 0.2, side: THREE.DoubleSide }),
    leaves: twigs('leaf'), leaf: new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.5 }), stripes: plain({ map: stripes, roughness: 0.5 }), tape: plain({ map: stripes, roughness: 0.6, side: THREE.DoubleSide }),
    poster: shine(1, 1, 1, { map: posters }), sign: shine(1.15, 1.15, 1.15, { map: signs }), menu: shine(1, 1, 1, { map: menu }), drinks: shine(1.25, 1.25, 1.25, { map: bottles }), picture: plain({ map: pictures, roughness: 0.5 }), banner: plain({ map: banners, roughness: 0.85 }), street: shine(1.5, 1.5, 1.5, { map: street }), window: shine(0.95, 0.9, 0.82, { map: room, vertexColors: true }),
    glow: shine(5, 4.6, 4), warm: shine(6, 4.3, 2.5), line0: shine(0.7, 2.6, 2.4), line1: shine(3, 1.3, 0.6)
  }, [[WEST, -Z, EAST, -EDGE, LOW], [-EAST, EDGE, -WEST, Z, LOW]], 0.5);
}
