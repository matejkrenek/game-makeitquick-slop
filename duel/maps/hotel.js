// Map of the duel: the ground floor of a grand hotel, 52 x 36 m. A marble hall under a glass roof in the middle, two lounges with thick carpets, two ballrooms with parquet, two baths with tiles.
// Rooms go around in a ring and every one has at least two ways out. The south half is the north one turned half around the middle.
// Steps are heard far on marble and tiles, on carpets hardly at all
import * as THREE from 'three';
import { createMotes, makeSurface, pace, rough, tiled } from 'engine';
import { blend, canvasTexture, clamp, createKit, dice, lamp, many, sky, soft, sunlight, upright } from './large/kit.js';
import { cells, frame, wall } from './large/build.js';

const X = 26, Z = 18, HALL = { x: 11, z: 9 }, HIGH = 4.2, TOP = 6.4, T = 0.36, { PI, sin, cos, abs, min, max, hypot, floor } = Math;
const MOON = [0.34, 0.86, 0.3], GLASS = { x: 6.4, z: 4.6 };   // the glass in the roof of the hall
const DOOR = 2.75;
// Rooms of the north half: [x0, z0, x1, z1]
const LOUNGE = [-HALL.x, -Z, HALL.x, -HALL.z], BALL = [-X, -Z, -HALL.x, -2], BATH = [HALL.x, -Z, X, 2];
const both = list => list.flatMap(({ min: a, max: b, ...o }) => [{ ...o, min: a, max: b }, { ...o, min: b.map(v => -v), max: a.map(v => -v) }]);
const room = ([x0, z0, x1, z1]) => ({ min: [x0, z0], max: [x1, z1] });

export default {
  area: { min: [0.5 - X, 0.5 - Z], max: [X - 0.5, Z - 0.5] }, start: [-8, 0], air: 21, apart: 20,
  light: [-4.4, 1.8, 2.6],
  show: { at: [-5.6, 1.4], yaw: 0.42, eye: [-6.62, 1.35, 4.5], look: [-6.55, 1.0, 1.4], fov: 38 },
  room: 'hall', ground: 'marble',
  floors: both([{ ground: 'carpet', ...room(LOUNGE) }, { ground: 'wood', ...room(BALL) }, { ground: 'tile', ...room(BATH) }, { ground: 'carpet', min: [-10.6, -1.5], max: [-3.6, 1.5] }]),
  look: { exposure: 0.98, bloom: 0.11, aoReach: [0.55, 0.02], air: { beams: 0.4, lamps: 0.35, thick: 0.003, reach: 30 } },
  surfaces: createMaterials, build
};

async function build(stage, base, m) {
  const rest = pace(), { scene } = stage, kit = createKit(stage, m, base, { quiet: ['marble', 'parquet', 'carpet', 'tiles', 'rug'] }), time = { value: 0 };
  kit.ground(2 * X + 2, 2 * Z + 2, 'concrete');
  const floorOf = (name, [x0, z0, x1, z1], y = 0) => { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-PI / 2); kit.put(name, g, [(x0 + x1) / 2, y, (z0 + z1) / 2]); };

  // ---- The hall: floor, a gallery wall over the lower rooms, a roof with glass
  floorOf('marble', [-HALL.x, -HALL.z, HALL.x, HALL.z]);
  for (const s of [-1, 1]) { kit.box('black', 2 * HALL.x - 1.2, 0.004, 0.22, [0, 0, s * (HALL.z - 0.7)], { edge: 0 }); kit.box('black', 0.22, 0.004, 2 * HALL.z - 1.18, [s * (HALL.x - 0.7), 0, 0], { edge: 0 }); }
  kit.put('black', new THREE.RingGeometry(3.05, 3.3, 72).rotateX(-PI / 2), [0, 0.003, 0]); kit.put('gold', new THREE.RingGeometry(2.86, 2.92, 72).rotateX(-PI / 2), [0, 0.003, 0]);
  await rest();
  kit.twice(side => {
    walls(kit, side); ceilings(kit, side);
    floorOf('carpet', LOUNGE); floorOf('parquet', BALL); floorOf('tiles', BATH);
  });
  await rest();
  hall(kit);
  await rest();
  kit.twice(side => { lounge(kit, side); });
  await rest();
  kit.twice(side => { ballroom(kit, side); });
  await rest();
  kit.twice(side => { bath(kit, side); });
  await rest();
  await kit.finish();
  await rest();
  leaves(kit, scene, m);

  // ---- Light: the moon through the glass, everywhere else lamps without shadows, each only for its own room
  const moon = sunlight(scene, '#a9c4ff', 4.2, MOON, [X, Z], { high: TOP, detail: 1 });
  scene.add(new THREE.HemisphereLight('#ffeeda', '#8a7763', 0.45));
  const put = (x, y, z, color, power, far) => { for (const s of [-1, 1]) lamp(scene, new THREE.Vector3(s * x, y, s * z), color, power, far); };
  put(-7.6, 3.5, -5.4, '#ffc27c', 22, 10); put(7.6, 3.5, -5.4, '#ffc27c', 22, 10);
  put(-5.6, 3.1, -13.4, '#ffb070', 34, 9.5); put(5.6, 3.1, -13.4, '#ffb070', 34, 9.5);
  put(-18.6, 3.0, -6.4, '#ffbe78', 24, 10); put(-18.6, 3.0, -13.8, '#ffbe78', 24, 10);
  put(18.6, 3.2, -12.6, '#9fe6e0', 17, 10); put(18.6, 3.2, -3.2, '#9fe6e0', 17, 10);
  scene.environmentIntensity = 0.65;
  scene.add(sky({ low: [0.05, 0.07, 0.13], high: [0.015, 0.025, 0.07], sun: [0.7, 0.8, 1], way: MOON, clouds: 0.35, cloud: [0.07, 0.085, 0.13], stars: 1.4 }));
  const motes = createMotes(scene, { sun: moon, count: 700, box: [13, 4.5, 13], size: 0.0055, color: [0.75, 0.86, 1], dim: 0.06, drift: [0.015, -0.008, 0.01] });
  return { surround: kit.surround, update(dt) { time.value += dt; motes.update(dt); m.water.normalMap.offset.set(time.value * 0.012, time.value * 0.017); } };
}

// ---- Walls and doors ----
function walls(kit, side) {
  const doors = { hall: [{ at: -6, w: 2.4, y1: DOOR }, { at: 6, w: 2.4, y1: DOOR }], west: [{ at: -5.6, w: 2.2, y1: DOOR }, { at: 4.4, w: 2.2, y1: DOOR }] };
  // Panels of wood below, paper above, with a rail between and a moulding at the ceiling. face = which side of the wall is which room
  const put = ({ x0, x1, z, turn = false, high = HIGH, holes = [], faces, thick = T }) => {
    const at = (u, y, off) => turn ? [z + off, y, u] : [u, y, z + off], size = (w, h, d) => turn ? [d, h, w] : [w, h, d];
    const skin = (a, b, y0, y1) => {
      kit.box('plaster', ...size(b - a, y1 - y0, thick - 0.02), at((a + b) / 2, y0, 0), { edge: 0, tint: '#cfc4b2' });
      for (const [s, style] of [[-1, faces[0]], [1, faces[1]]]) {
        if (!style) continue;
        const o = s * thick / 2, lay = (name, u0, u1, v0, v1, d, tint, edge = 0) => { const lo = max(v0, y0), hi = min(v1, y1); if (hi - lo > 0.01 && u1 - u0 > 0.01) kit.box(name, ...size(u1 - u0, hi - lo, d), at((u0 + u1) / 2, lo, o), { edge, tint }); };
        lay(style.low, a, b, 0, style.rail, 0.03, style.lowTint); lay(style.up, a, b, style.rail, high, 0.02, style.upTint);
        lay(style.trim, a, b, 0, 0.16, 0.07, style.trimTint); lay(style.trim, a, b, style.rail - 0.04, style.rail + 0.05, 0.08, style.trimTint, 0.008); lay(style.trim, a, b, high - 0.2, high, 0.12, style.trimTint); lay('gold', a, b, high - 0.25, high - 0.23, 0.07);
        // Frames on the panels
        if (style.panel && y0 === 0 && b - a > 0.9) { const n = max(1, Math.round((b - a) / 1.15)), w = (b - a) / n; for (let i = 0; i < n; i++) { const u0 = a + i * w + 0.13, u1 = a + (i + 1) * w - 0.13; for (const v of [0.26, style.rail - 0.17]) lay(style.trim, u0, u1, v, v + 0.035, 0.055, style.trimTint); for (const u of [u0, u1 - 0.035]) lay(style.trim, u, u + 0.035, 0.26, style.rail - 0.135, 0.055, style.trimTint); } }
      }
    };
    wall(kit, 'plaster', { x0, x1, z, high, thick, holes, turn, surface: 'concrete', skin });
    for (const h of holes) { frame(kit, 'walnut', { ...h, z, thick, turn, wide: 0.16, out: 0.06, tint: '#8a5f42' }); kit.box('gold', ...size(h.w - 0.3, 0.012, thick + 0.1), at(h.at, 0, 0), { edge: 0 }); }
  };
  put({ x0: -HALL.x, x1: HALL.x, z: -HALL.z, holes: doors.hall, faces: [STYLES.lounge, STYLES.hall], high: HIGH });
  put({ x0: -HALL.z - T / 2, x1: HALL.z + T / 2, z: -HALL.x, turn: true, holes: doors.west, faces: [STYLES.ballBath, STYLES.hall] });
  // Over the lower rooms the hall goes higher
  kit.box('plaster', 2 * HALL.x + T, TOP - HIGH, T, [0, HIGH, -HALL.z], { edge: 0, tint: '#c4aa82' }); kit.box('plaster', T, TOP - HIGH, 2 * HALL.z, [-HALL.x, HIGH, 0], { edge: 0, tint: '#c4aa82' });
  kit.solid(2 * HALL.x, TOP - HIGH, T, [0, HIGH, -HALL.z], 'concrete', { walk: false }); kit.solid(T, TOP - HIGH, 2 * HALL.z, [-HALL.x, HIGH, 0], 'concrete', { walk: false });
  put({ x0: -Z, x1: -HALL.z - T / 2, z: -HALL.x, turn: true, holes: [{ at: -13.6, w: 2, y1: DOOR }], faces: [STYLES.ball, STYLES.lounge] });
  put({ x0: -Z, x1: -HALL.z - T / 2, z: HALL.x, turn: true, holes: [{ at: -14.6, w: 2, y1: DOOR }], faces: [STYLES.lounge, STYLES.bath] });
  put({ x0: -X, x1: -HALL.x - T / 2, z: -2, holes: [{ at: -21.6, w: 2.2, y1: DOOR }, { at: -14, w: 1.8, y1: DOOR }], faces: [STYLES.ball, STYLES.bath] });
  // Outer walls
  put({ x0: -X, x1: -HALL.x, z: -Z, faces: [null, STYLES.ball] }); put({ x0: -HALL.x, x1: HALL.x, z: -Z, faces: [null, STYLES.lounge] }); put({ x0: HALL.x, x1: X, z: -Z, faces: [null, STYLES.bath] });
  put({ x0: -Z, x1: -2, z: -X, turn: true, faces: [null, STYLES.ball] }); put({ x0: -2, x1: Z, z: -X, turn: true, faces: [null, STYLES.bath] });
  kit.solid(2 * X + 2, HIGH, 0.6, [0, 0, -Z - 0.3], 'concrete', { shot: false }); kit.solid(0.6, HIGH, 2 * Z + 2, [-X - 0.3, 0, 0], 'concrete', { shot: false });
  // Windows with curtains, only light is behind them
  for (const x of [-22.4, -18.6, -14.8]) window_(kit, x, -Z + T / 2, '#8a2c30'); for (const x of [-7.4, 0, 7.4]) window_(kit, x, -Z + T / 2, '#3d7060');
}
const STYLES = {
  hall: { low: 'marble2', up: 'plaster', trim: 'plaster', rail: 1.05, lowTint: '#fff', upTint: '#c9ad84', trimTint: '#e4d3b4', panel: false },
  lounge: { low: 'walnut', up: 'paper', trim: 'walnut', rail: 1.1, lowTint: '#a77656', upTint: '#7fae9a', trimTint: '#8f6246', panel: true },
  ball: { low: 'plaster', up: 'paper', trim: 'plaster', rail: 1.0, lowTint: '#efe6d4', upTint: '#c95a50', trimTint: '#fbf4e4', panel: true },
  bath: { low: 'mosaic', up: 'tiles2', trim: 'mosaic', rail: 1.3, lowTint: '#8fd0cc', upTint: '#b9cdc8', trimTint: '#3f8d8b', panel: false },
  ballBath: { low: 'plaster', up: 'plaster', trim: 'plaster', rail: 1.0, lowTint: '#efe6d4', upTint: '#d9c8a8', trimTint: '#fbf4e4', panel: true }
};
function window_(kit, x, z, tint) {
  kit.box('night', 1.5, 2.5, 0.02, [x, 0.7, z + 0.05], { edge: 0, uv: 'own' });
  for (const u of [-0.75, 0, 0.75]) kit.box('plaster', 0.07, 2.56, 0.08, [x + u, 0.68, z + 0.075], { tint: '#f7efdf' }); for (const y of [0.66, 1.9, 3.18]) kit.box('plaster', 1.6, 0.07, 0.08, [x, y, z + 0.075], { tint: '#f7efdf' });
  // Folds
  for (const s of [-1, 1]) { const n = 34, g = new THREE.PlaneGeometry(0.62, 3.2, n, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.05 * sin(p.getX(i) * 62) + 0.015 * sin(p.getX(i) * 23)); g.computeVertexNormals(); kit.put('cloth', g, [x + s * 0.98, 1.66, z + 0.18], { tint }); }
  kit.put('gold', new THREE.CylinderGeometry(0.022, 0.022, 2.9, 10).rotateZ(PI / 2), [x, 3.3, z + 0.18]);
}
function ceilings(kit, side) {
  const slab = ([x0, z0, x1, z1], tint, deep) => {
    const w = x1 - x0, d = z1 - z0; kit.box('ceiling', w, 0.2, d, [(x0 + x1) / 2, HIGH, (z0 + z1) / 2], { edge: 0, tint });
    kit.box('iron', w + 0.3, 0.1, d + 0.3, [(x0 + x1) / 2, HIGH + 0.4, (z0 + z1) / 2], { edge: 0 });   // shadows start at the lower side of a box: without this one the moon shines on the mouldings
    const nx = Math.round(w / 3.7), nz = Math.round(d / 3.7);
    if (deep) { for (let i = 1; i < nx; i++) kit.box('ceiling', 0.3, 0.2, d, [x0 + w * i / nx, HIGH - 0.2, (z0 + z1) / 2], { tint, edge: 0.03 }); for (let i = 1; i < nz; i++) kit.box('ceiling', w, 0.2, 0.3, [(x0 + x1) / 2, HIGH - 0.2, z0 + d * i / nz], { tint, edge: 0.03 }); }
  };
  slab(LOUNGE, '#b59a7a', true); slab(BALL, '#cbb898', true); slab(BATH, '#9db8b3', false);
  // Roof of the hall around the glass, half of it
  const { x, z } = GLASS;
  kit.box('ceiling', 2 * HALL.x, 0.25, HALL.z - z, [0, TOP, -(HALL.z + z) / 2], { edge: 0, tint: '#cbb692' }); kit.box('ceiling', HALL.x - x, 0.25, 2 * z, [-(HALL.x + x) / 2, TOP, 0], { edge: 0, tint: '#cbb692' });
  kit.box('iron', 2 * HALL.x, 0.1, HALL.z - z, [0, TOP + 0.5, -(HALL.z + z) / 2], { edge: 0 }); kit.box('iron', HALL.x - x, 0.1, 2 * z, [-(HALL.x + x) / 2, TOP + 0.5, 0], { edge: 0 });
  kit.box('plaster', 2 * x, 0.35, 0.14, [0, TOP - 0.1, -z], { tint: '#fff3dc' }); kit.box('plaster', 0.14, 0.35, 2 * z, [-x, TOP - 0.1, 0], { tint: '#fff3dc' });
  for (let i = -3; i <= 3; i++) kit.box('iron', 0.06, 0.12, z, [i * 1.6, TOP + 0.1, -z / 2], { edge: 0 }); for (const v of [1.5, 3.1]) kit.box('iron', 2 * x, 0.1, 0.05, [0, TOP + 0.1, -v], { edge: 0 });
  if (!side) kit.box('iron', 2 * x, 0.1, 0.05, [0, TOP + 0.1, 0], { edge: 0 });
}

// ---- The hall ----
function hall(kit) {
  // In the middle a round basin of flowers with a statue on a column: nobody sees over it
  kit.put('marble2', upright([[0, 0], [0, 1.95], [0.1, 1.95], [0.14, 1.85], [0.62, 1.85], [0.68, 1.97], [0.76, 1.97], [0.76, 1.6], [0.62, 1.58], [0.62, 0]], 48, 0.012), [0, 0, 0], { tint: '#f3ece0' });
  for (const [w, d] of [[3.7, 1.6], [1.6, 3.7], [2.8, 2.8]]) kit.solid(w, 0.78, d, [0, 0, 0], 'concrete', { shot: false }); kit.shape(new THREE.CylinderGeometry(1.92, 1.92, 0.76, 32), [0, 0.38, 0], 'concrete');
  kit.put('marble2', upright([[0.6, 0], [0.6, 0.78], [0.72, 0.78], [0.8, 0.66], [2.2, 0.62], [2.28, 0.76], [2.4, 0.76], [2.4, 0]], 40, 0.012), [0, 0, 0], { tint: '#d9cdbb' }); kit.solid(1.3, 1.9, 1.3, [0, 0.6, 0], 'concrete');
  figure(kit, [0, 2.4, 0]); kit.solid(0.7, 1.7, 0.7, [0, 2.4, 0], 'metal', { walk: false });
  kit.twice(side => {
    // Columns
    for (const [x, z] of [[-8.6, -6.6], [-3, -6.6], [3, -6.6], [8.6, -6.6], [-8.6, -2.9], [8.6, -2.9]]) column(kit, x, z);
    // Desk of the reception with keys behind it, one side for each half
    kit.within([0, 0, -7.55], 0, () => {
      kit.box('walnut', 4.6, 1.06, 0.6, [0, 0, 0], { tint: '#8c5a3c', edge: 0.02, uv: 'grain' }); kit.box('black', 4.8, 0.06, 0.78, [0, 1.06, 0], { edge: 0.012 }); for (let i = 0; i < 6; i++) { kit.box('walnut', 0.6, 0.7, 0.03, [-1.9 + i * 0.76, 0.18, 0.31], { tint: '#a06c4a', uv: 'grain' }); }
      kit.box('gold', 4.62, 0.05, 0.62, [0, 0.03, 0], { edge: 0 }); kit.solid(4.8, 1.12, 0.74, [0, 0, 0], 'wood');
      kit.put('gold', upright([[0, 0.06], [0.015, 0.06], [0.03, 0.03], [0.05, 0]], 18), [1.2, 1.12, 0.1]); kit.box('cloth', 0.36, 0.03, 0.26, [-0.9, 1.12, 0.05], { tint: '#5b1c22', turn: 0.2 }); deskLamp(kit, [-1.9, 1.12, 0]); deskLamp(kit, [2.0, 1.12, 0]);
    });
    kit.within([0, 0, -HALL.z + T / 2 + 0.1], 0, () => { kit.box('walnut', 3.4, 1.7, 0.16, [0, 1.2, 0], { tint: '#7d5136', uv: 'grain' }); for (let j = 0; j < 5; j++) for (let i = 0; i < 12; i++) { kit.box('dark', 0.22, 0.22, 0.02, [-1.49 + i * 0.271, 1.32 + j * 0.31, 0.08], { edge: 0 }); if ((i * 7 + j * 5) % 4) kit.box('gold', 0.03, 0.11, 0.012, [-1.49 + i * 0.271, 1.36 + j * 0.31, 0.095], { edge: 0 }); } });
    for (const s of [-1, 1]) kit.within([s * 9.9, 0, -7.9], 0, () => planter(kit, 0.42, 0.75));
    // A long carpet to the doors, with benches on it
    kit.box('rug', 7, 0.012, 3, [-7.1, 0, 0], { edge: 0 }); for (const z of [-1.42, 1.42]) kit.box('gold', 7, 0.013, 0.05, [-7.1, 0, z], { edge: 0 });
    kit.within([-4.6, 0, -3.6], 0.0, () => sofa(kit, 2.1, '#7a2a2c')); kit.within([-5.2, 0, 3.7], PI, () => sofa(kit, 2.1, '#7a2a2c'));
    kit.within([5.2, 0, -1.2], PI / 2, () => cart(kit));
    for (const x of [-8.6, 8.6]) sconce(kit, [x, 2.5, -HALL.z + T / 2 + 0.02], 0); for (const z of [-0.6, 8]) sconce(kit, [-HALL.x + T / 2 + 0.02, 2.5, z], PI / 2);
  });
  // Chandeliers
  for (const s of [-1, 1]) chandelier(kit, [s * 8.7, 4.6, 0], 0.62, TOP);
}
function column(kit, x, z) {
  kit.put('marble2', upright([[0.34, 0.33], [1.2, 0.335], [TOP - 0.62, 0.28]], 28), [x, 0, z], { tint: '#fff8ec' });
  kit.box('marble2', 0.88, 0.2, 0.88, [x, 0, z], { tint: '#d6c9b4', edge: 0.02 });
  kit.put('gold', upright([[0.2, 0.42], [0.25, 0.43], [0.3, 0.38], [0.34, 0.33]], 28), [x, 0, z]); kit.put('gold', upright([[TOP - 0.64, 0.28], [TOP - 0.6, 0.33], [TOP - 0.5, 0.3], [TOP - 0.3, 0.4], [TOP - 0.24, 0.42]], 28), [x, 0, z]); kit.box('marble2', 0.9, 0.24, 0.9, [x, TOP - 0.24, z], { tint: '#fff8ec', edge: 0.02 });
  kit.solid(0.6, TOP, 0.6, [x, 0, z], 'concrete', { shot: false }); kit.shape(new THREE.CylinderGeometry(0.32, 0.34, TOP, 20), [x, TOP / 2, z], 'concrete');
}
// A dancer of bronze, turned shapes only
function figure(kit, [x, y, z]) {
  const limb = (points, r0, r1) => { const c = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(c, 12, 1, 9), p = g.attributes.position, m = new THREE.Vector3(); for (let i = 0; i <= 12; i++) { c.getPointAt(i / 12, m); const r = r0 + (r1 - r0) * i / 12; for (let j = 0; j <= 9; j++) { const k = i * 10 + j; p.setXYZ(k, m.x + (p.getX(k) - m.x) * r, m.y + (p.getY(k) - m.y) * r, m.z + (p.getZ(k) - m.z) * r); } } kit.put('bronze', g, [x, y, z]); };
  kit.put('bronze', upright([[0, 0], [0, 0.34], [0.08, 0.32], [0.12, 0.2], [0.16, 0]], 28), [x, y, z]);
  limb([[0, 0.12, 0], [0.03, 0.4, 0.02], [0.0, 0.8, 0]], 0.045, 0.085); limb([[0, 0.8, 0.03], [0.2, 0.7, 0.2], [0.42, 0.95, 0.22]], 0.085, 0.035);
  limb([[0, 0.74, 0], [0.02, 0.98, 0.01], [-0.03, 1.28, 0]], 0.11, 0.13); limb([[-0.03, 1.26, 0], [-0.04, 1.4, 0], [-0.05, 1.46, 0.01]], 0.05, 0.04);
  limb([[0.08, 1.27, 0], [0.32, 1.42, 0.05], [0.42, 1.72, 0.0]], 0.045, 0.024); limb([[-0.14, 1.27, 0], [-0.38, 1.24, 0.12], [-0.5, 1.46, 0.28]], 0.045, 0.024);
  kit.put('bronze', new THREE.SphereGeometry(0.095, 18, 14).scale(0.9, 1.15, 1), [x - 0.055, y + 1.55, z + 0.01]); kit.put('bronze', new THREE.SphereGeometry(0.05, 12, 8), [x - 0.07, y + 1.66, z - 0.06]);
  kit.put('bronze', new THREE.CylinderGeometry(0.12, 0.42, 0.34, 26, 3, true), [x, y + 0.72, z]);
}

// ---- Things of more rooms ----
function chandelier(kit, [x, y, z], r, top) {
  kit.put('gold', new THREE.CylinderGeometry(0.012, 0.012, top - y, 8), [x, (top + y) / 2, z]); kit.put('gold', upright([[-0.3, 0], [-0.26, 0.05], [-0.1, 0.09], [0.05, 0.04], [0.2, 0.06], [0.24, 0]], 18), [x, y, z]);
  for (const [q, v, n] of [[r, -0.06, 10], [r * 0.58, 0.16, 6]]) {
    kit.put('gold', new THREE.TorusGeometry(q, 0.014, 6, 36).rotateX(PI / 2), [x, y + v, z]);
    for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; kit.put('bulb', new THREE.SphereGeometry(0.036, 10, 8).scale(1, 1.5, 1), [x + cos(a) * q, y + v + 0.1, z + sin(a) * q], { uv: 'own' }); kit.put('gold', new THREE.CylinderGeometry(0.02, 0.012, 0.06, 8), [x + cos(a) * q, y + v + 0.02, z + sin(a) * q]); if (i % 2) kit.put('crystal', new THREE.OctahedronGeometry(0.04).scale(0.7, 1.6, 0.7), [x + cos(a) * q, y + v - 0.08, z + sin(a) * q]); }
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + v; kit.put('gold', new THREE.CylinderGeometry(0.008, 0.008, q, 6).rotateZ(PI / 2), [x + cos(a) * q / 2, y + v, z + sin(a) * q / 2], { turn: -a }); }
  }
}
function sconce(kit, at, turn) { kit.within(at, turn, () => { kit.box('gold', 0.1, 0.26, 0.03, [0, -0.13, 0]); for (const s of [-1, 1]) { kit.put('gold', new THREE.TorusGeometry(0.08, 0.009, 6, 14, PI).rotateZ(PI), [s * 0.08, 0.0, 0.08]); kit.put('shade', upright([[0, 0.075], [0.13, 0.05]], 16), [s * 0.16, 0.02, 0.08], { uv: 'own' }); } }); }
function deskLamp(kit, [x, y, z]) { kit.put('gold', upright([[0, 0], [0, 0.09], [0.02, 0.08], [0.04, 0.015], [0.32, 0.012]], 18), [x, y, z]); kit.put('shade', upright([[0.26, 0.16], [0.46, 0.09]], 22), [x, y, z], { uv: 'own' }); }
function sofa(kit, w, tint) {
  kit.box('leather', w, 0.24, 0.82, [0, 0.12, 0], { tint, edge: 0.05 }); kit.box('leather', w, 0.62, 0.22, [0, 0.24, -0.34], { tint, edge: 0.09 });
  for (const s of [-1, 1]) { kit.box('leather', 0.22, 0.4, 0.82, [s * (w / 2 - 0.1), 0.24, 0], { tint, edge: 0.08 }); for (const z of [-0.3, 0.3]) kit.put('gold', new THREE.CylinderGeometry(0.03, 0.02, 0.13, 10), [s * (w / 2 - 0.14), 0.065, z]); }
  const n = Math.round((w - 0.4) / 0.62), q = (w - 0.4) / n; for (let i = 0; i < n; i++) kit.box('leather', q - 0.015, 0.16, 0.58, [-(w - 0.4) / 2 + (i + 0.5) * q, 0.34, 0.08], { tint, edge: 0.06 });
  kit.solid(w, 0.86, 0.3, [0, 0, -0.32], 'cloth'); kit.solid(w, 0.5, 0.86, [0, 0, 0], 'cloth');
}
function armchair(kit, tint) { sofa(kit, 0.98, tint); }
const TUBS = [];   // where plants stand, see leaves()
function planter(kit, r, h, high = 1.5) {
  kit.put('black', upright([[0, 0], [0, r * 0.72], [0.05, r * 0.76], [h - 0.09, r], [h, r], [h, r - 0.05], [h - 0.06, r - 0.06], [h - 0.06, 0]], 28, 0.01), [0, 0, 0]);
  kit.solid(r * 1.7, h, r * 1.7, [0, 0, 0], 'clay'); kit.hide(r * 2.2, high * 0.75, r * 2.2, [0, h, 0]);
  TUBS.push([kit.place(0, h - 0.08, 0), high]);
}
// Long arched leaves of palms in tubs, all in one draw
function leaves(kit, scene, m) {
  const n = 34, g = new THREE.PlaneGeometry(0.075, 1, 2, 8).translate(0, 0.5, 0), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), x = p.getX(i); p.setXYZ(i, x * sin(min(1, y * 1.05 + 0.08) * PI) ** 0.7, y * (1 - 0.32 * y), 0.62 * y * y + abs(x) * 0.5); }
  g.computeVertexNormals();
  const rnd = dice(41), list = TUBS.flatMap(([at, high]) => Array.from({ length: n }, (_, i) => ({ at, a: i * 2.4 + rnd(), s: high * rnd.of(0.6, 1), lean: rnd.of(-0.25, 0.35), k: rnd() })));
  if (list.length) many(scene, g, m.leaf, list.length, (o, i) => { const { at, a, s, lean } = list[i]; o.position.copy(at); o.rotation.set(0, a, 0); o.rotateX(lean); o.scale.set(s * 1.1, s, s); }, { cast: true, color: i => ['#3e7a3a', '#5a9348', '#2f6536'][floor(list[i].k * 3)] });
  TUBS.length = 0;
}
function cart(kit) {
  kit.box('rug', 1.15, 0.05, 0.62, [0, 0.2, 0], { edge: 0.015 }); kit.box('gold', 1.22, 0.05, 0.68, [0, 0.16, 0]);
  for (const x of [-0.56, 0.56]) { for (const z of [-0.28, 0.28]) { kit.put('gold', new THREE.CylinderGeometry(0.018, 0.018, 1.35, 10), [x, 0.88, z]); kit.put('rubber', new THREE.CylinderGeometry(0.075, 0.075, 0.04, 14).rotateX(PI / 2), [x, 0.08, z], { tint: '#222' }); } }
  for (const z of [-0.28, 0.28]) kit.put('gold', new THREE.TorusGeometry(0.56, 0.018, 8, 26, PI).scale(1, 0.55, 1), [0, 1.55, z]); for (const x of [-0.4, 0.4]) kit.put('gold', new THREE.CylinderGeometry(0.014, 0.014, 0.56, 8).rotateX(PI / 2), [x, 1.77, 0]);
  kit.box('leather', 0.78, 0.5, 0.26, [-0.12, 0.25, -0.12], { tint: '#6b4024', edge: 0.03 }); kit.box('leather', 0.55, 0.38, 0.2, [0.15, 0.25, 0.17], { tint: '#2f3f56', edge: 0.03 }); kit.box('leather', 0.6, 0.2, 0.42, [-0.1, 0.75, -0.04], { tint: '#8d6136', edge: 0.03 });
  kit.solid(1.2, 1.0, 0.66, [0, 0, 0], 'cloth');
}
function table(kit, x, z, r, { cloth = '#efe8da', chairs = 4, set = true } = {}) {
  kit.within([x, 0, z], x + z, () => {
    const g = new THREE.CylinderGeometry(r, r * 1.04, 0.72, 40, 4, true), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + (0.36 - y) * 0.07 * sin(a * 14 + sin(a * 5)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
    g.computeVertexNormals();
    kit.put('cloth', g, [0, 0.38, 0], { tint: cloth }); kit.put('cloth', new THREE.CylinderGeometry(r, r, 0.02, 40), [0, 0.74, 0], { tint: cloth });
    kit.shape(new THREE.CylinderGeometry(r, r, 0.75, 20), [0, 0.375, 0], 'cloth');
    if (set) { kit.put('gold', upright([[0, 0], [0, 0.07], [0.015, 0.06], [0.03, 0.012], [0.3, 0.012], [0.32, 0.03], [0.34, 0]], 14), [0, 0.75, 0]); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.4; kit.put('plaster', upright([[0, 0], [0, 0.09], [0.018, 0.135], [0.02, 0.13], [0.006, 0.08], [0.006, 0]], 22, 0.002), [cos(a) * r * 0.62, 0.751, sin(a) * r * 0.62]); kit.put('crystal', upright([[0, 0.032], [0.004, 0.004], [0.07, 0.004], [0.09, 0.03], [0.15, 0.034]], 12, 0.001), [cos(a + 0.35) * r * 0.55, 0.751, sin(a + 0.35) * r * 0.55]); } }
    for (let i = 0; i < chairs; i++) { const a = i * 2 * PI / chairs; kit.within([cos(a) * (r + 0.3), 0, sin(a) * (r + 0.3)], -a + PI / 2 + PI, () => chair(kit)); }
  });
  kit.solid(r * 1.75, 0.75, r * 1.75, [x, 0, z], 'cloth', { shot: false });
}
function chair(kit, tint = '#8f2f33') {
  kit.box('cloth', 0.42, 0.07, 0.42, [0, 0.42, 0], { tint, edge: 0.025 }); kit.box('cloth', 0.36, 0.34, 0.05, [0, 0.58, 0.19], { tint, edge: 0.02 }); for (const s of [-1, 1]) { kit.box('gold', 0.03, 0.95, 0.03, [s * 0.19, 0, 0.2], { edge: 0 }); kit.box('gold', 0.03, 0.42, 0.03, [s * 0.19, 0, -0.18], { edge: 0 }); } kit.box('gold', 0.41, 0.03, 0.03, [0, 0.95, 0.2], { edge: 0 });
  kit.solid(0.4, 0.5, 0.4, [0, 0, 0], 'cloth', { walk: false });
}
// A folding screen, taller than a person
function screen(kit, tint) { for (let i = 0; i < 4; i++) { const t = i % 2 ? 0.42 : -0.42, x = -0.87 + i * 0.58; kit.within([x, 0, 0], t, () => { kit.box('walnut', 0.62, 1.98, 0.035, [0, 0.04, 0], { tint: '#7c5238', uv: 'grain' }); for (const z of [-1, 1]) kit.box('paper', 0.5, 1.78, 0.006, [0, 0.14, z * 0.02], { edge: 0, tint }); }); } kit.solid(2.3, 2.02, 0.3, [0, 0, 0], 'wood'); }

// ---- Lounge: a bar, shelves that divide it, deep armchairs ----
function lounge(kit, side) {
  const green = '#28493d', brown = '#6a3d25';
  // The bar at the outer wall with bottles behind it
  kit.within([0, 0, -15.3], 0, () => {
    kit.box('walnut', 5.4, 1.06, 0.55, [0, 0, 0], { tint: '#6f452e', edge: 0.02, uv: 'grain' }); kit.box('black', 5.6, 0.06, 0.74, [0, 1.06, 0.03]); kit.put('gold', new THREE.CylinderGeometry(0.025, 0.025, 5.4, 10).rotateZ(PI / 2), [0, 0.2, 0.42]); for (let i = 0; i < 7; i++) kit.box('walnut', 0.62, 0.72, 0.03, [-2.3 + i * 0.77, 0.2, 0.28], { tint: '#8a5a3e', uv: 'grain' });
    kit.solid(5.6, 1.12, 0.72, [0, 0, 0], 'wood');
    for (let i = 0; i < 5; i++) { const x = -2.1 + i * 1.05; kit.put('gold', upright([[0, 0.2], [0.02, 0.19], [0.03, 0.025], [0.68, 0.025]], 18), [x, 0, 0.85]); kit.put('leather', upright([[0.68, 0], [0.68, 0.17], [0.72, 0.19], [0.77, 0.17], [0.78, 0]], 20, 0.01), [x, 0, 0.85], { tint: '#7a2a2c' }); kit.shape(new THREE.CylinderGeometry(0.17, 0.17, 0.1, 12), [x, 0.73, 0.85], 'cloth'); }
  });
  kit.within([0, 0, -Z + T / 2 + 0.2], 0, () => {
    kit.box('walnut', 5, 0.9, 0.42, [0, 0, 0], { tint: '#6f452e', uv: 'grain' }); for (const y of [1.35, 1.8]) kit.box('walnut', 2, 0.04, 0.26, [-1.9, y, -0.06], { tint: '#8a5a3e', uv: 'grain' }); for (const y of [1.35, 1.8]) kit.box('walnut', 2, 0.04, 0.26, [1.9, y, -0.06], { tint: '#8a5a3e', uv: 'grain' }); kit.solid(5, 0.92, 0.44, [0, 0, 0], 'wood');
    const rnd = dice(33 + side), hues = ['#2f5a2e', '#6d3a12', '#a5711f', '#18323f', '#c9b27a', '#4a1a18'];
    for (const y of [0.9, 1.39, 1.84]) for (let i = 0; i < 14; i++) for (const s of [-1, 1]) { if (rnd() < 0.18) continue; const h = rnd.of(0.17, 0.24); kit.put('glass', upright([[0, 0], [0, 0.036], [h * 0.68, 0.036], [h * 0.82, 0.013], [h * 1.15, 0.012], [h * 1.15, 0]], 10, 0.004), [s * (1.03 + i * 0.13), y, -0.05 + rnd.of(-0.04, 0.05)], { tint: rnd.pick(hues) }); }
  });
  // Shelves with books, tall: two of them cut the view along the room
  for (const [x, z, turn] of [[-4.2, -11.4, PI / 2], [4.2, -11.4, PI / 2]]) kit.within([x, 0, z], turn, () => shelf(kit, 2.6, side + x));
  for (const [x, z, turn] of [[-8.6, -11.2, 0.0], [-8.4, -15.6, PI], [8.2, -16.2, PI], [6.9, -11.0, 0]]) kit.within([x, 0, z], turn, () => sofa(kit, 2.1, green));
  for (const [x, z, turn] of [[-6.3, -13.4, -PI / 2], [6.2, -13.7, PI / 2]]) kit.within([x, 0, z], turn, () => armchair(kit, brown));
  for (const [x, z] of [[-8.5, -13.4], [8.2, -14.2]]) kit.within([x, 0, z], 0, () => { kit.box('walnut', 1.2, 0.05, 0.7, [0, 0.4, 0], { tint: '#7c5238', uv: 'grain' }); for (const a of [-1, 1]) for (const b of [-1, 1]) kit.box('gold', 0.04, 0.4, 0.04, [a * 0.54, 0, b * 0.3], { edge: 0 }); kit.solid(1.2, 0.45, 0.7, [0, 0, 0], 'wood'); deskLamp(kit, [0.35, 0.45, 0]); });
  for (const [x, z] of [[-10.2, -17.1], [10.2, -17.1], [-10.2, -9.9], [0, -9.95]]) kit.within([x, 0, z], 0, () => planter(kit, 0.36, 0.6));
  kit.box('rug', 4.6, 0.012, 4.4, [-7.6, 0, -13.4], { edge: 0, tint: '#7fa08f' }); kit.box('rug', 4.6, 0.012, 4.4, [7.6, 0, -13.7], { edge: 0, tint: '#7fa08f' });
  for (const x of [-3.6, 3.6]) sconce(kit, [x, 2.4, -HALL.z - T / 2 - 0.02], PI);
  for (const x of [-5.6, 5.6]) chandelier(kit, [x, 3.2, -13.4], 0.46, HIGH);
}
function shelf(kit, w, seed) {
  const rnd = dice(floor(abs(seed) * 10) + 55), H = 2.35, D = 0.44, tint = '#6f452e';
  for (const s of [-1, 1]) kit.box('walnut', 0.05, H, D, [s * w / 2, 0, 0], { tint, uv: 'grain' }); kit.box('walnut', w, 0.03, 0.03, [0, 0, 0], { tint }); kit.box('walnut', w + 0.1, 0.07, D + 0.06, [0, H, 0], { tint, uv: 'grain' }); kit.box('walnut', w, H, 0.02, [0, 0, 0], { tint: '#4f3020', edge: 0 });
  for (let j = 0; j < 6; j++) {
    const y = 0.06 + j * 0.385; kit.box('walnut', w, 0.03, D, [0, y, 0], { tint, edge: 0, uv: 'grain' });
    for (const s of [-1, 1]) for (let x = -w / 2 + 0.06; x < w / 2 - 0.1;) { const t = rnd.of(0.025, 0.055), h = rnd.of(0.2, 0.31); if (rnd() < 0.93) kit.box('leather', t - 0.003, h, 0.15, [x + t / 2, y + 0.03, s * 0.11], { edge: 0, tint: rnd.pick(['#6d2320', '#23412f', '#2a3550', '#7a5a2c', '#3b2a22', '#8a7a5c']) }); else x += 0.08; x += t; }
  }
  kit.solid(w + 0.1, H + 0.06, D, [0, 0, 0], 'wood');
}

// ---- Ballroom: tables, a stage with a piano, screens to hide behind ----
function ballroom(kit, side) {
  const tint = side ? '#5c7f9a' : '#b98a4a';
  for (const [x, z] of [[-22.6, -7.4], [-15.2, -5.2], [-14.6, -10.6], [-23.2, -12.4]]) table(kit, x, z, 0.78);
  kit.within([-18.8, 0, -8.8], 0.0, () => screen(kit, tint)); kit.within([-19.6, 0, -4.9], PI / 2, () => screen(kit, tint)); kit.within([-13.2, 0, -14.4], PI / 2, () => screen(kit, tint));
  // The long table with food, good to slide along
  kit.within([-22.0, 0, -9.9], 0, () => { kit.box('cloth', 3.4, 0.9, 0.86, [0, 0, 0], { tint: '#f1eadc', edge: 0.03 }); kit.solid(3.4, 0.92, 0.86, [0, 0, 0], 'cloth'); for (let i = 0; i < 5; i++) { kit.put('gold', upright([[0, 0], [0, 0.17], [0.02, 0.19], [0.022, 0.18], [0.008, 0.15], [0.008, 0]], 24, 0.002), [-1.35 + i * 0.66, 0.9, 0.05]); for (let k = 0; k < 6; k++) kit.put('cloth', new THREE.SphereGeometry(0.045, 10, 8), [-1.35 + i * 0.66 + cos(k * 1.05) * 0.09, 0.95, 0.05 + sin(k * 1.05) * 0.09], { tint: ['#a8341f', '#c98a2c', '#5a7a2c', '#d8c79a', '#6a2a3c'][i] }); } });
  // A low stage in the corner, the piano on it
  kit.block('parquet', 6.4, 0.22, 3.6, [-19.2, 0, -16], 'wood', { edge: 0.02, tint: '#c39a72' }); kit.box('gold', 6.42, 0.03, 0.02, [-19.2, 0.18, -14.19], { edge: 0 });
  kit.within([-19.6, 0.22, -16.1], 0.0, () => piano(kit));
  for (const x of [-25, -12.2]) kit.within([x, 0, -3.1], 0, () => planter(kit, 0.36, 0.6));
  kit.within([-25, 0, -17], 0, () => planter(kit, 0.36, 0.6));
  for (const x of [-20.6, -16.6]) { sconce(kit, [x, 2.4, -Z + T / 2 + 0.02], 0); } for (const z of [-14.8, -9, -4.8]) sconce(kit, [-X + T / 2 + 0.02, 2.4, z], PI / 2);
  chandelier(kit, [-18.6, 3.15, -6.4], 0.72, HIGH); chandelier(kit, [-18.6, 3.15, -13.8], 0.72, HIGH);
  // Columns that carry the ceiling
  for (const [x, z] of [[-16.9, -12.2], [-24.0, -5.2]]) { kit.block('marble2', 0.62, HIGH, 0.62, [x, 0, z], 'concrete', { tint: '#f6ecd9', edge: 0.03 }); kit.box('gold', 0.66, 0.06, 0.66, [x, 0.24, z]); kit.box('marble2', 0.74, 0.24, 0.74, [x, 0, z], { tint: '#d7c9b0', edge: 0.02 }); kit.box('gold', 0.68, 0.06, 0.68, [x, HIGH - 0.5, z]); }
}
function piano(kit) {
  const s = new THREE.Shape(); s.moveTo(-0.75, 0.75); s.lineTo(0.75, 0.75); s.lineTo(0.75, 0.1); s.bezierCurveTo(0.75, -0.3, 0.3, -0.35, 0.2, -0.75); s.bezierCurveTo(0.1, -1.1, -0.75, -1.15, -0.75, -0.6); s.closePath();
  const slab = (h, y) => kit.put('lacquer', new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 16 }).rotateX(-PI / 2), [0, y, 0], { turn: PI });
  slab(0.28, 0.66); kit.put('lacquer', new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false, curveSegments: 16 }).rotateX(-PI / 2), [0, 1.3, -0.15], { turn: [0, PI, 0.42] });
  kit.box('lacquer', 1.5, 0.1, 0.3, [0, 0.62, -0.88], { edge: 0.01 }); kit.box('plaster', 1.26, 0.03, 0.16, [0, 0.715, -0.9], { edge: 0, tint: '#fffdf4' }); for (let i = 0; i < 26; i++) if (![2, 6].includes(i % 7)) kit.box('lacquer', 0.022, 0.03, 0.09, [-0.6 + i * 0.048, 0.73, -0.86], { edge: 0 });
  for (const [x, z] of [[-0.6, -0.55], [0.6, -0.55], [0.2, 0.75]]) kit.put('lacquer', upright([[0, 0.03], [0.05, 0.05], [0.4, 0.035], [0.66, 0.07]], 14), [x, 0, z]);
  kit.box('leather', 0.8, 0.09, 0.36, [0, 0.42, -1.45], { tint: '#1c1a1a', edge: 0.03 }); for (const x of [-0.34, 0.34]) kit.box('lacquer', 0.05, 0.42, 0.3, [x, 0, -1.45], { edge: 0 });
  kit.solid(1.5, 1.0, 1.9, [0, 0, 0], 'wood'); kit.solid(0.8, 0.5, 0.36, [0, 0, -1.45], 'cloth');
}

// ---- Bath: a raised pool, walls of tiles, benches ----
function bath(kit, side) {
  const [cx, cz, w, d, h] = [18.6, -8.2, 6.4, 7.2, 0.62];
  // The pool stands over the ground, one can jump onto its edge
  for (const s of [-1, 1]) { kit.block('mosaic', w, h, 0.5, [cx, 0, cz + s * (d / 2 - 0.25)], 'concrete', { tint: '#9fd8d4', edge: 0.02 }); kit.block('mosaic', 0.5, h, d - 1, [cx + s * (w / 2 - 0.25), 0, cz], 'concrete', { tint: '#9fd8d4', edge: 0.02 }); }
  for (const s of [-1, 1]) { kit.box('marble2', w + 0.1, 0.05, 0.6, [cx, h, cz + s * (d / 2 - 0.25)]); kit.box('marble2', 0.6, 0.05, d - 1.1, [cx + s * (w / 2 - 0.25), h, cz]); }
  kit.put('mosaic', new THREE.PlaneGeometry(w - 1, d - 1).rotateX(-PI / 2), [cx, 0.1, cz], { tint: '#4fb3b6' }); kit.solid(w - 1, h - 0.12, d - 1, [cx, 0, cz], 'concrete');
  kit.put('water', new THREE.PlaneGeometry(w - 1, d - 1).rotateX(-PI / 2), [cx, h - 0.1, cz]);
  // In its middle a pillar of water spouts, so that one does not see across
  kit.block('mosaic', 1.1, HIGH, 1.1, [cx, 0, cz], 'concrete', { tint: '#5fb0ae', edge: 0.02 }); for (const s of [-1, 1]) kit.put('gold', new THREE.CylinderGeometry(0.05, 0.035, 0.3, 14).rotateX(PI / 2), [cx, 1.3, cz + s * 0.66]);
  // Walls of tiles between the pool and the rest
  for (const [x, z, lx, lz, high] of [[13.6, -8.4, 0.32, 3.6, 2.3], [16.4, -2.2, 3.4, 0.32, 2.3], [23.6, -13.6, 0.32, 3, 2.3], [23.4, -3.4, 0.32, 2.4, 1.05], [14.2, -13, 2.4, 0.32, 1.05], [19.2, -14.6, 2.8, 0.32, 2.3]]) { kit.block('tiles2', lx, high, lz, [x, 0, z], 'concrete', { tint: '#bcd2cd', edge: 0.01 }); kit.box('mosaic', lx + 0.04, 0.1, lz + 0.04, [x, high, z], { tint: '#3f8d8b' }); kit.box('mosaic', lx + 0.02, 0.14, lz + 0.02, [x, 0, z], { tint: '#3f8d8b' }); }
  // Beds to lie on and towels
  for (const [x, z, turn] of [[24.6, -8.8, PI / 2], [24.6, -6.6, PI / 2], [13.2, -0.4, 0], [20.6, 0.6, 0]]) kit.within([x, 0, z], turn, () => { kit.box('walnut', 0.68, 0.07, 1.9, [0, 0.32, 0], { tint: '#b98f68', uv: 'grain' }); for (const a of [-1, 1]) for (const b of [-0.8, 0.8]) kit.box('walnut', 0.06, 0.32, 0.06, [a * 0.28, 0, b], { edge: 0, tint: '#a27a56' }); kit.box('cloth', 0.62, 0.1, 1.25, [0, 0.39, 0.28], { tint: '#f3f1ea', edge: 0.04 }); kit.box('cloth', 0.62, 0.1, 0.72, [0, 0.52, -0.62], { tint: '#f3f1ea', edge: 0.04, turn: [0.42, 0, 0] }); kit.solid(0.7, 0.48, 1.9, [0, 0, 0], 'cloth'); });
  for (const [x, z] of [[12.1, -17], [25, -17], [25, 1.1], [12.1, -10.9]]) kit.within([x, 0, z], 0, () => planter(kit, 0.36, 0.6));
  // Shelf with towels, basins at the outer wall
  kit.within([X - T / 2 - 0.24, 0, -12.4], -PI / 2, () => { kit.box('marble2', 2.6, 0.08, 0.5, [0, 0.84, 0]); kit.box('walnut', 2.5, 0.7, 0.44, [0, 0.14, 0], { tint: '#b98f68', uv: 'grain' }); kit.solid(2.6, 0.92, 0.5, [0, 0, 0], 'wood'); for (const x of [-0.7, 0.7]) { kit.put('plaster', upright([[0, 0.1], [0.03, 0.16], [0.13, 0.23], [0.14, 0.215], [0.05, 0.15], [0.03, 0]], 26), [x, 0.92, 0.02]); kit.put('gold', new THREE.TorusGeometry(0.07, 0.012, 8, 14, PI), [x, 1.16, -0.14], { turn: PI / 2 }); kit.put('mirror', new THREE.CircleGeometry(0.38, 40), [x, 1.8, -0.19], { uv: 'own' }); kit.put('gold', new THREE.TorusGeometry(0.39, 0.018, 8, 40), [x, 1.8, -0.19]); } });
  for (const z of [-15.8, -10.2, -5, -0.2]) kit.put('globe', new THREE.SphereGeometry(0.13, 18, 12), [X - T / 2 - 0.16, 2.6, z], { uv: 'own' });
  for (const [x, z] of [[14.8, -5.4], [22.2, -5.4], [14.8, -11.2], [22.2, -11.2], [18.6, -16.4], [18.6, 0]]) { kit.put('globe', new THREE.CylinderGeometry(0.16, 0.16, 0.03, 24), [x, HIGH - 0.02, z], { uv: 'own' }); kit.put('gold', new THREE.TorusGeometry(0.17, 0.014, 6, 28).rotateX(PI / 2), [x, HIGH - 0.02, z]); }
}

// ---- Surfaces ----
function createMaterials() {
  const cloud = rough('hotel-cloud', 3, 3, 6), vein = rough('hotel-vein', 2, 2, 6), vein2 = rough('hotel-vein2', 4, 4, 5), grit = rough('hotel-grit', 64, 64, 2), hair = tiled('hotel-hair', 6, 240), bend = rough('hotel-bend', 2, 5, 3), fine = tiled('hotel-fine', 256), pore = cells(83, 14);
  const make = o => makeSurface({ size: 512, vertexColors: true, ...o });
  const lines = (f, x, y, w) => 1 - soft(0, w, abs(f(x, y) - 0.5));
  // Slabs of light marble 1.2 m, each cut from another place
  const slabs = (n, low, high, dark) => (p, x, y) => {
    const i = floor(x * n), j = floor(y * n), u = x * n - i, v = y * n - j, joint = 1 - soft(0.002, 0.005, min(u, 1 - u, v, 1 - v)), s = (i * 5 + j * 3) % 7 * 0.137, a = (x + s) % 1, b = (y + s * 1.7) % 1, l = max(lines(vein, a, b, 0.018), lines(vein2, b, a, 0.012) * 0.5) * (0.4 + 0.6 * cloud(b, a));
    p.color = blend(blend(low, high, cloud(a, b)), dark, l * 0.7).map(q => q * (1 - joint * 0.45) * (0.96 + 0.04 * ((i + j) % 2))); p.height = -joint * 0.0008; p.rough = 0.11 + l * 0.08 + grit(x, y) * 0.05 + joint * 0.4;
  };
  const marble = make({ metres: 2.4, size: 1024, sharp: 16, paint: slabs(2, [0.62, 0.585, 0.535], [0.76, 0.725, 0.67], [0.36, 0.31, 0.27]) });
  const marble2 = make({ metres: 1.9, paint(p, x, y) { const l = max(lines(vein, y, x, 0.02), lines(vein2, x, y, 0.014) * 0.6); p.color = blend(blend([0.68, 0.64, 0.58], [0.82, 0.785, 0.735], cloud(x, y)), [0.5, 0.45, 0.4], l * 0.55); p.rough = 0.2 + l * 0.1 + grit(x, y) * 0.06; } });
  const black = make({ metres: 1.4, paint(p, x, y) { const l = max(lines(vein, y, x, 0.008), lines(vein2, y, x, 0.006) * 0.6); p.color = blend([0.085, 0.083, 0.085], [0.75, 0.7, 0.6], l * 0.8); p.rough = 0.13 + grit(x, y) * 0.05; } });
  // Herringbone would need two ways of grain: here pairs of short boards, every other square turned
  const parquet = make({ metres: 1.6, close: 0.35, size: 1024, sharp: 16, paint(p, x, y) {
    const n = 4, i = floor(x * n), j = floor(y * n), turn = (i + j) % 2, u = turn ? y * n - j : x * n - i, v = turn ? x * n - i : y * n - j, row = floor(v * 5), q = v * 5 - row, joint = 1 - soft(0.012, 0.035, min(q, 1 - q, u * 5, (1 - u) * 5)), id = ((i * 7 + j * 13 + row * 5) % 11) / 11, a = (u / n + id) % 1, b = (v / n + id * 0.7) % 1, h = hair(a, b), ring = sin((b * 26 + bend(a, b) * 5) * 2 * PI) * 0.5 + 0.5;
    p.color = blend([0.42, 0.26, 0.145], [0.68, 0.46, 0.28], clamp(id * 0.45 + h * 0.3 + ring * 0.25)).map(c => c * (1 - joint * 0.6)); p.height = -joint * 0.0009 + h * 0.0001; p.rough = 0.24 + h * 0.12 + joint * 0.3 + cloud(x, y) * 0.08;
  } });
  // A thick carpet: a trellis with flowers in it
  const pile = (x, y) => fine(x, y) * 0.6 + grit(x, y) * 0.4;
  const carpet = make({ metres: 1.8, close: 0.5, size: 1024, sharp: 16, paint(p, x, y) {
    const a = abs(((x + y) * 2) % 1 - 0.5) * 2, b = abs((((x - y) * 2) % 1 + 1) % 1 - 0.5) * 2, line = soft(0.9, 0.93, max(a, b)), u = ((x + y) * 2) % 1 - 0.5, v = ((((x - y) * 2) % 1 + 1) % 1) - 0.5, r = hypot(u, v), t = Math.atan2(v, u), petal = soft(0.03, -0.01, r - 0.17 - 0.07 * cos(t * 4)), heart = soft(0.07, 0.05, r), n = pile(x, y);
    p.color = blend(blend(blend([0.15, 0.27, 0.225], [0.6, 0.45, 0.22], line * 0.85), [0.42, 0.13, 0.12], petal), [0.75, 0.58, 0.3], heart).map(c => c * (0.72 + 0.5 * n)); p.height = n * 0.003; p.rough = 0.98;
  }, sheen: 0.4, sheenRoughness: 0.7 });
  const rug = make({ metres: 1.5, close: 0.5, paint(p, x, y) { const a = abs((x * 5) % 1 - 0.5) * 2, b = abs((y * 5) % 1 - 0.5) * 2, k = soft(0.5, 0.42, a + b), e = soft(0.75, 0.68, a + b) - k, n = pile(x, y); p.color = blend(blend([0.4, 0.07, 0.075], [0.62, 0.46, 0.22], k), [0.2, 0.035, 0.045], e).map(c => c * (0.75 + 0.45 * n)); p.height = n * 0.003; p.rough = 0.98; } });
  const grid = (n, low, high, seam, shine, wide = 0.05) => (p, x, y) => { const i = floor(x * n), j = floor(y * n), u = x * n - i, v = y * n - j, e = min(u, 1 - u, v, 1 - v), joint = 1 - soft(wide * 0.5, wide, e), id = ((i * 31 + j * 17 + i * j * 7) % 13) / 13; p.color = blend(blend(low, high, id * 0.7 + cloud(x, y) * 0.3), seam, joint); p.height = soft(wide * 0.5, wide * 2.4, e) * 0.0016 * (4 / n) + id * 0.0002; p.rough = shine + joint * 0.5 + grit(x, y) * 0.05; };
  const tiles = make({ metres: 1.6, size: 1024, sharp: 16, paint(p, x, y) {
    // Large eight-sided tiles with small dark squares between their corners
    const n = 5, u = x * n % 1 - 0.5, v = y * n % 1 - 0.5, corner = abs(u) + abs(v), small = corner > 0.74, e = min(0.5 - max(abs(u), abs(v)), abs(corner - 0.74) * 0.7), joint = small ? 1 - soft(0.008, 0.02, abs(corner - 0.74) * 0.7) : 1 - soft(0.008, 0.02, e), id = ((floor(x * n) * 7 + floor(y * n) * 11) % 9) / 9;
    p.color = blend(small ? [0.1, 0.22, 0.235] : blend([0.62, 0.66, 0.645], [0.76, 0.785, 0.765], id * 0.6 + cloud(x, y) * 0.4), [0.5, 0.52, 0.5], joint); p.height = -joint * 0.0014; p.rough = 0.14 + joint * 0.55 + grit(x, y) * 0.07;
  } });
  const tiles2 = make({ metres: 1.2, paint: grid(8, [0.84, 0.86, 0.85], [0.97, 0.98, 0.97], [0.6, 0.62, 0.61], 0.13) });
  const mosaic = make({ metres: 0.6, paint: grid(20, [0.55, 0.62, 0.62], [1, 1, 1], [0.45, 0.47, 0.47], 0.16, 0.09) });
  const walnut = make({ metres: 1, close: 0.4, along: [0.12, 1], paint(p, x, y) { const h = hair(x, y), r = sin((y * 11 + bend(x, y) * 7) * 2 * PI) * 0.5 + 0.5; p.color = blend([0.6, 0.5, 0.41], [0.9, 0.79, 0.67], r * 0.45 + h * 0.55); p.height = h * 0.0001; p.rough = 0.3 + h * 0.14; } });
  // Wallpaper with a pattern a tone lighter
  const paper = make({ metres: 0.72, close: 0.25, paint(p, x, y) { const n = 2, i = floor(x * n), u = x * n - i - 0.5, v = ((y * n + (i % 2) * 0.5) % 1) - 0.5, r = hypot(u * 1.25, v), t = Math.atan2(v, u * 1.25), k = max(soft(0.02, -0.01, abs(r - 0.3 - 0.07 * cos(t * 6)) - 0.016), soft(0.02, -0.005, r - 0.12 - 0.05 * cos(t * 4 + PI))), g = fine(x, y); p.color = blend([0.62, 0.62, 0.62], [0.95, 0.88, 0.74], k * 0.75).map(c => c * (0.93 + 0.09 * g)); p.height = k * 0.0003 + g * 0.0001; p.rough = 0.78 - k * 0.25; } });
  const plaster = make({ metres: 2, close: 0.35, size: 256, paint(p, x, y) { const c = cloud(x, y), g = grit(x, y); p.color = [1, 1, 1].map(v => v * (0.9 + 0.1 * c)); p.height = g * 0.0004; p.rough = 0.72 + g * 0.1; } });
  const cloth = make({ metres: 0.4, size: 256, side: THREE.DoubleSide, paint(p, x, y) { const w = (abs(sin(x * 60 * PI)) + abs(sin(y * 60 * PI))) / 2; p.color = [1, 1, 1].map(v => v * (0.84 + 0.16 * w)); p.height = w * 0.0003; p.rough = 0.9; } });
  const leather = make({ metres: 0.2, size: 256, paint(p, x, y) { const c = pore(x, y), k = soft(0, 0.18, c.next - c.near); p.color = [1, 1, 1].map(v => v * (0.72 + 0.28 * k)); p.height = k * 0.0007; p.rough = 0.42 + (1 - k) * 0.25; } });
  const ripples = make({ metres: 2.6, size: 256, paint(p, x, y) { p.height = vein(x, y) * 0.05 + vein2(y, x) * 0.02; } });
  const plain = o => new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), shine = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) });
  const night = canvasTexture(64, 256, (g, w, h) => { const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#101a34'); s.addColorStop(0.7, '#25365c'); s.addColorStop(1, '#3b4c70'); g.fillStyle = s; g.fillRect(0, 0, w, h); });
  return {
    marble, marble2, black, parquet, carpet, rug, tiles, tiles2, mosaic, walnut, paper, plaster, cloth, leather, ceiling: plaster,
    gold: plain({ color: '#d8a650', metalness: 1, roughness: 0.27 }), bronze: plain({ color: '#7a4f2c', metalness: 0.95, roughness: 0.36 }), iron: plain({ color: '#23262b', metalness: 0.6, roughness: 0.5 }), dark: plain({ color: '#0d0907', roughness: 0.9 }), rubber: plain({ roughness: 0.9 }),
    lacquer: plain({ color: '#060607', roughness: 0.06 }), glass: plain({ roughness: 0.06, metalness: 0.1 }), crystal: plain({ color: '#e9f2ff', roughness: 0.03, metalness: 0.55 }), mirror: plain({ color: '#dfe6e6', roughness: 0.03, metalness: 1 }),
    water: new THREE.MeshStandardMaterial({ color: '#2c9aa3', roughness: 0.05, transparent: true, opacity: 0.62, normalMap: ripples.normalMap }), leaf: new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.5 }),
    night: new THREE.MeshStandardMaterial({ color: '#000', emissive: '#fff', emissiveMap: night, emissiveIntensity: 0.8, roughness: 0.1 }), bulb: shine(12, 8, 4), shade: shine(4.2, 2.7, 1.3), globe: shine(4, 5.4, 5.2)
  };
}
