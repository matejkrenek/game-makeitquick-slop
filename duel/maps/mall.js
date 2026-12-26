// Map of the duel: a shopping mall by day, 34 x 22 m, made for chaining moves. An atrium under a glass roof, two shops on each side of it, over them a gallery with an escalator and railings to go over, a bridge across.
// Shop windows and railings are glass: a bullet breaks it, and so does who runs into it. It stays broken for the whole match.
// Where everything stands, how high it is and which moves go over it is in mall/plan.js, this file only draws it, with goods, seats and lit windows from mall/ too. Names, posters and prints come from tools/mall. Both halves are equal, turned around the middle, only colours and names on the shops say which one it is
import * as THREE from 'three';
import { clearGlass, createAfar, createMotes, makeSurface, pace, rough, tiled } from 'engine';
import { photo } from './surfaces/photo.js';
import { blend, blurred, canvasTexture, chamfer, createKit, dice, lamp, many, sheltered, sky, soft, sunlight, upright } from './large/kit.js';
import { tree, twigs } from './large/trees.js';
import { SHELVES, TONES, caseOf, can, folded, hung as hangs, onTop, shoe, shoeBox, toy } from './mall/goods.js';
import { bench, china, cup, espresso, machine, pouffe, sofa } from './mall/furniture.js';
import { POSTERS, flat, sheet, signOf } from './mall/pictures.js';
import { DEEP, HIGH, room } from './mall/windows.js';
import { APART, AREA, CORE, DECK, EDGE, EDGES, HALF, LINES, ROOF, SHOP, SPAWNS, START, STEP, SURFACES, TREAD, UP, X, Z } from './mall/plan.js';

const { PI, sin, cos, abs, min, max, floor } = Math;
const SUN = [0.34, 0.86, 0.3], LOW = UP - DECK, WEST = -9.2, EAST = 9;   // where the sun is, the ceiling under the gallery, both ends of the shops
const OAK = '#c9a273', STEEL = '#3c4144', STONE = '#e6ddcf', WHITE = '#f1eee8', ACCENT = ['#1d8c86', '#d2603a'];
// Shops upstairs, with a lit window where one is in the middle, and the two below. All the names are made up, see tools/mall/art.html
const UPSTAIRS = [['hale', 'ratosgames', 'lexiik', 'cassette'], ['rivet', 'honzig', 'mrkvicka', 'back']], BELOW = [['moth', 'quill'], ['vanterro', 'toylark']], LIT = [['#ffe2b8', '#dfeeff'], ['#e6fff2', '#fff0cf']];
const GLASS = 0.1, WINDOW = i => [WEST + (i + 0.5) * (EAST - WEST) / 4, (EAST - WEST) / 4 - 0.9];   // a lit window begins so high over the gallery, the middle and the width of the one over shop i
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
  const rest = pace(), { scene } = stage, afar = createAfar(), kit = createKit(stage, m, base, { afar, quiet: ['marble', 'tile', 'parquet', 'carpet', 'sign', 'art', 'print', 'knit', 'linen', 'paper', 'china', 'trim', 'pane', 'rail', 'glass', 'vinyl', 'lens', 'mirror', 'lit', 'pole', 'glow', 'warm'] }), plants = [];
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
  scene.userData.afar = afar;   // goods in the shops across the hall are drawn simpler
  green(kit, scene, m, plants);

  // ---- Light: the sun through the roof, in the shops lamps
  const sun = sunlight(scene, '#ffeccd', 5.2, SUN, [X, Z], { high: ROOF + 1.2 });
  scene.add(new THREE.HemisphereLight('#e6efff', '#b8a48c', 0.95));
  scene.environmentIntensity = 0.75;
  for (const s of [-1, 1]) {
    lamp(scene, new THREE.Vector3(s * -4.8, 2.3, s * -9.2), '#ffd9a6', 13, 7); lamp(scene, new THREE.Vector3(s * 4.6, 2.3, s * -9.2), '#ffe6c4', 13, 7);
    lamp(scene, new THREE.Vector3(s * -2.3, 2.2, 0), '#ffc684', 6, 4.5); lamp(scene, new THREE.Vector3(s * -0.1, UP + 2.6, s * -4.9), '#fff0d8', 11, 6);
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
    const { w, h, d, at: [x, , z], side } = o, books = +(x > 0), back = z - d / 2, rnd = dice(70 + side * 9 + books), bays = Math.round(w / 1.2);
    stop(kit, o);
    kit.box('dark', w - 0.04, h - 0.04, 0.05, [x, 0, back + 0.03], { edge: 0 });
    for (let i = 0; i <= bays; i++) kit.box('veneer', 0.04, h, d, [x - w / 2 + 0.02 + i * (w - 0.04) / bays, 0, z], { uv: 'grain', edge: 0.004, tint: OAK });
    const levels = 5, gap = (h - 0.1) / levels, coats = i => !books && !side && i % 3 === 1; for (let j = 0; j <= levels; j++) for (let i = 0; i < bays; i++) if (!coats(i) || j < 1 || j > 4) kit.box('veneer', (w - 0.04) / bays - 0.03, 0.03, d - 0.01, [x - w / 2 + 0.02 + (i + 0.5) * (w - 0.04) / bays, 0.06 + j * gap, z], { uv: 'grain', edge: 0.004, tint: OAK });
    for (let i = 0; i < bays; i++) {
      const x0 = x - w / 2 + 0.06 + i * (w - 0.04) / bays, x1 = x0 + (w - 0.04) / bays - 0.08;
      if (coats(i)) { const y = 0.09 + 4 * gap - 0.09; kit.put('steel', new THREE.CylinderGeometry(0.012, 0.012, x1 - x0 + 0.04, 10).rotateZ(PI / 2), [(x0 + x1) / 2, y, z + 0.02], { tint: '#c9cdcd' }); let tint = rnd.pick(TONES[0]); for (let u = x0 + 0.06; u < x1 - 0.03; u += rnd.of(0.062, 0.085)) { if (rnd() < 0.3) tint = rnd.pick(TONES[0]); hangs(kit, rnd, rnd() < 0.6 ? 'linen' : 'knit', [u, y, z + 0.02], rnd.of(0.8, 1.1), tint); } for (let u = x0 + 0.2; u < x1 - 0.1; u += 0.3) shoe(kit, [u, 0.09, z + 0.05], 0.3, rnd.pick(TONES[0])); }
      for (let j = 0; j < levels; j++) if (!coats(i) || j === 4) SHELVES[2 * books + side](kit, rnd, x0, x1, 0.09 + j * gap, z, gap - 0.06, j);
    }
  },
  table(kit, o) {
    const { w, h, d, at: [x, , z], side } = o, rnd = dice(31 + side);
    stop(kit, o);
    kit.box('veneer', w, 0.05, d, [x, h - 0.07, z], { uv: 'grain', tint: OAK }); kit.box('veneer', w - 0.06, 0.04, d - 0.06, [x, 0.12, z], { uv: 'grain', tint: OAK });
    for (const s of [-1, 1]) for (const t of [-1, 1]) kit.box('steel', 0.05, h - 0.06, 0.05, [x + s * (w / 2 - 0.05), 0, z + t * (d / 2 - 0.05)], { tint: STEEL, edge: 0.005 });
    kit.box('dark', w - 0.24, h - 0.24, d - 0.2, [x, 0.14, z], { edge: 0 });
    if (side) { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) shoeBox(kit, (i * 3 + j) % 4, [x + s * (w / 2 - 0.12), 0.16 + j * 0.121, z - d / 2 + 0.26 + i * 0.39], s * PI / 2); } else for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const tint = rnd.pick(TONES[0]); for (let j = 0; j < 6; j++) folded(kit, i % 2 ? 'knit' : 'linen', 0.32, 0.078, 0.24, [x + s * (w / 2 - 0.16), 0.16 + j * 0.077, z - d / 2 + 0.27 + i * 0.385], { tint: rnd() < 0.8 ? tint : rnd.pick(TONES[0]), turn: s * PI / 2 }); }
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
      const at = [x + s * 0.21, h - 0.02, z - d / 2 + 0.24 + i * 0.4], tint = rnd.pick(TONES[side]);
      if (!side) { onTop(kit, i % 2 ? 'knit' : 'linen', 0.32, 0.04, 0.33, at, { turn: s * PI / 2 + rnd.of(-0.05, 0.05), tint }); continue; }
      kit.box('satin', 0.3, 0.012, 0.32, at, { tint: '#f4f1ea', edge: 0.004 }); for (const t of [-1, 1]) shoe(kit, [at[0], h - 0.008, at[2] + t * 0.07], s * PI / 2 + rnd.of(-0.1, 0.1), tint, rnd.pick(['#ffffff', '#1c1c1e', '#ffcf33']));
    }
    saleCard(kit, [x, h - 0.02, z], PI / 2, side);
  },
  seat(kit, o) { stop(kit, o); pouffe(kit, o); },
  till(kit, o) {
    const { w, h, d, at: [x, , z], side } = o; stop(kit, o);
    slats(kit, x, 0, z, w - 0.06, h - 0.05, d - 0.06, OAK); kit.box('marble', w + 0.04, 0.05, d + 0.04, [x, h - 0.05, z], { edge: 0.01 });
    kit.box('dark', 0.05, 0.22, 0.34, [x + 0.12, h + 0.05, z - 0.55], { turn: [0, 0.2, 0.18] }); kit.box('steel', 0.05, 0.08, 0.05, [x + 0.12, h, z - 0.55], { tint: STEEL, edge: 0 }); kit.put('art', flat('signs', 'receipt', 0.08, 0.18).rotateX(-PI / 2), [x + 0.1, h + 0.002, z - 0.25], { uv: 'own', turn: 0.4 }); cup(kit, [x - 0.12, h, z + 0.62]); toy(kit, side ? 0 : 5, 0.2, [x - 0.02, h, z + 0.36], 1.9);
  },
  deck(kit, o) {
    const { w, h, d, at: [x, y, z], side } = o; stop(kit, o);
    kit.box('white', w, h - 0.02, d - 0.05, [x, y, z - 0.02], { edge: 0 }); kit.box('tile', w, 0.02, d, [x, y + h - 0.02, z], { edge: 0 });
    fascia(kit, w, [x, y, z + d / 2], 0, side);
    for (let i = 0; i < 9; i++) downlight(kit, x - w / 2 + (i + 0.5) * w / 9, y, z);
    // The open end of it: a stripe on the floor and a tape somebody tore down
    kit.box('tape', 0.14, 0.004, d - 0.1, [EAST - 0.1, y + h, z], { edge: 0 }); fascia(kit, d, [EAST, y, z], PI / 2, side);
    for (const s of [-1, 1]) { kit.box('steel', 0.05, 1, 0.05, [EAST - 0.05, UP, z + s * (d / 2 - 0.12)], { tint: '#d8a72a', edge: 0.005 }); }
    kit.within([EAST - 0.05, UP + 0.44, z - d / 2 + 0.55], PI / 2, () => { for (const q of [0, PI]) kit.put('art', flat('signs', 'tapeline', 1.12, 0.1, [0, 0, 0.52, 1]), [0, 0, q ? -0.002 : 0.002], { uv: 'own', turn: [0, q, q ? 0.7 : -0.7] }); });
  },
  slab(kit, o) {
    const { w, h, d, at: [x, y, z], side } = o; stop(kit, o);
    kit.box('white', w, h, d, [x, y, z], { edge: 0 });
    // Rails with spots
    for (const u of [-9.85, -8.5]) { kit.box('dark', w - 0.8, 0.035, 0.04, [x, y - 0.035, u], { edge: 0 }); for (let i = 0; i < 12; i++) { const v = x - w / 2 + 0.9 + i * (w - 1.8) / 11, t = u < -9 ? -0.7 : 0.7; kit.put('dark', new THREE.CylinderGeometry(0.045, 0.045, 0.14, 12), [v, y - 0.12, u + sin(t) * 0.03], { turn: [-t, 0, 0] }); kit.put('warm', new THREE.CircleGeometry(0.036, 12).rotateX(PI / 2), [v, y - 0.12 - cos(t) * 0.072, u + sin(t) * 0.085], { turn: [-t, 0, 0], uv: 'own' }); } }
  },
  // A wall with two lit windows in it: they can be broken, the room behind them is only for looking
  upper(kit, o) {
    const { h, d, at: [, y, z] } = o, wall = (x0, x1, y0, y1) => kit.block('plaster', x1 - x0, y1 - y0, d, [(x0 + x1) / 2, y0, z], 'concrete', { walk: false, edge: 0, tint: WHITE, breaks: { color: BROKEN, closed: [true, true, true, true, false, true] } });
    stop(kit, o, { shot: false });
    let x = WEST; for (const i of [1, 2]) { const [at, w] = WINDOW(i); wall(x, at - w / 2, y, y + h); wall(at - w / 2, at + w / 2, y, y + GLASS); wall(at - w / 2, at + w / 2, y + GLASS + HIGH, y + h); x = at + w / 2; } wall(x, EAST, y, y + h);
  },
  bridge(kit, o) {
    const { w, h, d, at: [x, y, z] } = o; stop(kit, o);
    kit.box('white', w - 0.05, h - 0.02, d, [x, y, z], { edge: 0 }); kit.box('tile', w, 0.02, d, [x, y + h - 0.02, z], { edge: 0 });
    for (const s of [0, 1]) kit.within([0, 0, 0], s * PI, () => { fascia(kit, d, [w / 2, y, 0], PI / 2, s); for (const v of [-3.6, -2]) downlight(kit, 0, y, v); });
  },
  // Pillar under the bridge with the bar of a coffee shop
  core(kit, o) {
    const { w, h, d, at: [x, y, z] } = o; stop(kit, o); slats(kit, x, y, z, w - 0.06, h, d - 0.06, '#7a5636');
    for (const s of [0, 1]) kit.within([0, 0, 0], s * PI, () => {
      kit.box('dark', 0.05, 0.86, 1.72, [-w / 2 - 0.01, 1.72, 0], { edge: 0.008 }); kit.put('sign', flat('signs', 'menu', 1.64, 0.78), [-w / 2 - 0.04, 2.15, 0], { turn: -PI / 2, uv: 'own' });
      kit.box('veneer', 0.42, 0.05, 1.8, [-w / 2 - 0.18, 0.86, 0], { uv: 'grain', tint: '#7a5636' }); kit.box('veneer', 0.38, 0.86, 1.76, [-w / 2 - 0.17, 0, 0], { uv: 'grain', edge: 0.004, tint: '#8f6a48' }); espresso(kit, [-w / 2 - 0.2, 0.91, 0.42], -PI / 2);

      const rnd = dice(8 + s); for (let i = 0; i < 7; i++) china(kit, [-w / 2 - 0.09, 0.91 + (i % 3 === 2 ? 0.073 : 0), -0.82 + floor(i / 1.5) * 0.11], rnd.pick(['#f6f1e8', '#e8d7c0', '#2c4a46', '#c2603f'])); for (let i = 0; i < 3; i++) can(kit, [4, 2, 0][i], [-w / 2 - 0.3, 0.91, -0.78 + i * 0.1], i);
      // A dome with the last piece of cheese cake
      kit.put('china', upright([[0, 0], [0, 0.13], [0.012, 0.14], [0.018, 0]], 24, 0.002), [-w / 2 - 0.2, 0.91, -0.22], { tint: '#f6f1e8' }); kit.put('glass', new THREE.SphereGeometry(0.125, 22, 10, 0, 7, 0, PI / 2), [-w / 2 - 0.2, 0.93, -0.22], { scale: [1, 1.1, 1] }); kit.put('satin', new THREE.CylinderGeometry(0.1, 0.1, 0.06, 5, 1, false, 0, 0.8), [-w / 2 - 0.23, 0.96, -0.27], { tint: '#f1d68a' });
      kit.put('sign', signOf('slop', 1.5, 0.22), [0, 2.5, -d / 2 - 0.012], { turn: PI, uv: 'own' });
    });
  },
  rail(kit, o) { const { w, h, d, at } = o; kit.box('steel', w, h, d, at, { edge: 0.014, tint: '#c4c8c8' }); stop(kit, o); },
  glass(kit, { w, h, d, at: [x, y, z], of }) {
    const along = w > d, long = max(w, d), size = (l, hi, t) => along ? [l, hi, t] : [t, hi, l], put = u => along ? [x + u, 0, z] : [x, 0, z + u];
    if (of === 'rail') kit.pane('rail', w, h, d, [x, y, z], { teeth: 'bottom' });
    // White letters on the shop windows: when they are open and what to do with the door
    else kit.pane('pane', w, h, d, [x, y, z], { holds: 2, on: add => { if (!along) return; const [id, wide, u] = x < -6 || x > 5 ? ['hours', 0.62, 0.95] : ['pull', 0.3, -1.1], high = wide * (id === 'hours' ? 280 / 380 : 120 / 180); add('vinyl', flat('signs', id, wide, high), [x + u, 1.5, z + d / 2 + 0.002], { uv: 'own' }); } });
    if (of === 'rail') { for (const u of [-0.42, 0.42]) { const [a, , b] = put(u); kit.box('steel', ...size(0.07, 0.09, 0.05), [a, UP, b], { edge: 0.006, tint: '#9da3a3' }); } return; }
    for (const s of [-1, 1]) { const [a, , b] = put(s * (long / 2 - 0.02)); kit.box('steel', ...size(0.04, h, 0.07), [a, 0, b], { edge: 0.005, tint: STEEL }); }
    kit.box('steel', ...size(long, 0.035, 0.08), [x, 0, z], { edge: 0.005, tint: STEEL });
  },
  tub(kit, o) {
    const { w, h, d, at: [x, y, z], plants, tree: grows } = o; stop(kit, o);
    kit.box('stone', w, h - 0.05, d, [x, y, z], { edge: 0.02, tint: '#d9cfc0' }); for (const s of [-1, 1]) { kit.box('veneer', 0.16, 0.05, d, [x + s * (w / 2 - 0.08), y + h - 0.05, z], { uv: 'grain', tint: OAK }); kit.box('veneer', w - 0.32, 0.05, 0.12, [x, y + h - 0.05, z + s * (d / 2 - 0.06)], { uv: 'grain', tint: OAK }); }
    kit.box('soil', w - 0.3, 0.03, d - 0.22, [x, y + h - 0.06, z], { edge: 0 });
    const n = Math.round(w * d * 11); for (let i = 0; i < n; i++) plants.push([kit.place(x + (kit.rnd() - 0.5) * (w - 0.42), y + h - 0.05, z + (kit.rnd() - 0.5) * (d - 0.34)), grows ? 0.3 : 0.36]);
  },
  tree(kit, { h, at: [x, y, z], w, side }) {
    kit.solid(w, h, w, [x, y, z], 'wood');
    kit.within([x, y - 0.05, z], side * 2, () => tree(kit, { names: { bark: 'bark', leaves: 'leaves' }, high: 5.5, thick: 0.085, from: 0.5, wide: 1.25, n: 130, size: 0.7, tints: ['#5f8f45', '#7ba653', '#4c7a3c', '#8cb35e'], seed: 5 + side, boughs: 6, bark: '#cbb79c' }));
    kit.hide(1.7, 2, 1.7, [x, 3.6, z]);
  },
  bench(kit, o) { stop(kit, o); bench(kit, o); },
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
    kit.put('smoke', slab([[x0 - 0.4, 0.24], [x0 - 0.1, 0.24], [x1, UP + 0.12], [x1, UP + 1], [x0 - 0.05, 1.06], [x0 - 0.4, 1.0]], 0.05), [0, 0, z], { tint: '#6f8a84' });
    for (let i = 1; i < 5; i++) { const u = x0 + (x1 - x0) * i / 5; kit.box('steel', 0.02, 0.8, 0.056, [u, 0.24 + (UP - 0.12) * (u - x0 + 0.1) / (x1 - x0 + 0.1) + 0.02, z], { edge: 0, tint: '#9da3a3' }); }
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
    for (const s of [-1, 1]) for (let j = 0; j < 3; j++) { for (let i = 0; i < 9; i++) caseOf(kit, rnd, [x - 0.4 + i * 0.1, 0.275 + j * 0.24, z + s * (d / 2 - 0.03)], s > 0 ? 0 : PI); for (let i = 0; i < 7; i++) caseOf(kit, rnd, [x + s * (w / 2 - 0.03), 0.275 + j * 0.24, z - 0.33 + i * 0.11], s * PI / 2); }
    kit.put('art', flat('signs', 'lost', 0.21, 0.29).rotateX(-PI / 2), [x + 0.2, h + 0.002, z + 0.1], { uv: 'own', turn: 0.3 });
  },
  // A wire box with things of a sale
  bin(kit, o) {
    const { w, h, d, at: [x, , z], side } = o, rnd = dice(23 + side), top = h - 0.1; stop(kit, o, { hollow: 0.002 });
    for (const y of [0.08, 0.34, 0.6, top]) for (const s of [-1, 1]) { kit.box('steel', w, 0.022, 0.022, [x, y, z + s * (d / 2 - 0.011)], { edge: 0, tint: '#aeb4b4' }); kit.box('steel', 0.022, 0.022, d, [x + s * (w / 2 - 0.011), y, z], { edge: 0, tint: '#aeb4b4' }); }
    for (let i = 0; i <= 8; i++) for (const s of [-1, 1]) { const u = (i / 8 - 0.5) * (w - 0.02); kit.box('steel', 0.012, top, 0.012, [x + u, 0.02, z + s * (d / 2 - 0.011)], { edge: 0, tint: '#aeb4b4' }); kit.box('steel', 0.012, top, 0.012, [x + s * (w / 2 - 0.011), 0.02, z + u], { edge: 0, tint: '#aeb4b4' }); }
    kit.box('dark', w - 0.14, 0.4, d - 0.14, [x, 0.1, z], { edge: 0 });
    for (let i = 0; i < 46; i++) folded(kit, rnd() < 0.5 ? 'knit' : 'linen', rnd.of(0.24, 0.36), rnd.of(0.07, 0.12), rnd.of(0.2, 0.32), [x + rnd.of(-0.29, 0.29), 0.42 + (i / 46) * 0.32, z + rnd.of(-0.29, 0.29)], { turn: [rnd.of(-0.4, 0.4), rnd() * 6, rnd.of(-0.4, 0.4)], tint: rnd.pick(TONES[side]) });
    for (const s of [-1, 1]) { kit.box('paper', 0.3, 0.19, 0.006, [x + s * 0.2, h - 0.24, z + s * (d / 2 + 0.004)], { edge: 0, tint: '#f4efe4' }); kit.put('art', flat('signs', side ? 'sale2' : 'sale', 0.29, 0.181), [x + s * 0.2, h - 0.145, z + s * (d / 2 + 0.0085)], { uv: 'own', turn: s > 0 ? 0 : PI }); }
  },
  // A cart with flowers
  cart(kit, o) {
    const { w, h, d, at: [x, , z], side, plants } = o; stop(kit, o);
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) kit.box('veneer', 0.03, 0.095, d - 0.02, [x + s * (w / 2 - 0.02), 0.3 + i * 0.1, z], { uv: 'grain', tint: i % 2 ? '#a9794c' : '#b98a5a' });
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) kit.box('veneer', w - 0.02, 0.095, 0.03, [x, 0.3 + i * 0.1, z + s * (d / 2 - 0.02)], { uv: 'grain', tint: i % 2 ? '#b98a5a' : '#a9794c' });
    kit.box('dark', w - 0.08, 0.2, d - 0.08, [x, 0.24, z], { edge: 0 }); kit.box('soil', w - 0.1, 0.03, d - 0.1, [x, 0.8, z], { edge: 0 });
    for (const t of [-1, 1]) for (const s of [-1, 1]) wheel(kit, x + s * (w / 2 - 0.04), 0.24, z + t * (d / 2 - 0.42), 0.24);
    const rnd = dice(3 + side); for (let i = 0; i < 26; i++) plants.push([kit.place(x + rnd.of(-0.28, 0.28), 0.8, z + rnd.of(-0.8, 0.8)), 0.24]);
    for (let i = 0; i < 90; i++) kit.put('petal', new THREE.IcosahedronGeometry(rnd.of(0.02, 0.038), 0).scale(1, 0.6, 1), [x + rnd.of(-0.33, 0.33), rnd.of(0.9, 1.03), z + rnd.of(-0.86, 0.86)], { tint: rnd.pick(side ? ['#f0a04a', '#f6d35c', '#e96a3c', '#fff3df'] : ['#e58aa8', '#f7e9ef', '#b863a8', '#f3c1cf']) });
  },
  // Hangs from the bridge on two thin bars, one slides under it
  board(kit, o) {
    const { w, h, d, at: [x, y, z] } = o; stop(kit, o, { hollow: 0.003 });
    kit.box('satin', w, h, d, [x, y, z], { tint: '#e5b51d', edge: 0.012 }); for (const s of [-1, 1]) { kit.put('sign', signOf('mind', d - 0.04, h - 0.03), [x + s * (w / 2 + 0.003), y + h / 2, z], { turn: s * PI / 2, uv: 'own' }); kit.box('steel', 0.022, LOW - y - h, 0.022, [x, y + h, z + s * (d / 2 - 0.25)], { edge: 0, tint: STEEL }); }
  },
  bar(kit, o) {
    const { w, h, d, at: [x, , z] } = o; stop(kit, o);
    slats(kit, x, 0.08, z, w - 0.1, h - 0.14, d - 0.1, '#9a6f49'); cup(kit, [x + 0.1, h, z + 1.45]); china(kit, [x - 0.1, h, z - 1.3], '#f6f1e8'); kit.put('art', flat('signs', 'receipt', 0.08, 0.18).rotateX(-PI / 2), [x, h + 0.002, z - 1.42], { uv: 'own', turn: 1.3 }); kit.box('dark', w - 0.16, 0.08, d - 0.16, [x, 0, z], { edge: 0 }); kit.box('black', w + 0.06, 0.06, d + 0.06, [x, h - 0.06, z], { edge: 0.014 });
    kit.box('warm', 0.012, 0.012, d - 0.2, [x - w / 2 + 0.02, h - 0.075, z], { edge: 0, uv: 'own' });
    for (const v of [-1.2, 0, 1.2]) { kit.put('dark', new THREE.CylinderGeometry(0.006, 0.006, ROOF - 2.55, 5), [x, (ROOF + 2.55) / 2, z + v]); kit.put('brass', upright([[0, 0.17], [0.05, 0.165], [0.17, 0.05], [0.24, 0.025], [0.24, 0]], 24, 0.003), [x, 2.32, z + v]); kit.put('warm', new THREE.CircleGeometry(0.14, 20).rotateX(PI / 2), [x, 2.335, z + v], { uv: 'own' }); }
  },
  sofa(kit, o) { stop(kit, o); sofa(kit, o); },
  booth(kit, o) {
    const { w, h, d, at: [x, , z], side } = o; stop(kit, o, { hollow: 0.003 });
    kit.box('satin', w, h, d, [x, 0, z], { tint: ACCENT[side], edge: 0.03 }); kit.box('steel', w + 0.03, 0.1, d + 0.03, [x, 0, z], { tint: STEEL });
    for (const s of [-1, 1]) { kit.put('sign', signOf('photo', d - 0.14, 0.2), [x + s * (w / 2 + 0.004), h - 0.2, z], { turn: s * PI / 2, uv: 'own' }); kit.box('dark', 0.012, 1.24, 0.72, [x + s * (w / 2 + 0.002), 0.44, z], { edge: 0 }); for (let i = 0; i < 8; i++) kit.put('art', faces((i * 3 + side) % 8, 0.25), [x + s * (w / 2 + 0.01), 0.61 + (i % 4) * 0.3, z + (i < 4 ? -0.17 : 0.17)], { turn: s * PI / 2, uv: 'own' }); }
    for (const s of [-1, 1]) {
      const front = z + s * (d / 2 + 0.004), turn = s > 0 ? 0 : PI;
      kit.put('sign', signOf('photo', w - 0.16, 0.26), [x, h - 0.2, front], { turn, uv: 'own' });
      const g = new THREE.PlaneGeometry(0.62, 1.4, 30, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.02 + 0.02 * sin(p.getX(i) * 52)); g.computeVertexNormals(); kit.put('linen', g, [x - s * 0.3, 1.02, front], { turn, tint: '#7d2430' }); kit.put('sign', signOf('booth', 0.62, 0.075), [x - s * 0.3, 0.3, front + s * 0.05], { turn, uv: 'own' });
      kit.box('dark', 0.5, 0.9, 0.012, [x + s * 0.36, 0.72, front], { edge: 0 }); for (let i = 0; i < 4; i++) kit.put('art', faces((i + (s > 0 ? 0 : 4) + side) % 8, 0.17), [x + s * 0.36, 0.85 + i * 0.205, front + s * 0.008], { turn, uv: 'own' });
    }
  },
  stage(kit, o) {
    const { w, h, d, at: [x, , z], side } = o; stop(kit, o);
    kit.box('dark', w, h - 0.05, d, [x, 0, z], { edge: 0 }); const n = 14; for (let i = 0; i < n; i++) kit.box('veneer', w, 0.05, d / n - 0.006, [x, h - 0.05, z - d / 2 + (i + 0.5) * d / n], { uv: 'grain', edge: 0.003, tint: i % 3 ? '#a87c52' : '#b88b5e' });
    kit.within([x, 0, z + d / 2 - 0.02], 0, () => slats(kit, 0, 0, 0, w, h - 0.06, 0.05, '#8c6644')); kit.within([x - w / 2 + 0.02, 0, z], PI / 2, () => slats(kit, 0, 0, 0, d, h - 0.06, 0.05, '#8c6644'));
    kit.box('glow', w, 0.014, 0.012, [x, h - 0.075, z + d / 2 + 0.012], { edge: 0, uv: 'own' });
    // A curtain behind it and what plays there on Saturdays
    const g = new THREE.PlaneGeometry(w - 0.2, 4.1, 150, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.09 * sin(p.getX(i) * 13) + 0.03 * sin(p.getX(i) * 31)); g.computeVertexNormals(); kit.put('curtain', g, [x, h + 2.05, z - d / 2 + 0.14], { tint: side ? '#8f3b26' : '#1b5f5d' }); kit.box('steel', w, 0.08, 0.08, [x, h + 4.1, z - d / 2 + 0.14], { tint: STEEL });
  },
  step(kit, o) {
    const { w, h, d, at: [x, , z] } = o, front = z + d / 2; for (const wall of stop(kit, o).walls) wall.stair = true;
    kit.box('veneer', w, 0.04, 0.32, [x, h - 0.04, front - 0.15], { uv: 'grain', tint: '#b88b5e' }); kit.box('dark', w - 0.04, h - 0.04, d - 0.02, [x, 0, z - 0.01], { edge: 0 }); kit.box('satin', w - 0.1, 0.004, 0.03, [x, h, front - 0.03], { edge: 0, tint: '#e0b02c' });
  },
  machine(kit, o) { stop(kit, o, { hollow: 0.004 }); machine(kit, o); }
};
// A small card with a price nobody understands, on a foot
function saleCard(kit, at, turn, side) { kit.within(at, turn, () => { kit.box('steel', 0.1, 0.008, 0.07, [0, 0, 0], { tint: STEEL, edge: 0 }); kit.box('steel', 0.012, 0.1, 0.006, [0, 0, 0], { tint: STEEL, edge: 0 }); kit.box('paper', 0.24, 0.15, 0.004, [0, 0.1, 0], { edge: 0 }); for (const s of [0, PI]) kit.put('art', flat('signs', side ? 'sale2' : 'sale', 0.24, 0.15), [0, 0.175, s ? -0.003 : 0.003], { uv: 'own', turn: s }); }); }

// ---- Parts of the building ----
// Narrow boards that stand beside each other, on all four sides of a box
function slats(kit, x, y, z, w, h, d, tint) {
  kit.box('dark', w - 0.03, h, d - 0.03, [x, y, z], { edge: 0 });
  for (const [long, deep, turn] of [[w, d, 0], [d, w, PI / 2]]) { if (long < 0.12) continue; const n = Math.round(long / 0.075); kit.within([x, y, z], turn, () => { for (let i = 0; i < n; i++) for (const s of deep < 0.12 ? [1] : [-1, 1]) kit.box('veneer', long / n - 0.022, h, 0.022, [-long / 2 + (i + 0.5) * long / n, 0, s * (deep / 2 - 0.004)], { uv: 'grain', edge: 0, tint }); }); }
}
// The front of the gallery: wood with a line of light under it
function fascia(kit, long, [x, y, z], turn, side) {
  kit.within([x, y, z], turn, () => { kit.box('veneer', long, DECK - 0.03, 0.045, [0, 0.015, -0.02], { uv: 'grain', edge: 0.004, tint: OAK }); kit.box('steel', long, 0.03, 0.06, [0, DECK - 0.026, -0.022], { edge: 0.005, tint: STEEL }); kit.box(side ? 'line1' : 'line0', long, 0.022, 0.012, [0, 0.03, 0.005], { edge: 0, uv: 'own' }); });
}
function downlight(kit, x, y, z) { kit.put('glow', new THREE.CircleGeometry(0.075, 20).rotateX(PI / 2), [x, y - 0.004, z], { uv: 'own' }); kit.put('steel', new THREE.TorusGeometry(0.085, 0.01, 5, 22).rotateX(PI / 2), [x, y - 0.002, z], { tint: '#d5d8d6' }); }
function wheel(kit, x, y, z, r) { kit.put('rubber', new THREE.TorusGeometry(r - 0.02, 0.02, 6, 26).rotateY(PI / 2), [x, y, z]); kit.put('steel', new THREE.CylinderGeometry(0.035, 0.035, 0.07, 12).rotateZ(PI / 2), [x, y, z], { tint: STEEL }); for (let i = 0; i < 4; i++) kit.put('veneer', new THREE.BoxGeometry(0.02, 2 * r - 0.06, 0.03), [x, y, z], { turn: [i * PI / 4, 0, 0], tint: '#8c6644' }); }

function floors(kit) {
  const lay = (name, x0, z0, x1, z1, tint, y = 0) => kit.put(name, new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-PI / 2), [(x0 + x1) / 2, y, (z0 + z1) / 2], { tint });
  lay('marble', -X, -4.75, X, 0, '#ffffff'); lay('tile', -X, -SHOP, X, -4.95, '#ffffff'); lay('black', -X, -4.95, X, -4.75, '#ffffff');
  lay('tile', -X, -Z, WEST, -SHOP, '#ffffff'); lay('tile', EAST, -Z, X, -SHOP, '#ffffff');
  lay('parquet', WEST, -Z, 0, -SHOP, '#ffffff'); lay('carpet', 0, -Z, EAST, -SHOP, '#3f5257');
  // Bands of dark stone and a thin line of brass around the middle of the atrium
  for (const [a, b, r] of [[6.9, 0, 0.12], [13.6, 0, 0.12]]) for (const s of [-1, 1]) kit.box('black', r, 0.003, 4.7, [s * a, 0, b - 2.35], { edge: 0 });
  kit.put('black', new THREE.RingGeometry(5.0, 5.16, 60, 1, 0, PI).rotateX(-PI / 2).scale(1, 1, 0.8), [0, 0.003, 0]); kit.put('brass', new THREE.RingGeometry(4.82, 4.86, 60, 1, 0, PI).rotateX(-PI / 2).scale(1, 1, 0.8), [0, 0.003, 0]);
}
// Outer walls. The ends of the atrium are glass from the floor to the roof, with the street behind it
function hull(kit, side) {
  const wall = (length, high, at, turn, y = 0) => kit.within(at, turn, () => kit.block('plaster', length, high, 0.3, [0, y, -0.15], 'concrete', { walk: false, edge: 0, tint: WHITE, breaks: { color: BROKEN, closed: [true, true, true, true, false, true] } }));
  wall(2 * X, ROOF, [0, 0, -Z], 0); wall(Z - EDGE, ROOF, [-X, 0, -(Z + EDGE) / 2], PI / 2); wall(Z - EDGE, ROOF, [-X, 0, (Z + EDGE) / 2], PI / 2);
  // Over the shops, behind the closed ones upstairs
  const back = SHOP + DEEP + 0.1, fill = (x0, x1, y0, y1, z0, z1) => kit.block('plaster', x1 - x0, y1 - y0, z1 - z0, [(x0 + x1) / 2, y0, (z0 + z1) / 2], 'concrete', { edge: 0, tint: WHITE });
  fill(WEST, EAST, UP, ROOF, -Z, -back); let from = WEST; for (const i of [1, 2]) { const [x, w] = WINDOW(i); fill(from, x - w / 2 - 0.03, UP, ROOF, -back, -SHOP - 0.3); fill(x - w / 2 - 0.03, x + w / 2 + 0.03, UP + GLASS + HIGH + 0.03, ROOF, -back, -SHOP - 0.3); from = x + w / 2 + 0.03; } fill(from, EAST, UP, ROOF, -back, -SHOP - 0.3);
  kit.within([-X, 0, 0], PI / 2, () => {
    const w = 2 * EDGE;
    kit.solid(w, ROOF, 0.3, [0, 0, -0.17], 'metal', { walk: false });
    kit.put('street', new THREE.PlaneGeometry(w, ROOF), [0, ROOF / 2, -0.012], { uv: 'own' });
    for (let i = 0; i <= 6; i++) kit.box('steel', 0.07, ROOF, 0.1, [-w / 2 + 0.035 + i * (w - 0.07) / 6, 0, 0.02], { tint: STEEL, edge: 0.006 });
    for (const y of [0, 2.45, 4.8, ROOF - 0.1]) kit.box('steel', w, 0.09, 0.09, [0, y, 0.018], { tint: STEEL, edge: 0.006 });
    for (const s of [-1, 1]) kit.box('steel', 0.03, 1.3, 0.05, [s * 0.14, 0.5, 0.09], { tint: '#d5d8d6' });
    kit.box('rubber', 3.4, 0.012, 1.6, [0, 0, 1], { edge: 0 });
    kit.put('sign', signOf('level', 1.8, 0.2), [3.4, 2.2, 0.075], { uv: 'own' });
  });
  poster(kit, [-X, 0.7, -7.9], PI / 2, side); poster(kit, [-X, 0.7, 7.9], PI / 2, 2 + side); poster(kit, [-X, 3.9, -7.9], PI / 2, 4 + side); poster(kit, [WEST, 3.7, -9.2], -PI / 2, 6 + side); poster(kit, [EAST, 3.7, -9.2], PI / 2, 5 - side * 2);
  // A closed shop in the corner behind the escalator
  front(kit, -15, -Z, 0, 2.6, side ? 'rivet' : 'back'); kit.box('stone', 2 * X, 0.14, 0.03, [0, 0, -Z + 0.012], { edge: 0.004, tint: '#8f877c' });
}
// A shop that is closed: a shutter, a frame and its name
function front(kit, x, z, y, w, name) {
  kit.box('slats', w, 2.35, 0.03, [x, y, z + 0.015], { edge: 0 }); for (const s of [-1, 1]) kit.box('steel', 0.09, 2.42, 0.1, [x + s * (w / 2), y, z + 0.05], { tint: STEEL, edge: 0.006 });
  kit.box('steel', w + 0.09, 0.62, 0.12, [x, y + 2.38, z + 0.06], { tint: STEEL, edge: 0.01 }); kit.put('sign', signOf(name, w - 0.06, 0.48), [x, y + 2.69, z + 0.126], { uv: 'own' });
}
// An advertisement in a frame with a light in it
function poster(kit, at, turn, i) { kit.within(at, turn, () => { kit.box('steel', 2.3, 2.84, 0.07, [0, 0, 0.035], { tint: STEEL, edge: 0.01 }); kit.put('poster', flat('posters', POSTERS[i], 2.16, 2.7), [0, 1.42, 0.074], { uv: 'own' }); }); }
function upstairs(kit, side) {
  const at = -SHOP;
  UPSTAIRS[side].forEach((name, i) => { const [x, w] = WINDOW(i); if (i === 1 || i === 2) shown(kit, x, at, w, name, LIT[side][i - 1], side * 2 + i); else front(kit, x, at, UP, w, name); });
  kit.box('stone', EAST - WEST, 0.12, 0.02, [(EAST + WEST) / 2, UP, at + 0.01], { edge: 0, tint: '#8f877c' });
}
// The same with a lit window
function shown(kit, x, z, w, name, tint, seed) {
  const y = UP + GLASS;
  kit.within([x, y, z - 0.03], 0, () => room(kit, name, w, tint, seed));
  kit.pane('pane', w - 0.06, HIGH, 0.03, [x, y, z - 0.016], { holds: 2 });
  for (const s of [-1, 1]) kit.box('steel', 0.07, 2.42, 0.08, [x + s * w / 2, UP, z + 0.03], { tint: STEEL, edge: 0.006 }); kit.box('steel', w, 0.1, 0.09, [x, UP, z + 0.035], { tint: STEEL, edge: 0.006 });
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
    for (const u of i ? [2.3, 6.9] : [-7.5, -2.9]) kit.within([u, 2.24, -SHOP + 0.52], 0, () => { kit.box('steel', 0.06, 0.2, 0.98, [0, 0.12, 0], { tint: STEEL, edge: 0.01 }); for (const s of [-1, 1]) { kit.put('sign', signOf(name, 0.94, 0.16), [s * 0.034, 0.22, 0], { turn: s * PI / 2, uv: 'own' }); kit.box('steel', 0.02, 0.14, 0.02, [0, 0.32, s * 0.3], { edge: 0, tint: STEEL }); } });
  });
}
// Banners from the roof, over the heads of who is upstairs
function hung(kit, side) {
  for (const x of [-5.4, 5.4]) { const w = 0.92, h = w * 278 / 160, z = -2.1, y = 5.3; for (const s of [-1, 1]) kit.put('art', flat('signs', 'ban' + (1 + side * 2 + (x > 0)), w, h), [x + s * 0.006, y + h / 2, z], { turn: s * PI / 2, uv: 'own' }); for (const v of [0, h]) kit.box('steel', 0.03, 0.03, w + 0.08, [x, y + v - 0.015, z], { tint: STEEL, edge: 0.006 }); for (const t of [-0.4, 0.4]) kit.box('dark', 0.008, ROOF + 0.5 - y - h, 0.008, [x, y + h, z + t], { edge: 0 }); }
  kit.put('sign', signOf('ways', 1.9, 0.22), [-5.15, LOW - 0.32, -EDGE - 0.24], { uv: 'own' }); kit.box('steel', 1.96, 0.27, 0.05, [-5.15, LOW - 0.455, -EDGE - 0.268], { tint: STEEL, edge: 0.008 }); for (const s of [-0.8, 0.8]) kit.box('steel', 0.02, 0.19, 0.02, [-5.15 + s, LOW - 0.19, -EDGE - 0.268], { tint: STEEL, edge: 0 });
  // Somebody mopped here
  kit.within([3.5, 0, -5.1], 0.5, () => { for (const s of [-1, 1]) { kit.box('satin', 0.28, 0.58, 0.012, [0, 0, s * 0.1], { tint: '#f2c417', turn: [s * -0.17, 0, 0], edge: 0.004 }); kit.put('art', flat('signs', 'wet', 0.26, 0.416), [0, 0.3, s * 0.109], { uv: 'own', turn: [s > 0 ? -0.17 : -0.17, s > 0 ? 0 : PI, 0] }); } });
}
// Low plants in the tubs, all in one draw
function green(kit, scene, m, list) {
  const g = new THREE.PlaneGeometry(0.11, 1, 2, 5).translate(0, 0.5, 0), p = g.attributes.position, rnd = dice(77), N = 7;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), x = p.getX(i); p.setXYZ(i, x * sin(min(1, y * 0.94 + 0.1) * PI) ** 0.8, y * (1 - 0.3 * y), 0.55 * y * y + abs(x) * 0.6); }
  g.computeVertexNormals();
  const all = list.flatMap(([at, high]) => { const hue = floor(rnd() * 4); return Array.from({ length: N }, (_, i) => ({ at, a: i * 2.4 + rnd(), s: high * rnd.of(0.6, 1.1), lean: rnd.of(-0.1, 0.5), hue })); });
  many(scene, g, m.leaf, all.length, (o, i) => { const { at, a, s, lean } = all[i]; o.position.copy(at); o.rotation.set(0, a, 0); o.rotateX(lean); o.scale.set(s * 2.2, s, s); }, { color: i => ['#4f8a3e', '#76a552', '#3b6f45', '#9ab765'][all[i].hue] });
}

// Heads from the photo booth, w wide
const faces = (i, w) => flat('signs', 'strips', w, w * 1.18, [i % 4 / 4, 1 - (floor(i / 4) + 1) / 2, (i % 4 + 1) / 4, 1 - floor(i / 4) / 2]);

// ---- Surfaces ----
function createMaterials() {
  const grit = rough('mall-grit', 64, 64, 2);
  const plain = o => new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), shine = (r, g, b, more) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), ...more }), make = o => makeSurface({ size: 512, vertexColors: true, ...o });
  const fine = tiled('mall-fine', 256);
  const steel = make({ metres: 1.2, close: 0.3, paint(p, x, y) { const h = fine((x * 0.1) % 1, y); p.color = [1, 1, 1].map(v => v * (0.88 + 0.12 * h)); p.rough = 0.36 + 0.12 * h; p.height = 0; }, metalness: 0.55 });
  const grooves = make({ metres: 0.16, size: 256, close: 0.4, metalness: 0.7, paint(p, x, y) { const k = soft(0.2, 0.45, abs((y * 10) % 1 - 0.5) * 2); p.color = blend([0.62, 0.64, 0.65], [0.12, 0.12, 0.125], k); p.height = -k * 0.004; p.rough = 0.4 + 0.3 * k; } });
  const slatsOf = make({ metres: 0.4, size: 256, metalness: 0.5, paint(p, x, y) { const v = (y * 5) % 1, k = sin(v * PI); p.color = [0.68, 0.7, 0.7].map(c => c * (0.45 + 0.55 * soft(0, 0.12, min(v, 1 - v))) * (0.92 + 0.1 * grit(x, y))); p.height = k * 0.008; p.rough = 0.45; } });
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
  const stripes = canvasTexture(256, 256, (g, n) => { g.fillStyle = '#d8a61c'; g.fillRect(0, 0, n, n); g.fillStyle = '#151515'; for (let k = -n; k < n; k += n / 2) { g.beginPath(); g.moveTo(k, n); g.lineTo(k + n / 4, n); g.lineTo(k + n * 1.25, 0); g.lineTo(k + n, 0); g.fill(); } }); stripes.wrapS = stripes.wrapT = THREE.RepeatWrapping; stripes.repeat.set(2.6, 2.6);
  const pole = canvasTexture(128, 256, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); for (let k = -2; k < 3; k++) for (const [c, y] of [['#d8382f', 0], ['#2a4fa3', 64]]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, k * 128 + y); g.lineTo(w, k * 128 + y + 128); g.lineTo(w, k * 128 + y + 160); g.lineTo(0, k * 128 + y + 32); g.fill(); } });
  const signs = sheet('signs'), tinted = (name, more) => photo(name, { vertexColors: true, tone: [1, 1, 1], close: 0.4, ...more });
  return sheltered({
    marble: photo('marble', { vertexColors: true, tone: [0.64, 0.61, 0.565], sharp: 12, roughness: 0.8 }), tile: photo('marble', { vertexColors: true, tone: [0.5, 0.435, 0.36], sharp: 12, roughness: 0.8 }), black: photo('blackmarble', { vertexColors: true, tone: [0.085, 0.085, 0.09], sharp: 12, roughness: 0.8 }), stone: photo('travertine', { vertexColors: true, tone: [0.9, 0.85, 0.77], close: 0.4 }),
    carpet: tinted('pile'), hide: tinted('hide', { close: 0.3, roughness: 0.85 }), linen: tinted('linen', { side: THREE.DoubleSide }), knit: tinted('knit'), curtain: tinted('linen', { side: THREE.DoubleSide, tone: [0.8, 0.8, 0.8] }), plaster: tinted('wallpaint'), steel, grooves, slats: slatsOf,
    veneer: photo('veneer', { vertexColors: true, tone: [0.98, 0.94, 0.88], close: 0.4, along: [0.12, 1] }), parquet: photo('parquet', { vertexColors: true, tone: [0.52, 0.38, 0.25], sharp: 12, close: 0.3, roughness: 1.6 }), bark: photo('bark', { vertexColors: true, tone: [0.5, 0.42, 0.34] }),
    white: plain({ color: '#e9e6df', roughness: 0.8 }), satin: plain({ roughness: 0.38 }), trim: plain({ roughness: 0.42 }), paper: plain({ roughness: 0.65 }), china: plain({ roughness: 0.2 }), petal: plain({ roughness: 0.7 }), soil: plain({ color: '#33261c', roughness: 0.95 }), dark: plain({ color: '#1d1e20', roughness: 0.7 }), rubber: plain({ color: '#17181a', roughness: 0.75 }), brass: plain({ color: '#c89a4e', metalness: 0.95, roughness: 0.3 }),
    smoke: clearGlass({ vertexColors: true, color: '#ffffff', body: 0.86 }), mirror: plain({ color: '#dfe6e6', roughness: 0.06, metalness: 1 }), pane: clearGlass({ side: THREE.DoubleSide, body: 0.05 }), rail: clearGlass({ side: THREE.DoubleSide, color: '#cfe6dd', body: 0.09 }), glass: clearGlass({ body: 0.03 }), lens: clearGlass({ side: THREE.DoubleSide, body: 0.12 }),
    leaves: twigs('leaf'), leaf: new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.5 }), stripes: plain({ map: stripes, roughness: 0.5 }), tape: plain({ map: stripes, roughness: 0.6, side: THREE.DoubleSide }),
    poster: shine(1, 1, 1, { map: sheet('posters') }), sign: shine(1.15, 1.15, 1.15, { map: signs }), art: plain({ map: signs, roughness: 0.6 }), print: plain({ map: sheet('goods'), roughness: 0.5 }), vinyl: shine(0.95, 0.95, 0.95, { map: signs, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), pole: plain({ map: pole, roughness: 0.2 }), street: shine(1.5, 1.5, 1.5, { map: street }), lit: shine(0.6, 0.6, 0.6, { vertexColors: true }),
    glow: shine(5, 4.6, 4), warm: shine(6, 4.3, 2.5), line0: shine(0.7, 2.6, 2.4), line1: shine(3, 1.3, 0.6)
  }, [[WEST, -Z, EAST, -EDGE, LOW], [-EAST, EDGE, -WEST, Z, LOW]], 0.5);
}
