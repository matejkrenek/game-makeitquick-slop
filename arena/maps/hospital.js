// Map of the zombie mode: an abandoned hospital, 44 x 34 m, inside. Two long corridors with rooms on both sides and a hall between them, so every room is on a ring.
// The moon shines into the wards through the windows, elsewhere old lamps are dying. They come from both ends of the corridors, out of the cold store, the kitchen and a hole in the wall of the laboratory, and climb in through four broken windows
import * as THREE from 'three';
import { createMotes, makeSurface, pace, rough, tiled } from 'engine';
import { photo } from '../../duel/maps/surfaces/photo.js';
import { blend, canvasTexture, clamp, createKit, dice, lamp, layer, sheltered, sky, soft, spotted, sunlight, upright } from '../../duel/maps/large/kit.js';
import { frame, wall } from '../../duel/maps/large/build.js';
import { ROOM, bar, bareTree, darkRoom, doorGate, flicker, pipe, pulse, roomOf, signals, stands, windowGate } from './things.js';

const X = 22, Z = 17, HIGH = 3.1, T = 0.24, TILE = 1.35, { PI, sin, cos, abs, min, max, floor } = Math;
const MOON = [0.42, 0.62, -0.66];
// [x0, z0, x1, z1]
const WARD_A = [-X, -Z, -6, -9], LAB = [-6, -Z, 6, -9], WARD_B = [6, -Z, X, -9], NORTH = [-X, -9, X, -6], SURGERY = [-X, -6, -8, 6], HALL = [-8, -6, 8, 6], STORE = [8, -6, X, 6], SOUTH = [-X, 6, X, 9], CANTEEN = [-X, 9, -8, Z], FOYER = [-8, 9, 8, Z], MORGUE = [8, 9, X, Z];
const ENDS = [{ at: [-X, -7.5], turn: PI / 2, side: 1 }, { at: [X, -7.5], turn: -PI / 2, side: 1 }, { at: [-X, 7.5], turn: PI / 2, side: 1 }, { at: [X, 7.5], turn: -PI / 2, side: 1 }];
const DOORS = [...ENDS, { at: [0, -Z], turn: 0, side: 1 }, { at: [15, Z], turn: PI, side: 1 }, { at: [-15, Z], turn: PI, side: -1 }];
// Windows without bars, somebody pulled them out
const BROKEN = [{ at: [-16, -Z], turn: 0 }, { at: [16, -Z], turn: 0 }, { at: [-X, 0], turn: PI / 2 }, { at: [X, 3.4], turn: -PI / 2 }];
const gates = [...DOORS.map(doorGate), ...BROKEN.map(windowGate)], room = ([a, b, c, d], ground) => ({ ground, min: [a, b], max: [c, d] });
const D = (at, w = 1.7, y1 = 2.2) => ({ at, w, y1 }), W = at => ({ at, w: 1.7, y0: 0.95, y1: 2.45 });
// Walls inside: along x with the place on z, then along z with the place on x. Their holes are doors
const ACROSS = [[-9, -X, X, [D(-18), D(-9.6), D(0, 2), D(9.6), D(18)]], [-6, -X, X, [D(-15), D(-4, 3.4, 2.6), D(4, 3.4, 2.6), D(15)]], [6, -X, X, [D(-12), D(-4, 3.4, 2.6), D(4, 3.4, 2.6), D(18)]], [9, -X, X, [D(-18), D(-10.6), D(0, 3.6, 2.6), D(10.6), D(18.8)]]];
const ALONG = [[-6, -Z, -9, [D(-13)]], [6, -Z, -9, [D(-13)]], [-8, -6, 6, [D(0)]], [8, -6, 6, [D(0)]], [-8, 9, Z, [D(13)]], [8, 9, Z, [D(13)]]];
const WINDOWS = { north: [-19.4, -16, -12.6, -8.8, 8.8, 12.6, 16, 19.4], east: [-3.4, 0, 3.4], west: [-3.4, 0, 3.4] };

export default {
  area: { min: [-X - ROOM.deep - 0.6, -Z - ROOM.deep - 0.6], max: [X + ROOM.deep + 0.6, Z + ROOM.deep + 0.6] }, start: [0, 3.9], yaw: 0, gates, air: 21,
  light: [0, 1.7, 3.6],
  show: { at: [-10.9, -6.75], yaw: 0.42 - PI / 2, eye: [-14, 1.35, -7.77], look: [-10.9, 1.1, -7.6], fov: 46 },
  room: 'hall', ground: 'tile',
  floors: [room(WARD_A, 'rubber'), room(WARD_B, 'rubber'), room(CANTEEN, 'rubber'), ...DOORS.map(roomOf).map(r => room(r, 'concrete')), { ground: 'puddle', at: [-19.4, 7.4], r: [1.5, 0.8] }, { ground: 'puddle', at: [12.2, -7.4], r: [1.7, 0.8] }],
  look: { exposure: 1.3, bloom: 0.12, aoReach: [0.55, 0.02], air: { beams: 0.16, lamps: 0.4, thick: 0.004, reach: 26, tint: '#dcf0ea' } },
  surfaces: createMaterials, build
};

async function build(stage, base, m) {
  const rest = pace(), { scene } = stage, kit = createKit(stage, m, base, { quiet: ['lino', 'check', 'white', 'blood', 'wet', 'grime'] }), rnd = dice(911);
  kit.ground(2 * X + 9, 2 * Z + 9, 'tile');
  const floorOf = (name, [x0, z0, x1, z1], tint) => kit.put(name, new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-PI / 2), [(x0 + x1) / 2, 0, (z0 + z1) / 2], { tint });
  floorOf('lino', WARD_A, '#a9c2ae'); floorOf('lino', WARD_B, '#a9b9c2'); floorOf('white', LAB); floorOf('check', NORTH); floorOf('check', SOUTH); floorOf('check', HALL); floorOf('white', SURGERY, '#c3dbd3'); floorOf('lino', STORE, '#b9b3a2'); floorOf('lino', CANTEEN, '#c0ad92'); floorOf('check', FOYER); floorOf('white', MORGUE);
  walls(kit);
  await rest();
  ceiling(kit, rnd);
  for (const d of DOORS) { darkRoom(kit, d, 'plaster', { thick: T, tint: '#23282a' }); kit.within([d.at[0], 0, d.at[1]], d.turn, () => gateFront(kit, ENDS.includes(d))); }
  await rest();
  ward(kit, WARD_A, rnd, -1); ward(kit, WARD_B, rnd, 1);
  await rest();
  laboratory(kit, rnd); surgery(kit, rnd); hall(kit, rnd);
  await rest();
  storage(kit, rnd); canteen(kit, rnd); foyer(kit, rnd); morgue(kit, rnd); corridors(kit, rnd);
  await rest();
  traces(kit, rnd);
  after(kit, dice(4021));
  await rest();
  // Outside, seen only through the windows
  scene.add(layer(m.lawn, [-44, -44, 44, -Z - 0.1], () => 1, -0.05, 4), layer(m.lawn, [X + 0.1, -30, 44, 30], () => 1, -0.05, 4), layer(m.lawn, [-44, -30, -X - 0.1, 30], () => 1, -0.05, 4));
  for (let i = 0; i < 14; i++) { const [x, z] = i < 8 ? [-24 + i * 6.8, -Z - 9 - (i % 3) * 3] : [(i % 2 ? 1 : -1) * (X + 9 + (i % 3) * 2), -10 + (i - 8) * 4]; kit.within([x, 0, z], i, () => bareTree(kit, 'bark', { high: 8 + i % 3, thick: 0.26, seed: 11 + i, far: true })); }
  await rest();
  await kit.finish();
  await rest();

  // ---- Light
  const moon = sunlight(scene, '#b4cdff', 7, MOON, [X + 1, Z + 1], { high: HIGH });
  scene.add(new THREE.HemisphereLight('#a9c0c8', '#74786e', 0.88));
  const put = (x, z, color, power, far, y = HIGH - 0.35) => lamp(scene, new THREE.Vector3(x, y, z), color, power, far);
  const hallLight = put(0, 0.4, '#e3f5ea', 26, 11), north = [put(-14, -7.5, '#d5f0e2', 13, 9.5), put(12, -7.5, '#d5f0e2', 13, 9.5)], south = [put(-13, 7.5, '#ffe2b0', 12, 9.5), put(13, 7.5, '#ffe2b0', 12, 9.5)];
  put(-15, 0, '#d9f4ff', 26, 9, 2.1); put(15, 0, '#ffd9a0', 12, 8.5); put(0, -13, '#c8f5d8', 15, 8.5); put(15, 13, '#c4e4ff', 15, 8.5); put(-15, 13, '#ffcf96', 13, 8.5); put(0, 13.6, '#ff4a2c', 15, 8.5, 2.5);
  // Alarm lamps at one end of each corridor: whoever comes from there is seen as a shadow first
  const alarm = [[-1, -7.5], [1, 7.5]].map(([s, z]) => put(s * 20.4, z, '#ff2a16', 13, 7, 2.55));
  // The night in the wards, so that faces are seen too and not only shadows before the windows
  for (const s of [-1, 1]) put(s * 15.5, -11, '#9fc4ff', 12, 9, 2.6);
  const bad = [flicker([north[1]], { seed: 1, glow: m.tube1 }), flicker([south[0]], { seed: 5, glow: m.tube2 }), pulse(alarm)];
  scene.environmentIntensity = 0.42;
  scene.fog = new THREE.FogExp2('#0f1716', 0.014);
  scene.add(sky({ low: [0.09, 0.13, 0.2], high: [0.015, 0.03, 0.07], sun: [0.8, 0.9, 1], way: MOON, clouds: 0.5, cloud: [0.06, 0.08, 0.12], stars: 1.2 }));
  const warn = signals(scene, DOORS.map((d, i) => ({ at: [d.at[0] + (T / 2 + 0.06) * sin(d.turn), 2.72, d.at[1] + (T / 2 + 0.06) * cos(d.turn)], turn: d.turn, shape: new THREE.SphereGeometry(0.085, 14, 8, 0, 2 * PI, 0, PI / 2).rotateX(PI / 2), gate: gates[i] })));
  const motes = createMotes(scene, { sun: moon, lamps: [hallLight], count: 700, box: [13, 3, 13], size: 0.0055, color: [0.8, 0.9, 1], dim: 0.05, drift: [0.015, -0.008, 0.01] });
  return { surround: kit.surround, update(dt) { motes.update(dt); warn.update(dt); for (const f of bad) f(dt); } };
}

// ---- Building ----
function walls(kit) {
  // Plaster with tiles up to TILE on both sides. faces = tints of the tiles on the lower and the higher side, null = nobody sees it
  const put = ({ x0, x1, z, turn = false, holes = [], faces, windows = false }) => {
    const at = (u, y, off) => turn ? [z + off, y, u] : [u, y, z + off], size = (w, h, d) => turn ? [d, h, w] : [w, h, d];
    const skin = (a, b, y0, y1) => {
      kit.box('plaster', ...size(b - a, y1 - y0, T - 0.03), at((a + b) / 2, y0, 0), { edge: 0, tint: '#b7c0b4' });
      for (const [s, tint] of [[-1, faces[0]], [1, faces[1]]]) {
        if (!tint) continue;
        const lay = (name, v0, v1, deep, tint) => { const lo = max(v0, y0), hi = min(v1, y1); if (hi - lo > 0.01) kit.box(name, ...size(b - a, hi - lo, 0.03 + deep), at((a + b) / 2, lo, s * (T / 2 - 0.015)), { edge: 0, tint }); };
        lay('tiles', 0.1, TILE, 0, tint); lay('trim', 0, 0.1, 0.012, '#3c4542'); lay('trim', TILE, TILE + 0.05, 0.012, '#56655f'); lay('plaster', TILE + 0.05, HIGH, -0.006, '#c3cbbd');
      }
    };
    wall(kit, 'plaster', { x0, x1, z, high: HIGH, thick: T, holes, turn, surface: 'concrete', skin });
    for (const h of holes) {
      frame(kit, 'steel', { ...h, z, thick: T, turn, wide: 0.09, out: 0.025, tint: h.y0 ? '#c8cfca' : '#7d8d88', hit: 'metal' });
      if (!h.y0) continue;
      const broken = BROKEN.some(b => abs(b.at[turn ? 1 : 0] - h.at) < 0.1 && abs(b.at[turn ? 0 : 1] - z) < 0.1);
      kit.solid(...size(h.w, h.y1 - h.y0, T), at(h.at, h.y0, 0), 'metal', { shot: false });
      if (broken) { brokenIn(kit, at, size, h, sign0(z)); continue; }
      // Windows without glass: bars that nobody gets through
      for (const u of [-0.42, 0, 0.42]) kit.box('steel', ...size(0.05, h.y1 - h.y0, 0.05), at(h.at + u, h.y0, 0), { edge: 0, tint: '#aab3ae', hit: 'metal' });
      kit.box('steel', ...size(h.w, 0.05, 0.05), at(h.at, (h.y0 + h.y1) / 2, 0), { edge: 0, tint: '#aab3ae', hit: 'metal' });
    }
  };
  const G = '#7fa394', B = '#8aa5b0', S = '#a9a48c';
  for (const [z, x0, x1, holes] of ACROSS) put({ x0, x1, z, holes, faces: [z > 0 ? S : G, z > 0 ? S : B] });
  for (const [z, x0, x1, holes] of ALONG) put({ x0: x0 + T / 2, x1: x1 - T / 2, z, turn: true, holes, faces: [G, B] });
  const hole = d => ({ w: 1.9, y1: 2.3, at: d }), on = (axis, v) => DOORS.filter(d => d.at[axis] === v).map(d => hole(d.at[1 - axis]));
  put({ x0: -X - T / 2, x1: X + T / 2, z: -Z, holes: [...WINDOWS.north.map(W), ...on(1, -Z)], faces: [null, G] });
  put({ x0: -X - T / 2, x1: X + T / 2, z: Z, holes: on(1, Z), faces: [S, null] });
  put({ x0: -Z + T / 2, x1: Z - T / 2, z: -X, turn: true, holes: [...WINDOWS.west.map(W), ...on(0, -X)], faces: [null, B] });
  put({ x0: -Z + T / 2, x1: Z - T / 2, z: X, turn: true, holes: [...WINDOWS.east.map(W), ...on(0, X)], faces: [B, null] });
}
const sign0 = z => z < 0 ? 1 : -1;
// What is left of a window they come through: bent bars, a board that hangs on one nail, blood on the sill
function brokenIn(kit, at, size, h, into) {
  const o = { tint: '#8f9893', hit: 'metal' }, bent = (u, y0, y1, out) => kit.put('steel', pipe([at(h.at + u, y0, 0), at(h.at + u * 0.8, (y0 * 2 + y1) / 3, into * out * 0.4), at(h.at + u * 0.5, y1, into * out)], 0.022, 6), [0, 0, 0], o);
  bent(-0.62, h.y1, h.y1 - 0.5, 0.3); bent(0.5, h.y1, h.y1 - 0.42, 0.4); bent(0.7, h.y0, h.y0 + 0.26, -0.35);
  kit.box('plaster', ...size(0.34, 0.012, T + 0.06), at(h.at + 0.2, h.y0, 0), { edge: 0, tint: '#4a0906' }); kit.box('plaster', ...size(0.2, 0.012, T + 0.06), at(h.at - 0.4, h.y0, 0), { edge: 0, tint: '#5a0d08' });
}
function ceiling(kit, rnd) {
  kit.box('panels', 2 * X + T, 0.12, 2 * Z + T, [0, HIGH, 0], { edge: 0 }); kit.box('dark', 2 * X + 1, 0.1, 2 * Z + 1, [0, HIGH + 0.35, 0], { edge: 0 });
  kit.solid(2 * X + 7, 0.4, 2 * Z + 7, [0, HIGH, 0], 'concrete');
  // Panels that fell down, some hang on a wire
  for (let i = 0; i < 44; i++) {
    const x = floor(rnd.of(-X + 1, X - 1) / 0.6) * 0.6 + 0.3, z = floor(rnd.of(-Z + 1, Z - 1) / 0.6) * 0.6 + 0.3;
    if ([...ACROSS.map(w => abs(z - w[0])), ...ALONG.map(w => abs(x - w[0]))].some(d => d < 0.6)) continue;
    kit.box('dark', 0.58, 0.01, 0.58, [x, HIGH - 0.008, z], { edge: 0 });
    if (i % 3 === 0) kit.put('panels', new THREE.BoxGeometry(0.58, 0.02, 0.58), [x + 0.05, HIGH - 0.26, z], { turn: [0, 0, 1.15], tint: '#a9ab9e' });
    if (i % 3 === 1) kit.put('rubber', pipe([[x, HIGH, z], [x + 0.1, HIGH - 0.4, z + 0.04], [x + 0.02, HIGH - 0.75, z + 0.1], [x + 0.16, HIGH - 0.95, z]], 0.011, 5), [0, 0, 0], { tint: '#1a1c1e' });
  }
  const tube = (x, z, turn, name) => kit.within([x, 0, z], turn, () => { kit.box('steel', 1.3, 0.05, 0.3, [0, HIGH - 0.05, 0], { tint: '#cfd5cf', edge: 0.01 }); for (const s of [-0.07, 0.07]) kit.box(name, 1.2, 0.025, 0.035, [0, HIGH - 0.076, s], { edge: 0, uv: 'own' }); });
  for (const [x, z, t, n] of [[-14, -7.5, 0, 'tube'], [12, -7.5, 0, 'tube1'], [-13, 7.5, 0, 'tube2'], [13, 7.5, 0, 'tube'], [0, 0.4, 0, 'tube'], [-3, 0.4, 0, 'tube'], [3, 0.4, 0, 'tube'], [15, 0, PI / 2, 'tube'], [0, -13, 0, 'tube'], [15, 13, 0, 'tube'], [-15, 13, 0, 'tube'], [-19.5, -7.5, 0, 'off'], [-7, -7.5, 0, 'off'], [2, -7.5, 0, 'off'], [19, -7.5, 0, 'off'], [-19.5, 7.5, 0, 'off'], [-5, 7.5, 0, 'off'], [5, 7.5, 0, 'off'], [19, 7.5, 0, 'off'], [-14, -13, 0, 'off'], [14, -13, 0, 'off']]) tube(x, z, t, n);
  // Pipes along the corridors
  for (const z of [-8.75, 6.25]) for (const [i, tint] of ['#9aa39c', '#8a4a36'].entries()) kit.put('steel', new THREE.CylinderGeometry(0.05, 0.05, 2 * X - 0.3, 10).rotateZ(PI / 2), [0, HIGH - 0.14 - i * 0.13, z], { tint, hit: 'metal' });
}
// The end of a corridor: doors of a lift that stay open. Elsewhere a torn frame
function gateFront(kit, lift) {
  const z = T / 2 + 0.03;
  if (lift) {
    for (const s of [-1, 1]) { kit.box('steel', 0.24, 2.4, 0.06, [s * 1.08, 0, z], { tint: '#9aa3a1', hit: 'metal' }); kit.box('steel', 0.1, 2.28, 0.05, [s * 0.9, 0, 0], { tint: '#b9c0be', hit: 'metal' }); }
    kit.box('steel', 2.4, 0.2, 0.06, [0, 2.3, z], { tint: '#9aa3a1', hit: 'metal' }); kit.box('stripes', 1.9, 0.006, 0.16, [0, 0, z + 0.06], { edge: 0 }); kit.box('steel', 0.12, 0.22, 0.03, [1.3, 1.1, z], { tint: '#5a6361' });
  } else for (const [x, y, t] of [[-0.6, 2.32, 0.12], [0.5, 2.38, -0.08]]) kit.put('wood', new THREE.BoxGeometry(1.2, 0.14, 0.03), [x, y, z], { turn: [0, 0, t], uv: 'grain', tint: '#8a7358', hit: 'wood' });
}

// ---- Things ----
const STEEL = '#c3cac7', FRAME = '#d8ddd6';
const tube = (kit, points, r = 0.017, tint = STEEL, hit = 'metal') => kit.put('steel', pipe(points, r, 6), [0, 0, 0], { tint, hit });
const legs = (kit, w, d, h, r = 0.02, tint = STEEL) => { for (const a of [-1, 1]) for (const b of [-1, 1]) kit.put('steel', new THREE.CylinderGeometry(r, r, h, 8), [a * w / 2, h / 2, b * d / 2], { tint, hit: 'metal' }); };
const wheels = (kit, w, d) => { for (const a of [-1, 1]) for (const b of [-1, 1]) kit.put('rubber', new THREE.CylinderGeometry(0.06, 0.06, 0.03, 12).rotateZ(PI / 2), [a * w / 2, 0.06, b * d / 2], { tint: '#1c1e1f' }); };
// The head of the bed looks to -z
function bed(kit, rnd, { sheet = true } = {}) {
  const o = { tint: FRAME, hit: 'metal' };
  legs(kit, 0.82, 1.9, 0.5, 0.022, FRAME); wheels(kit, 0.82, 1.9);
  for (const s of [-1, 1]) kit.box('steel', 0.05, 0.07, 2.0, [s * 0.44, 0.42, 0], o); kit.box('steel', 0.88, 0.04, 1.96, [0, 0.44, 0], { tint: '#8b9390' });
  for (const [z, h] of [[-1.0, 1.08], [1.0, 0.86]]) { tube(kit, [[-0.44, 0.2, z], [-0.44, h - 0.06, z], [-0.38, h, z], [0.38, h, z], [0.44, h - 0.06, z], [0.44, 0.2, z]], 0.02, FRAME); for (const u of [-0.22, 0, 0.22]) kit.put('steel', new THREE.CylinderGeometry(0.01, 0.01, h - 0.45, 6), [u, (h + 0.45) / 2, z], o); }
  kit.box('cloth', 0.86, 0.15, 1.9, [0, 0.48, 0], { tint: '#b7b7a5', edge: 0.04, hit: 'cloth' }); kit.box('cloth', 0.56, 0.1, 0.34, [rnd.of(-0.08, 0.08), 0.63, -0.72], { tint: '#d3d3c6', edge: 0.045, turn: rnd.of(-0.2, 0.2) });
  if (sheet) { const g = new THREE.PlaneGeometry(1.04, 1.2, 14, 14).rotateX(-PI / 2), p = g.attributes.position, k = rnd() * 9; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, 0.645 + 0.02 * sin(x * 13 + z * 7 + k) + 0.014 * sin(z * 19 + k) - 0.55 * max(0, abs(x) - 0.42)); } g.computeVertexNormals(); kit.put('cloth', g, [0, 0, 0.35], { tint: rnd.pick(['#8fae9f', '#9fb1bd', '#c3c1ae']) }); }
  stands(kit, 0.94, 0.66, 2.06, [0, 0, 0], 'cloth');
}
function gurney(kit) {
  legs(kit, 0.5, 1.4, 0.75); wheels(kit, 0.5, 1.4);
  kit.box('steel', 0.62, 0.05, 1.95, [0, 0.72, 0], { tint: STEEL, hit: 'metal' }); kit.box('leather', 0.58, 0.09, 1.9, [0, 0.77, 0], { tint: '#28323a', edge: 0.03, hit: 'cloth' });
  for (const s of [-1, 1]) tube(kit, [[s * 0.33, 0.74, -0.6], [s * 0.33, 0.98, -0.55], [s * 0.33, 0.98, 0.35], [s * 0.33, 0.74, 0.4]], 0.012);
  for (const s of [-1, 1]) bar(kit, 'steel', [s * 0.25, 0.2, -0.7], [s * 0.25, 0.7, 0.7], 0.014, { tint: STEEL, hit: 'metal' });
  stands(kit, 0.68, 0.9, 1.98, [0, 0, 0], 'metal');
}
function drip(kit) { for (let i = 0; i < 5; i++) { const a = i * 2 * PI / 5; bar(kit, 'steel', [0, 0.1, 0], [cos(a) * 0.26, 0.04, sin(a) * 0.26], 0.012, { tint: STEEL }); } kit.put('steel', new THREE.CylinderGeometry(0.012, 0.012, 1.85, 8), [0, 1.02, 0], { tint: STEEL, hit: 'metal' }); kit.box('steel', 0.34, 0.015, 0.015, [0, 1.94, 0], { tint: STEEL }); kit.box('plastic', 0.12, 0.2, 0.035, [0.13, 1.68, 0], { edge: 0.015, tint: '#cfd8d2' }); kit.put('plastic', pipe([[0.13, 1.68, 0], [0.16, 1.2, 0.04], [0.04, 0.95, 0.1]], 0.004, 4), [0, 0, 0], { tint: '#cfd8d2' }); }
// A curtain on a rail along x
function curtain(kit, w, tint) {
  const n = 40, g = new THREE.PlaneGeometry(w, 1.75, n, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.045 * sin(p.getX(i) * 31) + 0.015 * sin(p.getX(i) * 11)); g.computeVertexNormals();
  kit.put('cloth', g, [0, 1.23, 0], { tint }); kit.shape(new THREE.BoxGeometry(w, 1.75, 0.05), [0, 1.23, 0], 'cloth');
  for (const s of [-1, 1]) kit.put('steel', new THREE.CylinderGeometry(0.018, 0.018, 2.12, 8), [s * (w / 2 + 0.04), 1.06, 0], { tint: STEEL, hit: 'metal' }); kit.put('steel', new THREE.CylinderGeometry(0.014, 0.014, w + 0.1, 8).rotateZ(PI / 2), [0, 2.12, 0], { tint: STEEL });
  kit.solid(w + 0.1, 2.1, 0.12, [0, 0, 0], 'cloth', { shot: false });
}
function locker(kit, w, h, d, tint = '#8fa09a', doors = 2) {
  kit.block('steel', w, h, d, [0, 0, 0], 'metal', { tint, edge: 0.012 });
  for (let i = 0; i < doors; i++) { const u = -w / 2 + (i + 0.5) * w / doors; kit.box('steel', w / doors - 0.03, h - 0.1, 0.012, [u, 0.05, d / 2 + 0.004], { tint, edge: 0.004 }); kit.box('steel', 0.02, 0.12, 0.02, [u + w / doors * 0.35, h * 0.52, d / 2 + 0.02], { tint: '#e0e4e0', edge: 0 }); }
}
function wheelchair(kit) {
  const dark = '#23282b';
  for (const s of [-1, 1]) { kit.put('rubber', new THREE.TorusGeometry(0.29, 0.02, 7, 28).rotateY(PI / 2), [s * 0.28, 0.31, 0.12], { tint: '#17191a', hit: 'rubber' }); for (let i = 0; i < 4; i++) kit.put('steel', new THREE.BoxGeometry(0.008, 0.56, 0.008), [s * 0.28, 0.31, 0.12], { turn: [i * PI / 4, 0, 0], tint: STEEL }); tube(kit, [[s * 0.24, 0.12, -0.34], [s * 0.24, 0.46, -0.28], [s * 0.24, 0.48, 0.2], [s * 0.24, 0.92, 0.27], [s * 0.24, 0.94, 0.38]], 0.013); tube(kit, [[s * 0.24, 0.48, -0.24], [s * 0.24, 0.7, -0.22], [s * 0.24, 0.7, 0.2]], 0.013); }
  kit.box('leather', 0.46, 0.04, 0.44, [0, 0.46, -0.02], { tint: dark, hit: 'cloth' }); kit.put('leather', new THREE.BoxGeometry(0.46, 0.42, 0.03), [0, 0.72, 0.23], { turn: [0.15, 0, 0], tint: dark, hit: 'cloth' });
  stands(kit, 0.6, 0.7, 0.72, [0, 0, 0.02], 'metal');
}
function table(kit, w, d, h = 0.76, tint = '#cfd3ca') { kit.box('plastic', w, 0.035, d, [0, h - 0.035, 0], { tint, hit: 'wood' }); legs(kit, w - 0.12, d - 0.12, h - 0.035, 0.018); stands(kit, w, h, d, [0, 0, 0], 'wood'); }
function stool(kit) { kit.box('plastic', 0.4, 0.03, 0.4, [0, 0.44, 0], { tint: '#b3693c', edge: 0.012 }); kit.put('plastic', new THREE.BoxGeometry(0.4, 0.34, 0.025), [0, 0.68, 0.2], { turn: [0.12, 0, 0], tint: '#b3693c' }); legs(kit, 0.34, 0.34, 0.44, 0.012); }
// A row of chairs that are joined, their backs to -z
function chairs(kit, n) { const w = n * 0.56; kit.box('steel', w, 0.05, 0.06, [0, 0.36, 0], { tint: '#5a6361', hit: 'metal' }); for (const s of [-1, 1]) { kit.box('steel', 0.05, 0.36, 0.06, [s * (w / 2 - 0.3), 0, 0], { tint: '#5a6361', hit: 'metal' }); kit.box('steel', 0.05, 0.04, 0.5, [s * (w / 2 - 0.3), 0, 0], { tint: '#5a6361' }); } for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * 0.56; kit.box('plastic', 0.48, 0.05, 0.44, [x, 0.41, 0.04], { tint: '#3f6e7c', edge: 0.02, hit: 'wood' }); kit.put('plastic', new THREE.BoxGeometry(0.48, 0.42, 0.035), [x, 0.68, -0.2], { turn: [-0.14, 0, 0], tint: '#3f6e7c', hit: 'wood' }); } stands(kit, w, 0.46, 0.5, [0, 0, 0.02], 'wood'); stands(kit, w, 0.42, 0.14, [0, 0.46, -0.2], 'wood'); }
function basin(kit) { kit.box('white2', 0.55, 0.16, 0.42, [0, 0.74, 0.2], { edge: 0.04, hit: 'tile' }); kit.box('dark', 0.4, 0.005, 0.27, [0, 0.9, 0.22], { edge: 0 }); tube(kit, [[0, 0.9, 0.04], [0, 1.1, 0.05], [0, 1.12, 0.18]], 0.012); kit.box('mirror', 0.5, 0.7, 0.012, [0, 1.35, 0.008], { edge: 0, uv: 'own' }); }

// ---- Rooms ----
function ward(kit, [x0, , x1], rnd, s) {
  const mid = (x0 + x1) / 2, tint = s < 0 ? '#7fa08d' : '#87a0b0';
  // Beds with their heads under the windows, curtains between them
  for (const [i, x] of [-5.6, -1.9, 1.9, 5.6].entries()) if (x !== 1.9 * s) kit.within([mid + x, 0, -Z + T / 2 + 1.12], 0, () => { bed(kit, rnd); if (i % 2) kit.within([-0.78, 0, -0.55], 0, () => drip(kit)); else kit.within([0.86, 0, -0.75], 0, () => locker(kit, 0.45, 0.72, 0.42, '#c9cbbd', 1)); });
  for (const x of [-3.75, 3.75]) kit.within([mid + x, 0, -Z + 1.35], PI / 2, () => curtain(kit, 2.0, tint));
  // The other side between the doors, one bed stands across the room
  for (const x of [-1.6, 1.6]) kit.within([mid + x, 0, -9 - T / 2 - 1.12], PI, () => bed(kit, rnd));
  kit.within([mid, 0, -10.2], PI / 2, () => curtain(kit, 1.9, tint));
  kit.within([mid - 6.6 * s, 0, -9 - T / 2 - 0.24], PI, () => locker(kit, 1.1, 1.95, 0.42)); kit.within([mid + 5.7 * s, 0, -9 - T / 2 - 0.01], PI, () => basin(kit));
  kit.within([mid + 5.4 * s, 0, -12.6], 0, () => wheelchair(kit));
}
function laboratory(kit, rnd) {
  // Two islands with shelves above them, bottles and glass
  for (const x of [-2.6, 2.6]) kit.within([x, 0, -12.6], PI / 2, () => {
    kit.box('steel', 3.2, 0.84, 0.72, [0, 0, 0], { tint: '#92a59e', hit: 'metal' }); kit.box('dark', 3.3, 0.05, 0.86, [0, 0.84, 0], { hit: 'tile' }); stands(kit, 3.3, 0.89, 0.86, [0, 0, 0], 'tile');
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { kit.box('steel', 0.74, 0.72, 0.012, [-1.2 + i * 0.8, 0.06, s * 0.363], { tint: '#a7b8b1', edge: 0.004 }); kit.box('steel', 0.14, 0.015, 0.02, [-1.2 + i * 0.8, 0.68, s * 0.375], { tint: '#e0e4e0', edge: 0 }); }
    for (const u of [-1.45, 1.45]) kit.box('steel', 0.04, 0.7, 0.2, [u, 0.89, 0], { tint: STEEL, hit: 'metal' }); for (const y of [1.22, 1.56]) kit.box('steel', 2.94, 0.025, 0.24, [0, y, 0], { tint: STEEL, hit: 'metal' });
    for (const y of [0.89, 1.245, 1.585]) for (let i = 0; i < 11; i++) if (rnd() < 0.62) { const h = rnd.of(0.09, 0.2), r = rnd.of(0.025, 0.045); kit.put('glass', upright([[0, 0], [0, r], [h * 0.65, r], [h * 0.8, r * 0.4], [h, r * 0.4], [h, 0]], 10, 0.002), [-1.3 + i * 0.26, y, rnd.of(-0.06, 0.06)], { tint: rnd.pick(['#4a2a12', '#7c8f86', '#2f6b52', '#b7a44a']) }); }
  });
  kit.within([-4.9, 0, -Z + 0.45], 0, () => locker(kit, 1.5, 1.95, 0.45, '#b4bcb6')); kit.within([4.9, 0, -Z + 0.45], 0, () => locker(kit, 1.5, 1.95, 0.45, '#b4bcb6'));
  for (const x of [-4.4, 4.4]) kit.within([x, 0, -9 - T / 2 - 0.36], PI, () => { kit.block('steel', 1.8, 0.88, 0.6, [0, 0, 0], 'metal', { tint: '#92a59e' }); kit.box('dark', 1.86, 0.04, 0.66, [0, 0.88, 0]); kit.box('white2', 0.5, 0.42, 0.4, [-0.4, 0.92, 0], { edge: 0.03, tint: '#aab3ad' }); kit.box('screen', 0.32, 0.24, 0.01, [-0.4, 1.02, 0.203], { edge: 0, uv: 'own' }); });
  // Rubble at the hole in the wall
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const r = rnd.of(0.05, 0.15); kit.put('plaster', new THREE.IcosahedronGeometry(r, 0), [s * rnd.of(0.95, 1.9), r * 0.5, -Z + rnd.of(0.25, 1.3)], { turn: i, tint: '#8f8f86' }); }
}
function surgery(kit, rnd) {
  kit.within([-15, 0, 0], 0, () => {
    kit.box('steel', 0.7, 0.12, 0.9, [0, 0, 0], { tint: '#7e8a87', edge: 0.03, hit: 'metal' }); kit.box('steel', 0.34, 0.6, 0.4, [0, 0.1, 0], { tint: STEEL, hit: 'metal' }); kit.box('steel', 0.62, 0.06, 2.0, [0, 0.72, 0], { tint: STEEL, hit: 'metal' });
    for (const [z, d] of [[-0.72, 0.5], [0, 0.88], [0.76, 0.56]]) kit.box('leather', 0.6, 0.09, d, [0, 0.78, z], { tint: '#1f3a3a', edge: 0.03, hit: 'cloth' }); for (const s of [-1, 1]) kit.box('leather', 0.55, 0.05, 0.14, [s * 0.56, 0.78, -0.4], { tint: '#1f3a3a', edge: 0.02 });
    stands(kit, 0.72, 0.87, 2.04, [0, 0, 0], 'metal');
    // The lamp over the table
    kit.put('steel', new THREE.CylinderGeometry(0.03, 0.03, 0.8, 10), [0.5, HIGH - 0.4, 0], { tint: FRAME }); bar(kit, 'steel', [0.5, HIGH - 0.75, 0], [0, 2.3, 0], 0.025, { tint: FRAME }); kit.put('steel', upright([[0, 0.44], [0.05, 0.42], [0.14, 0.2], [0.2, 0]], 28), [0, 2.14, 0], { tint: FRAME, hit: 'metal' }); for (let i = 0; i < 6; i++) { const a = i * PI / 3; kit.put('tube', new THREE.CylinderGeometry(0.075, 0.075, 0.012, 14), [cos(a) * 0.27, 2.135, sin(a) * 0.27], { uv: 'own' }); }
  });
  const trolley = (x, z, t) => kit.within([x, 0, z], t, () => { legs(kit, 0.6, 0.4, 0.85, 0.014); wheels(kit, 0.6, 0.4); for (const y of [0.25, 0.84]) kit.box('steel', 0.68, 0.025, 0.46, [0, y, 0], { tint: STEEL, hit: 'metal' }); for (let i = 0; i < 7; i++) kit.box('steel', 0.012, 0.006, 0.16, [-0.24 + i * 0.075, 0.866, rnd.of(-0.06, 0.06)], { edge: 0, turn: rnd.of(-0.2, 0.2), tint: '#eef2f0' }); stands(kit, 0.68, 0.87, 0.46, [0, 0, 0], 'metal'); });
  trolley(-13.4, -1.3, 0); trolley(-16.6, 1.4, 0);
  kit.within([-13.2, 0, 1.9], 0, () => { kit.block('steel', 0.62, 1.25, 0.56, [0, 0.08, 0], 'metal', { tint: '#aeb9b4', edge: 0.03 }); kit.box('screen', 0.42, 0.28, 0.01, [0, 0.95, 0.285], { edge: 0, uv: 'own' }); kit.box('steel', 0.03, 0.6, 0.03, [0, 1.33, 0], { tint: STEEL }); kit.put('plastic', new THREE.CylinderGeometry(0.08, 0.08, 0.22, 14), [0.18, 1.45, 0], { tint: '#40504c' }); });
  for (const z of [-4.6, 4.6]) for (const x of [-20.6, -9.6]) kit.within([x, 0, z], x < -15 ? PI / 2 : -PI / 2, () => locker(kit, 1.3, 1.95, 0.45, '#9db3ab')); for (const x of [-18, -17.2]) kit.within([x, 0, -6 + T / 2 + 0.01], 0, () => basin(kit));
  kit.within([-11, 0, -3], 0, () => gurney(kit)); kit.within([-18.6, 0, 3.1], PI / 2, () => gurney(kit)); kit.within([-10.6, 0, 2.2], 0, () => curtain(kit, 2.2, '#5f8f86')); kit.within([-18.4, 0, -2.6], 0, () => curtain(kit, 2.2, '#5f8f86'));
}
function hall(kit, rnd) {
  // The desk where people were received: a horseshoe open to the north
  const desk = (w, d, x, z) => { kit.box('wood', w, 1.05, d, [x, 0, z], { uv: 'grain', tint: '#8a7a62', hit: 'wood', edge: 0.015 }); kit.box('white2', w + 0.1, 0.05, d + 0.1, [x, 1.05, z], { tint: '#c9cec6', hit: 'wood' }); kit.box('steel', w + 0.02, 0.1, d + 0.02, [x, 0, z], { tint: '#39413f' }); stands(kit, w + 0.1, 1.1, d + 0.1, [x, 0, z], 'wood'); };
  desk(4.4, 0.55, 0, 1.2); desk(0.55, 1.5, -1.93, 0.15); desk(0.55, 1.5, 1.93, 0.15);
  kit.box('steel', 0.46, 0.34, 0.04, [-0.8, 1.2, 1.15], { tint: '#2a2f30' }); kit.box('screen', 0.42, 0.29, 0.01, [-0.8, 1.225, 1.125], { edge: 0, uv: 'own' }); kit.box('paper', 0.3, 0.05, 0.22, [0.9, 1.1, 1.2], { edge: 0, turn: 0.3 });
  kit.put('sign', board(kit, 0, 2.6, 0.4), [0, 2.55, 1.2], { uv: 'own', tint: '#dff0e8' }); kit.put('sign', board(kit, 0, 2.6, 0.4), [0, 2.55, 1.12], { uv: 'own', tint: '#dff0e8', turn: PI }); kit.box('steel', 2.8, 0.5, 0.07, [0, 2.3, 1.16], { tint: '#2f5a55', hit: 'metal' }); for (const x of [-1.2, 1.2]) kit.box('steel', 0.02, 0.32, 0.02, [x, 2.8, 1.16], { edge: 0, tint: '#333' });
  for (const [x, z] of [[-5, -3], [5, -3], [-5, 3.2], [5, 3.2]]) { kit.block('tiles', 0.6, HIGH, 0.6, [x, 0, z], 'tile', { edge: 0.015, tint: '#8fb0a4' }); }
  kit.within([-6.2, 0, -4.9], PI / 4 * 0, () => plant(kit)); kit.within([6.6, 0, 4.9], 0, () => plant(kit));
  kit.within([-7.4, 0, 3.6], PI / 2, () => chairs(kit, 4)); kit.within([7.4, 0, -3.4], -PI / 2, () => chairs(kit, 4)); kit.within([2.8, 0, -4.2], 0, () => wheelchair(kit)); kit.within([-2.6, 0, -3.4], PI / 2, () => gurney(kit)); void rnd;
}
function plant(kit) { kit.put('plastic', upright([[0, 0], [0, 0.2], [0.5, 0.28], [0.5, 0.24], [0.44, 0]], 20), [0, 0, 0], { tint: '#77847d', hit: 'tile' }); stands(kit, 0.5, 0.5, 0.5, [0, 0, 0], 'tile'); for (let i = 0; i < 9; i++) { const a = i * 2.4; kit.put('bark', pipe([[0, 0.4, 0], [cos(a) * 0.12, 0.9, sin(a) * 0.12], [cos(a) * 0.4, 1.1 + (i % 4) * 0.13, sin(a) * 0.4]], 0.009, 5), [0, 0, 0], { uv: 'own' }); } }
function storage(kit, rnd) {
  // Shelves in three lanes, boxes on them
  const shelf = (x, z, w) => kit.within([x, 0, z], 0, () => {
    for (const a of [-1, 1]) for (const b of [-1, 1]) kit.box('steel', 0.045, 2.1, 0.045, [a * (w / 2 - 0.02), 0, b * 0.25], { tint: '#6f7c86', edge: 0, hit: 'metal' });
    for (const y of [0.14, 0.76, 1.38, 2.0]) { kit.box('steel', w, 0.03, 0.55, [0, y, 0], { tint: '#8d99a1', edge: 0, hit: 'metal' }); if (y < 2) for (let u = -w / 2 + 0.3; u < w / 2 - 0.2; u += 0.56) if (rnd() < 0.75) { const h = rnd.of(0.22, 0.46); kit.box(rnd() < 0.7 ? 'card' : 'plastic', rnd.of(0.36, 0.5), h, 0.42, [u, y + 0.03, rnd.of(-0.04, 0.04)], { turn: rnd.of(-0.08, 0.08), tint: rnd.pick(['#a78a63', '#b89a70', '#8c7350']), hit: 'cardboard' }); } }
    stands(kit, w, 2.1, 0.57, [0, 0, 0], 'metal');
  });
  shelf(12.6, -3.3, 3.8); shelf(18.4, -3.3, 2.8); shelf(12.6, 3.3, 3.8); shelf(17.3, 3.3, 2.2);
  kit.within([15.2, 0, 0.1], 0, () => { kit.block('steel', 1.8, 0.5, 1.0, [0, 0.12, 0], 'metal', { tint: '#6d7d86', edge: 0.02 }); legs(kit, 1.6, 0.8, 0.12, 0.03); for (let i = 0; i < 6; i++) kit.box('cloth', rnd.of(0.4, 0.7), rnd.of(0.1, 0.2), rnd.of(0.3, 0.5), [rnd.of(-0.5, 0.5), 0.58, rnd.of(-0.2, 0.2)], { turn: rnd() * 3, tint: rnd.pick(['#b9beb0', '#8fae9f', '#7a2a26']), edge: 0.05 }); });
  for (const z of [-0.9, 1.3]) kit.within([20.9, 0, z], -PI / 2, () => { kit.block('white2', 0.85, 1.0, 0.75, [0, 0, 0], 'metal', { edge: 0.03, tint: '#b9c0ba' }); kit.put('steel', new THREE.TorusGeometry(0.22, 0.04, 8, 26), [0, 0.52, 0.38], { tint: '#80898a' }); kit.put('dark', new THREE.CircleGeometry(0.2, 22), [0, 0.52, 0.381], { uv: 'own' }); });
  kit.within([9.8, 0, 3.6], PI / 2, () => gurney(kit));
}
function canteen(kit, rnd) {
  for (const [x, z, t] of [[-19.4, 11.6, 0], [-15.6, 11.8, 0], [-11.8, 12.2, 0], [-19.2, 15, 0], [-12, 14.7, 0]]) kit.within([x, 0, z], t, () => { table(kit, 1.5, 0.8); for (const [u, v, q] of [[-0.4, 0.68, 0.1], [0.45, -0.68, PI - 0.2]]) if (rnd() < 0.8) kit.within([u, 0, v], q, () => stool(kit)); if (rnd() < 0.7) { kit.box('plastic', 0.42, 0.015, 0.3, [0.2, 0.76, 0.1], { tint: '#8a5a3c', edge: 0.005, turn: 0.2 }); kit.put('white2', upright([[0, 0], [0, 0.05], [0.025, 0.11], [0.028, 0.11], [0.012, 0.05], [0.01, 0]], 16, 0.001), [0.2, 0.775, 0.1]); } });
  // Thrown over
  kit.within([-15.4, 0, 14.6], 0, () => { kit.box('plastic', 1.5, 0.8, 0.04, [0, 0, 0], { tint: '#cfd3ca', hit: 'wood' }); for (const s of [-1, 1]) for (const y of [0.08, 0.72]) kit.put('steel', new THREE.CylinderGeometry(0.018, 0.018, 0.72, 8).rotateX(PI / 2), [s * 0.68, y, 0.38], { tint: STEEL, hit: 'metal' }); stands(kit, 1.5, 0.8, 0.74, [0, 0, 0.36], 'wood'); });
  for (const [x, tint] of [[-9.0, '#8f2a22'], [-9.95, '#27566e']]) kit.within([x, 0, Z - T / 2 - 0.42], PI, () => { kit.block('steel', 0.88, 1.85, 0.78, [0, 0, 0], 'metal', { tint, edge: 0.03 }); kit.box('screen', 0.56, 1.15, 0.01, [-0.1, 0.52, 0.392], { edge: 0, uv: 'own' }); kit.box('dark', 0.5, 0.16, 0.01, [-0.1, 0.22, 0.392], { edge: 0 }); });
}
function foyer(kit, rnd) {
  // The main entrance: doors nailed up with boards, everything heavy pushed against them
  kit.box('steel', 4.2, 2.6, 0.06, [0, 0, Z - T / 2 - 0.04], { tint: '#4a5754' }); for (const x of [-1.05, 1.05]) kit.box('night', 1.9, 2.2, 0.01, [x, 0.2, Z - T / 2 - 0.075], { edge: 0, uv: 'own' }); for (const x of [-2.05, 0, 2.05]) kit.box('steel', 0.1, 2.6, 0.08, [x, 0, Z - T / 2 - 0.08], { tint: '#6f7f7a' });
  for (const [y, t, x] of [[0.7, 0.06, 0.1], [1.2, -0.09, -0.2], [1.65, 0.04, 0.15], [2.1, -0.05, 0]]) kit.put('wood', new THREE.BoxGeometry(4.3, 0.2, 0.035), [x, y, Z - T / 2 - 0.15], { turn: [0, 0, t], uv: 'grain', tint: rnd.pick(['#a58a68', '#8f7657', '#b59a76']), hit: 'wood' });
  kit.within([-1.2, 0, 16.1], PI / 2, () => { kit.box('steel', 0.9, 0.6, 1.9, [0, 0.0, 0], { tint: '#6d7a74', hit: 'metal' }); stands(kit, 0.9, 0.6, 1.9, [0, 0, 0], 'metal'); }); kit.within([1.25, 0, 16.2], 0, () => locker(kit, 1.9, 0.95, 0.6, '#8f9c96', 4)); kit.box('card', 0.5, 0.4, 0.45, [-1.3, 0.6, 16.1], { tint: '#a78a63', turn: 0.3 });
  for (const s of [-1, 1]) kit.within([s * 5.2, 0, 11.6], PI / 2, () => chairs(kit, 4)); kit.within([-4.4, 0, 14.8], 0.0, () => chairs(kit, 3)); kit.within([5.6, 0, 15.2], 0, () => plant(kit)); kit.within([2.2, 0, 11.4], 0, () => wheelchair(kit)); kit.within([-2.4, 0, 13], 0, () => gurney(kit));
}
function morgue(kit, rnd) {
  // Drawers for the dead along the wall, some pulled out
  const drawers = (x, n, out) => kit.within([x, 0, Z - T / 2 - 0.4], PI, () => {
    const w = n * 0.82; kit.block('steel', w, 2.25, 0.78, [0, 0, 0], 'metal', { tint: '#a5b1ae', edge: 0.01 });
    for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) { const u = -w / 2 + (i + 0.5) * 0.82, y = 0.1 + j * 0.71; if (out === i && j === 0) { kit.box('dark', 0.7, 0.58, 0.01, [u, y, 0.392], { edge: 0 }); kit.box('steel', 0.62, 0.06, 1.7, [u, y + 0.3, 1.2], { tint: STEEL, hit: 'metal' }); body(kit, [u, y + 0.36, 1.2]); stands(kit, 0.62, 0.72, 1.7, [u, 0, 1.2], 'metal'); continue; } kit.box('steel', 0.76, 0.64, 0.03, [u, y, 0.4], { tint: '#c0cac7', edge: 0.012 }); kit.box('steel', 0.2, 0.03, 0.05, [u, y + 0.4, 0.43], { tint: '#6b7674' }); }
  });
  drawers(11.2, 4, 1); drawers(19.2, 5, 2);
  for (const [x, dead] of [[12.4, true], [17.8, false]]) kit.within([x, 0, 12.0], PI / 2, () => { kit.box('steel', 0.5, 0.8, 0.5, [0, 0, 0], { tint: '#8d9896', hit: 'metal' }); kit.box('steel', 0.82, 0.08, 2.1, [0, 0.8, 0], { tint: STEEL, hit: 'metal', edge: 0.02 }); for (const s of [-1, 1]) kit.box('steel', 0.03, 0.06, 2.1, [s * 0.4, 0.86, 0], { tint: STEEL }); stands(kit, 0.82, 0.9, 2.1, [0, 0, 0], 'metal'); if (dead) body(kit, [0, 0.88, 0]); });
  kit.within([X - T / 2 - 0.3, 0, 12.6], -PI / 2, () => { kit.block('steel', 1.8, 0.85, 0.55, [0, 0, 0], 'metal', { tint: '#92a59e' }); kit.box('white2', 1.86, 0.05, 0.6, [0, 0.85, 0]); });
}
// The last three are written with fingers
const WORDS = ['RECEPTION', '← WARD A    LABORATORY →', '← LABORATORY    WARD B →', '← CANTEEN    EXIT →', '← EXIT    MORGUE →', 'EXIT', 'THEY HEAR YOU', 'DO NOT SLEEP', 'NO WAY OUT'];
// Somebody under a sheet, along z
function body(kit, [x, y, z]) { const g = new THREE.PlaneGeometry(0.74, 1.86, 18, 36).rotateX(-PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 0.3, v = p.getZ(i), w = v < -0.62 ? 0.42 : v < -0.45 ? 0.6 : v < 0.1 ? 0.95 : 0.7, high = v < -0.62 ? 0.21 * Math.sqrt(max(0, 1 - ((v + 0.75) / 0.17) ** 2)) : v > 0.72 ? 0.2 : 0.22 - 0.08 * soft(-0.1, 0.6, v); p.setY(i, max(0.012, high * Math.sqrt(max(0, 1 - (u / w) ** 2))) + 0.006 * sin(v * 23 + u * 5)); } g.computeVertexNormals(); kit.put('cloth', g, [x, y, z], { tint: '#c4c8bd' }); kit.shape(new THREE.BoxGeometry(0.42, 0.17, 1.6), [x, y + 0.085, z], 'cloth'); }
function corridors(kit, rnd) {
  // Things left at the walls, there is always a way of two metres beside them
  for (const [x, z] of [[-6.8, -8.45], [7.2, -6.5], [-11, 6.55], [15.4, 8.45]]) kit.within([x, 0, z], PI / 2, () => gurney(kit));
  for (const [x, z, t] of [[-12.6, -8.6, 0], [12.9, -8.6, 0], [-14.8, 8.6, PI], [6.2, 8.6, PI]]) kit.within([x, 0, z], t, () => chairs(kit, 3));
  for (const [x, z, t] of [[-19.6, -6.4, PI], [20, -6.4, PI], [-7.6, 6.4, 0], [9.6, 6.4, 0]]) kit.within([x, 0, z], t, () => locker(kit, 0.9, 1.9, 0.4, '#8aa39b'));
  kit.within([16.8, 0, -6.7], 0, () => wheelchair(kit));
  // Signs under the ceiling
  for (const [x, z, i] of [[-6.8, -7.5, 1], [8.2, -7.5, 2], [-6.8, 7.5, 3], [8.2, 7.5, 4]]) for (const s of [-1, 1]) { kit.box('steel', 0.05, 0.36, 1.8, [x, 2.55, z], { tint: '#2f5a55', edge: 0.008 }); kit.put('sign', board(kit, i, 1.7, 0.27), [x + s * 0.03, 2.73, z], { uv: 'own', turn: s * PI / 2, tint: '#dff0e8' }); }
  // Doors torn off or leaning at the wall
  const leaf = (x, z, turn, lean) => kit.within([x, 0, z], turn, () => { kit.put('wood', new THREE.BoxGeometry(0.82, 2.05, 0.045), [0, 1.0, 0], { turn: [lean, 0, 0], tint: '#93a79c', uv: 'grain', hit: 'wood' }); });
  leaf(-16.1, -8.7, 0, -0.1); leaf(-10.2, 6.32, 0, -0.1); leaf(16.4, 6.32, 0, -0.1); void rnd;
}
// Blood, wet places and papers on the ground. All of it is only seen
function traces(kit, rnd) {
  const spot = (x, z, s, i, turn = rnd() * 6) => { const g = new THREE.PlaneGeometry(s, s).rotateX(-PI / 2), uv = g.attributes.uv; for (let q = 0; q < 4; q++) uv.setXY(q, (uv.getX(q) + i % 2) / 2, (uv.getY(q) + floor(i / 2)) / 2); kit.put('blood', g, [x, 0.005, z], { uv: 'own', turn }); };
  for (const [x, z, s, i] of [[-15.6, 1.9, 2.2, 0], [-14.2, -7.4, 1.8, 0], [3.4, -7.6, 2.4, 3], [6.1, -7.4, 2.4, 3], [12.2, -12.4, 2, 1], [-9.4, -12.8, 1.7, 0], [0.4, -15.4, 2.2, 3], [0.2, 4.9, 1.8, 1], [15, 15.4, 2.2, 3], [13.3, 13.4, 1.6, 0], [-15, 15.9, 2, 3], [19.9, 7.5, 2.2, 3], [-19.6, -7.4, 2.2, 3], [0.6, 14.4, 2, 1], [16.4, -1.9, 1.7, 0], [-3.7, 7.6, 1.9, 1]]) spot(x, z, s, i);
  const onWall = (x, y, z, s, i, turn) => { const g = new THREE.PlaneGeometry(s, s), uv = g.attributes.uv; for (let q = 0; q < 4; q++) uv.setXY(q, (uv.getX(q) + i % 2) / 2, (uv.getY(q) + floor(i / 2)) / 2); kit.put('blood', g, [x, y, z], { uv: 'own', turn }); }, near = T / 2 + 0.016;
  onWall(-12.8, 1.3, -9 + near, 1.5, 1, 0); onWall(7.3, 1.4, 6 + near, 1.6, 0, 0); onWall(-1.9, 1.2, -9 + near, 1.3, 2, 0); onWall(13.2, 1.3, -9 - near, 1.5, 0, PI); onWall(-X + near, 1.4, 4.9, 1.3, 1, PI / 2);
  for (const [x, z, w, d] of [[-19.4, 7.4, 3.4, 1.8], [12.2, -7.4, 3.8, 1.8]]) kit.put('wet', new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), [x, 0.004, z], { uv: 'own' });
  for (let i = 0; i < 110; i++) { const x = rnd.of(-X + 0.6, X - 0.6), z = rnd.of(-Z + 0.6, Z - 0.6); kit.put('paper', new THREE.PlaneGeometry(0.21, 0.297).rotateX(-PI / 2), [x, 0.008 + (i % 5) * 0.001, z], { uv: 'own', turn: rnd() * 6, tint: rnd.pick(['#c9c7b8', '#b8b5a2', '#d6d5cb']) }); }
}
// What the last people here left behind: barricades that did not hold, the dead, writing on the walls
function after(kit, rnd) {
  const near = T / 2 + 0.02, quarter = (g, i) => { const uv = g.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setXY(q, (uv.getX(q) + i % 2) / 2, (uv.getY(q) + floor(i / 2)) / 2); return g; };
  // Dirt on walls and floors. Only where a wall is whole
  const whole = (list, at, u) => list.filter(w => w[0] === at).every(w => w[3].every(h => abs((h.at ?? h) - u) > 2.1));
  for (const [z] of ACROSS) for (let x = -X + 1.6; x < X - 1.4; x += rnd.of(1.9, 4.2)) for (const side of [-1, 1]) if (rnd() < 0.62 && whole(ACROSS, z, x)) { const s = rnd.of(1.5, 2.7); kit.put('grime', quarter(new THREE.PlaneGeometry(s, min(s, 2.6)), floor(rnd() * 4)), [x, rnd.of(1.35, 1.7), z + side * near], { uv: 'own', turn: side < 0 ? PI : 0 }); }
  for (const [x, z0, z1] of ALONG) for (let z = z0 + 1.5; z < z1 - 1.3; z += rnd.of(2, 4)) for (const side of [-1, 1]) if (whole(ALONG.filter(w => w[1] === z0), x, z)) { const s = rnd.of(1.4, 2.5); kit.put('grime', quarter(new THREE.PlaneGeometry(s, s), floor(rnd() * 4)), [x + side * near, 1.5, z], { uv: 'own', turn: side * PI / 2 }); }
  for (let i = 0; i < 46; i++) { const s = rnd.of(1.6, 3.6); kit.put('grime', quarter(new THREE.PlaneGeometry(s, s).rotateX(-PI / 2), 2 + i % 2), [rnd.of(-X + 2, X - 2), 0.003, rnd.of(-Z + 2, Z - 2)], { uv: 'own', turn: rnd() * 6 }); }
  // Somebody was dragged along the corridors, and all over the wards
  const floorBlood = (x, z, s, i, turn) => kit.put('blood', quarter(new THREE.PlaneGeometry(s, s * (i === 3 ? 0.7 : 1)).rotateX(-PI / 2), i), [x, 0.006, z], { uv: 'own', turn });
  for (let x = -20; x < -9; x += 1.7) floorBlood(x, -7.3 + 0.18 * sin(x * 2), 2.3, 3, 0.06 * sin(x)); for (let x = 9.5; x < 18; x += 1.7) floorBlood(x, 7.6 + 0.15 * sin(x * 2), 2.3, 3, 0.05 * sin(x)); for (let z = -4; z < 0; z += 1.7) floorBlood(-4.1, z, 2.3, 3, PI / 2);
  for (const [x, z, s, i] of [[-15.9, -15.6, 2.1, 0], [15.9, -15.7, 2.1, 0], [-20.6, 0.2, 1.9, 0], [20.4, 3.3, 1.9, 1], [-12, -11.4, 1.8, 1], [9, -14, 2, 1], [18.2, -11, 1.8, 0], [4.9, 2.1, 2, 0], [-6, 0.8, 2.1, 1], [6.3, -1.4, 1.7, 0], [-13.8, 13.4, 2, 1], [-4.2, 12.4, 1.8, 0], [4, 13.2, 2.1, 1], [10.4, 10.8, 1.6, 0]]) floorBlood(x, z, s, i, rnd() * 6);
  const wallBlood = (x, y, z, s, i, turn) => kit.put('blood', quarter(new THREE.PlaneGeometry(s, s), i), [x, y, z], { uv: 'own', turn }), last = near + 0.004;
  for (const [x, y, z, s, i, turn] of [[-14.6, 1.2, -9 + last, 1.6, 2, 0], [-6.6, 1.35, -6 - last, 1.7, 1, PI], [11.8, 1.3, -6 - last, 1.5, 2, PI], [-1.9, 1.3, 6 + last, 1.5, 1, 0], [15, 1.2, 9 - last, 1.7, 0, PI], [-13, 1.2, 9 - last, 1.4, 2, PI], [8 - last, 1.3, 3.2, 1.6, 1, -PI / 2], [-8 + last, 1.25, -3, 1.5, 2, PI / 2], [-8 - last, 1.3, 3.8, 1.6, 0, -PI / 2], [6 + last, 1.2, -10.6, 1.5, 1, PI / 2]]) wallBlood(x, y, z, s, i, turn);
  // Written with fingers
  for (const [x, y, z, w, i, turn] of [[-6.9, 1.95, -9 + last, 2.6, 6, 0], [-X + last, 1.9, -4.2 + 1, 0, 7, PI / 2], [0, 2.0, 6 - last, 3, 8, PI], [13.6, 1.9, 6 + last, 2.6, 7, 0]]) if (w) kit.put('sign', board(kit, i, w, w * 0.19), [x, y, z], { uv: 'own', turn, tint: '#6a0a06' });
  // The way out, still lit, and it leads nowhere
  for (const [x, z, turn] of [[-X + 0.13, -7.5, PI / 2], [X - 0.13, -7.5, -PI / 2], [-X + 0.13, 7.5, PI / 2], [X - 0.13, 7.5, -PI / 2], [0, 9 - near, PI]]) kit.within([x, 0, z], turn, () => { const u = x ? 0.98 : 0; kit.box('exit', 0.52, 0.2, 0.05, [u, 2.76, 0.03], { edge: 0.008 }); kit.put('sign', board(kit, 5, 0.9, 0.14), [u, 2.86, 0.06], { uv: 'own' }); });
  // Bags with the dead, wrapped and forgotten
  const bag = (x, z, turn, tint = '#2b3431') => kit.within([x, 0, z], turn, () => {
    const g = new THREE.PlaneGeometry(0.8, 2.04, 22, 44).rotateX(-PI / 2), p = g.attributes.position;
    // A head, a chest and feet under it, folds across and a flat hem around
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 0.36, v = p.getZ(i) / 0.96, side = max(0, 1 - u * u), end = max(0, 1 - v ** 6), high = 0.17 + 0.05 * Math.exp(-(((v + 0.76) / 0.13) ** 2)) + 0.07 * Math.exp(-(((v + 0.28) / 0.3) ** 2)) + 0.05 * Math.exp(-(((v - 0.82) / 0.1) ** 2)); p.setY(i, 0.012 + high * side ** 0.55 * end ** 0.5 + 0.011 * side * (sin(v * 31 + u * 4 + x) + sin(v * 17 - u * 7 + z))); }
    g.computeVertexNormals(); kit.put('leather', g, [0, 0, 0], { tint, hit: 'cloth' });
    const zip = Array.from({ length: 15 }, (_, i) => { const v = -0.9 + i * 0.125; return [0.05 * sin(v * 3), 0.03 + (0.17 + 0.05 * Math.exp(-(((v + 0.76) / 0.13) ** 2)) + 0.07 * Math.exp(-(((v + 0.28) / 0.3) ** 2)) + 0.05 * Math.exp(-(((v - 0.82) / 0.1) ** 2))) * max(0, 1 - v ** 6) ** 0.5, v * 0.96]; });
    kit.put('steel', pipe(zip, 0.007, 5), [0, 0, 0], { tint: '#b9a24a' });
  });
  for (const [x, z, t] of [[10.4, 14.4, 0.1], [11.2, 14.2, -0.06], [16.2, 14.6, 1.4], [9.2, 12.2, 0.3], [3.3, 16, 1.5], [4.2, 14.4, 1.2], [18.6, 8.5, PI / 2], [20.4, 8.45, PI / 2 + 0.06], [-18.4, 6.45, PI / 2]]) bag(x, z, t);
  // Beds thrown on their side as a barricade: two in the hall before the desk, one in the foyer
  const thrown = (x, z, turn) => kit.within([x, 0, z], turn, () => {
    const o = { tint: FRAME, hit: 'metal' }; for (const y of [0.08, 0.92]) kit.box('steel', 2, 0.05, 0.06, [0, y, 0], o); for (const u of [-1, 1]) tube(kit, [[u, 0.02, -0.4], [u, 0.02, 0.45], [u, 0.98, 0.45], [u, 0.98, -0.4]], 0.02, FRAME); for (const u of [-0.6, 0, 0.6]) kit.box('steel', 0.03, 0.84, 0.03, [u, 0.08, 0], { tint: '#8b9390' });
    kit.put('cloth', new THREE.BoxGeometry(1.85, 0.8, 0.13), [0.05, 0.48, -0.16], { turn: [-0.1, 0, 0], tint: '#a3a28f', hit: 'cloth' }); stands(kit, 2.06, 0.98, 0.5, [0, 0, 0], 'cloth');
  });
  thrown(-4.9, 1.5, PI / 2 + 0.14); thrown(4.9, 0.2, PI / 2 - 0.1); thrown(-0.4, 10.6, 0.12);
  // Radiators under the windows, one lies on the floor
  const radiator = (x, z, turn) => kit.within([x, 0, z], turn, () => { for (let i = 0; i < 11; i++) kit.box('steel', 0.055, 0.56, 0.09, [-0.4 + i * 0.08, 0.14, 0], { tint: '#b3b8ac', edge: 0.015, hit: 'metal' }); });
  for (const x of WINDOWS.north) if (abs(abs(x) - 16) > 0.1) radiator(x, -Z + T / 2 + 0.07, 0); for (const z of [-3.4, 3.4]) radiator(-X + T / 2 + 0.07, z, PI / 2); radiator(X - T / 2 - 0.07, -3.4, -PI / 2);
  // Clocks that stopped at the same time
  for (const [x, z, turn] of [[2.3, -6 + near, 0], [-10.9, -9 + near, 0], [-10.2, 6 + near, 0]]) kit.within([x, 0, z], turn, () => { kit.put('white2', new THREE.CylinderGeometry(0.17, 0.17, 0.04, 28).rotateX(PI / 2), [0, 2.35, 0.01], { tint: '#d8d6c8' }); for (const [l, a] of [[0.09, 1.1], [0.14, -2.2]]) kit.put('dark', new THREE.BoxGeometry(0.014, l, 0.006), [sin(a) * l / 2, 2.35 + cos(a) * l / 2, 0.036], { turn: [0, 0, -a] }); });
  // An air duct that came down at one end
  kit.within([9.4, 0, -7.5], 0, () => { kit.put('steel', new THREE.BoxGeometry(3.2, 0.34, 0.42), [0, 2.66, 0.85], { turn: [0, 0, -0.16], tint: '#a7afab', hit: 'metal' }); kit.box('dark', 0.02, 0.28, 0.36, [1.6, 2.26, 0.85], { edge: 0 }); });
}
function board(kit, i, w, h) { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let k = 0; k < 4; k++) uv.setY(k, 1 - (i + 1 - uv.getY(k)) / WORDS.length); return g; }

// ---- Surfaces ----
function createMaterials() {
  const cloud = rough('ward-cloud', 3, 3, 5), grit = rough('ward-grit', 64, 64, 2), lump = rough('ward-lump', 8, 8, 4), run = rough('ward-run', 26, 3, 3), fine = tiled('ward-fine', 256), wide = rough('ward-wide', 2, 2, 5);
  const make = o => makeSurface({ size: 512, vertexColors: true, ...o });
  const grid = (n, low, high, seam, shine, gap = 0.03, check = 0) => (p, x, y) => {
    const i = floor(x * n), j = floor(y * n), u = x * n - i, v = y * n - j, joint = 1 - soft(gap * 0.4, gap, min(u, 1 - u, v, 1 - v)), id = ((i * 31 + j * 17 + i * j * 7) % 13) / 13, dirt = soft(0.42, 0.75, wide(x, y) * 0.6 + lump(x, y) * 0.4), crack = soft(0.008, 0, abs(lump(y, x) - 0.5)) * (id > 0.72 ? 1 : 0), dark = check && (i + j) % 2 ? check : 1;
    p.color = blend(blend(blend(low, high, id * 0.5 + cloud(x, y) * 0.5).map(c => c * dark), seam, max(joint * 0.8, crack * 0.7)), [0.2, 0.17, 0.12], dirt * 0.36 + joint * dirt * 0.4); p.height = -joint * 0.0014 - crack * 0.0006; p.rough = clamp(shine + dirt * 0.45 + joint * 0.3 + grit(x, y) * 0.08);
  };
  const tiles = make({ metres: 1.2, size: 1024, paint: grid(8, [0.78, 0.8, 0.78], [0.95, 0.96, 0.94], [0.4, 0.41, 0.38], 0.16) });
  const check = make({ metres: 2.4, size: 1024, sharp: 16, paint: grid(6, [0.52, 0.55, 0.51], [0.63, 0.65, 0.6], [0.2, 0.2, 0.18], 0.2, 0.02, 0.5) });
  const white = make({ metres: 1.6, size: 1024, sharp: 16, paint: grid(8, [0.62, 0.65, 0.62], [0.76, 0.78, 0.75], [0.3, 0.31, 0.28], 0.18) });
  const lino = make({ metres: 3, size: 1024, sharp: 16, paint(p, x, y) { const f = fine(x, y), g = grit(x, y), dirt = soft(0.42, 0.72, wide(x, y) * 0.65 + lump(x, y) * 0.35), seam = 1 - soft(0.001, 0.003, min(x % 0.5, 0.5 - x % 0.5)); p.color = blend(blend([0.66, 0.66, 0.64], [0.8, 0.8, 0.78], f * 0.6 + g * 0.4), [0.24, 0.21, 0.16], dirt * 0.4 + seam * 0.6); p.height = g * 0.0002 - seam * 0.0006; p.rough = 0.26 + dirt * 0.45 + g * 0.08; } });
  // Paint that comes off the wall, water ran down it
  const plaster = make({ metres: 4.7, size: 1024, close: 0.5, paint(p, x, y) { const g = grit(x, y), off = soft(0.66, 0.675, lump(x, y) * 0.5 + wide(y, x) * 0.42 + g * 0.08), wet = soft(0.5, 0.78, run(x, y)); p.color = blend(blend([0.86, 0.87, 0.82], [0.97, 0.97, 0.93], cloud(x, y)), [0.83, 0.81, 0.74], off).map(v => v * (1 - wet * 0.18) * (0.96 + g * 0.06)); p.height = -off * 0.0014 + g * 0.0004 * (1 + off * 2); p.rough = 0.72 + off * 0.2; } });
  const panels = make({ metres: 1.2, paint(p, x, y) { const u = x * 2 % 1, v = y * 2 % 1, bar = 1 - soft(0.02, 0.028, min(u, 1 - u, v, 1 - v)), hole = soft(0.7, 0.8, grit(x, y)), wet = soft(0.55, 0.75, wide(x, y)); p.color = blend(blend([0.6, 0.6, 0.55], [0.36, 0.29, 0.18], wet * 0.45), [0.42, 0.43, 0.41], bar).map(c => c * (1 - hole * 0.25 * (1 - bar))); p.height = bar * 0.004 - hole * 0.001; p.rough = 0.9 - bar * 0.4; } });
  const steel = make({ metres: 1.4, close: 0.4, paint(p, x, y) { const g = grit(x, y), r = soft(0.66, 0.84, lump(x, y) * 0.6 + run(x, y) * 0.3 + g * 0.1); p.color = blend([0.94, 0.94, 0.94].map(v => v * (0.88 + 0.12 * cloud(x, y))), [0.46, 0.29, 0.18], r * 0.7); p.height = g * 0.0003 - r * 0.0005; p.rough = 0.34 + r * 0.45 + g * 0.1; } });
  const cloth = make({ metres: 0.4, size: 256, side: THREE.DoubleSide, paint(p, x, y) { const w = (abs(sin(x * 60 * PI)) + abs(sin(y * 60 * PI))) / 2; p.color = [1, 1, 1].map(v => v * (0.78 + 0.16 * w) * (0.85 + 0.15 * cloud(x, y))); p.height = w * 0.0003; p.rough = 0.92; } });
  const plain = o => new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), shine = (...c) => new THREE.MeshBasicMaterial({ color: new THREE.Color(...c) }), flat = o => plain({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...o });
  // Four pictures: a pool, splashes, a hand that slid down, a trace of something dragged
  const blood = canvasTexture(1024, 1024, (g, n) => {
    const rnd = dice(66), h = n / 2, drop = (x, y, r) => { g.beginPath(); for (let i = 0; i <= 14; i++) { const a = i / 14 * 2 * PI, q = r * rnd.of(0.82, 1.15); g.lineTo(x + cos(a) * q, y + sin(a) * q); } g.fill(); };
    const inside = (i, j, fn) => { g.save(); g.beginPath(); g.rect(i * h + 2, j * h + 2, h - 4, h - 4); g.clip(); g.translate(i * h + h / 2, j * h + h / 2); fn(); g.restore(); };
    g.fillStyle = 'rgba(58,5,4,0.94)';
    inside(0, 1, () => { for (let i = 0; i < 26; i++) { const a = rnd() * 6.3, d = rnd() * h * 0.2; drop(cos(a) * d, sin(a) * d, rnd.of(30, 62)); } for (let i = 0; i < 40; i++) { const a = rnd() * 6.3, d = rnd.of(0.24, 0.44) * h; drop(cos(a) * d, sin(a) * d, rnd.of(2, 9)); } });
    inside(1, 1, () => { for (let i = 0; i < 170; i++) { const a = rnd.of(-0.8, 0.8) + (rnd() < 0.3 ? 2 : 0), d = rnd() ** 0.7 * h * 0.46; drop(cos(a) * d - 60, sin(a) * d, rnd.of(2, 16) * (1.2 - d / h)); } drop(-60, 0, 42); });
    inside(0, 0, () => { drop(0, -90, 34); for (let i = 0; i < 5; i++) { const x = -44 + i * 22; g.lineWidth = 15; g.lineCap = 'round'; g.strokeStyle = g.fillStyle; g.beginPath(); g.moveTo(x, -120 - (i === 0 ? -30 : 20)); g.lineTo(x * 0.7, -80); g.stroke(); const l = rnd.of(120, 260), s = g.createLinearGradient(0, -80, 0, l - 60); s.addColorStop(0, 'rgba(58,5,4,0.85)'); s.addColorStop(1, 'rgba(58,5,4,0)'); g.fillStyle = s; g.fillRect(x - 7, -80, 13, l); g.fillStyle = 'rgba(58,5,4,0.94)'; } });
    inside(1, 0, () => { for (let i = 0; i < 90; i++) { const y = rnd.of(-54, 54), x = rnd.of(-h / 2, h * 0.1); g.globalAlpha = rnd.of(0.25, 0.8); g.fillRect(x, y + 9 * sin(x * 0.02), rnd.of(80, 260), rnd.of(2, 9)); } g.globalAlpha = 1; });
  });
  // Damp and soot, four pieces, so that no two walls are alike
  const grime = canvasTexture(1024, 1024, (g, n) => {
    const rnd = dice(301), h = n / 2;
    for (let q = 0; q < 4; q++) {
      const cx = (q % 2 + 0.5) * h, cy = (floor(q / 2) + 0.5) * h;
      for (let i = 0; i < 70; i++) { const a = rnd() * 6.3, d = rnd() ** 0.7 * h * 0.27, r = rnd.of(24, 92), x = cx + cos(a) * d, y = cy + sin(a) * d * 0.8, s = g.createRadialGradient(x, y, 0, x, y, min(r, h * 0.48 - d)); s.addColorStop(0, `rgba(${q % 2 ? '22,26,18' : '38,27,14'},0.16)`); s.addColorStop(1, 'rgba(20,18,12,0)'); g.fillStyle = s; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
      if (q < 2) for (let i = 0; i < 16; i++) { const x = cx + rnd.of(-0.26, 0.26) * h, y = cy + rnd.of(-0.1, 0.1) * h, l = rnd.of(0.12, 0.34) * h, s = g.createLinearGradient(0, y, 0, y + l); s.addColorStop(0, 'rgba(30,22,12,0.3)'); s.addColorStop(1, 'rgba(30,22,12,0)'); g.fillStyle = s; g.fillRect(x, y, rnd.of(3, 12), l); }
    }
  });
  const night = canvasTexture(64, 128, (g, w, h) => { const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#16233c'); s.addColorStop(1, '#31486a'); g.fillStyle = s; g.fillRect(0, 0, w, h); });
  const screen = canvasTexture(256, 192, (g, w, h) => { g.fillStyle = '#04120e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#4dffb0'; g.lineWidth = 3; g.beginPath(); for (let x = 0; x < w; x += 2) { const k = x % 86, y = k > 36 && k < 50 ? -46 * sin((k - 36) / 14 * 2 * PI) : 0; g.lineTo(x, h * 0.45 + y); } g.stroke(); g.fillStyle = '#4dffb0'; g.font = '700 30px monospace'; g.fillText('NO SIGNAL', 20, h - 18); });
  const m = {
    tiles, check, white, lino, plaster, panels, steel, cloth, lawn: spotted(photo('grass', { tone: [0.1, 0.11, 0.08], close: 0.3 }), { spots: 0.3 }), bark: photo('bark', { metres: 1.1, vertexColors: true, tone: [0.3, 0.25, 0.21] }), wood: photo('planks', { vertexColors: true, tone: [0.8, 0.76, 0.7], close: 0.4, along: [0.12, 1] }), leather: photo('leather', { metres: 0.5, vertexColors: true, roughness: 0.95 }),
    card: photo('plaster', { vertexColors: true, tone: [0.95, 0.95, 0.95], close: 0.3 }), trim: plain({ roughness: 0.6 }), white2: plain({ roughness: 0.25 }), plastic: plain({ roughness: 0.5 }), rubber: plain({ roughness: 0.85 }), dark: plain({ color: '#0b0d0d', roughness: 0.6 }), paper: plain({ roughness: 0.9 }), glass: plain({ roughness: 0.08, metalness: 0.1 }), mirror: plain({ color: '#cfd8d4', roughness: 0.06, metalness: 1 }), stripes: plain({ color: '#b08a1c', roughness: 0.6 }),
    tube: shine(9, 11, 10), tube1: shine(9, 11, 10), tube2: shine(11, 9, 6), off: plain({ color: '#7d8682', roughness: 0.3 }), exit: shine(0.05, 0.75, 0.32), screen: new THREE.MeshBasicMaterial({ map: screen, color: new THREE.Color(1.6, 1.6, 1.6) }), night: new THREE.MeshBasicMaterial({ map: night }),
    blood: flat({ map: blood, roughness: 0.22 }), grime: flat({ map: grime, roughness: 0.95 }), wet: new THREE.MeshStandardMaterial({ color: '#2a332f', transparent: true, depthWrite: false, roughness: 0.03, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, alphaMap: canvasTexture(256, 128, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.filter = 'blur(5px)'; const rnd = dice(9); g.fillStyle = '#999'; for (let i = 0; i < 16; i++) { g.beginPath(); g.ellipse(w / 2 + rnd.of(-60, 60), h / 2 + rnd.of(-26, 26), rnd.of(18, 44), rnd.of(12, 26), 0, 0, 7); g.fill(); } }, { srgb: false }) }),
    sign: plain({ transparent: true, depthWrite: false, roughness: 0.6, map: canvasTexture(1024, 128 * WORDS.length, (g, w, h) => { const row = h / WORDS.length; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${row * 0.72}px "Barlow Condensed", "Arial Narrow", sans-serif`; WORDS.forEach((t, i) => {
        if (i < 6) { g.fillText(t, w / 2, row * (i + 0.54), w * 0.94); return; }
        const rnd = dice(70 + i), step = w * 0.9 / t.length;
        g.save(); g.beginPath(); g.rect(0, row * i, w, row); g.clip(); g.font = `900 ${row * 0.74}px "Barlow Condensed", "Arial Narrow", sans-serif`;
        [...t].forEach((c, k) => { const x = w * 0.05 + (k + 0.5) * step, y = row * (i + 0.44) + rnd.of(-8, 8); g.save(); g.translate(x, y); g.rotate(rnd.of(-0.13, 0.13)); g.globalAlpha = rnd.of(0.75, 1); g.fillText(c, 0, 0); g.restore(); if (c !== ' ' && rnd() < 0.7) { g.globalAlpha = 0.7; g.fillRect(x + rnd.of(-14, 14), y + 20, rnd.of(3, 6), rnd.of(20, 58)); g.globalAlpha = 1; } });
        g.restore();
      }); }) })
  };
  return sheltered(m, DOORS.map(roomOf), 0.85);
}
