// Map of the duel: a container port at night in the rain, 64 x 40 m. Long lanes between containers, some of them open to walk through, under a portal crane.
// The rain and everything wet is in port/rain.js, logos of the companies, posters and labels are one picture made by tools/port-signs.mjs
// Everything has its twin turned half around the middle. Steps on steel plates and in puddles are heard far, on wet asphalt hardly
import * as THREE from 'three';
import { makeSurface, outlineForm, pace, rough } from 'engine';
import { photo } from './surfaces/photo.js';
import { blend, canvasTexture, createKit, dice, lamp, layer, sheltered, sky, soft, spotted, sunlight, upright } from './large/kit.js';
import { createRain, soaked } from './port/rain.js';
import { SIGNS, SIZE } from './port/signs.js';

const X = 32, Z = 20, { PI, sin, cos, abs, min, max, hypot, floor } = Math;
const MAST = [0.42, 0.78, -0.36];   // the floodlight of the crane, the only one with a shadow
const TALL = 2.59, WIDE = 2.44, SHORT = 6.06, LONG = 12.19;
const HUES = { red: '#a1392b', blue: '#2b5f8a', green: '#3b7257', orange: '#c56a26', grey: '#8b9296', white: '#c8cac4', teal: '#2d7f85', wine: '#6c2a35' };
// Whose a container is: its paint, its logo and its number in signs.webp. Anything else is a colour and belongs to nobody
const OWNERS = { mrkvicka: ['#b9551a', 'noMRK'], ratos: ['#c3cbd0', 'noRAT'], lexiik: ['#1f737b', 'noLEX'], honzig: ['#9c2f26', 'noHON'], stunt: ['#3b424b', 'noDED'], gouda: ['#235583', 'noGOU'] };
// Containers of the north half: x, z, turn (0 = along x), length, owners from the ground up here and on the other half, open = one can walk through the lowest
const BOXES = [
  { at: [-13.4, -4.6], turn: 0, long: LONG, load: [['ratos', 'mrkvicka'], ['lexiik', 'honzig']] },
  { at: [-4.2, -9.4], turn: 0, long: SHORT, load: [['mrkvicka'], ['gouda']], open: true },
  { at: [-22.6, -11.4], turn: PI / 2, long: SHORT, load: [['lexiik'], ['honzig']], open: true },
  { at: [-15.2, -14.8], turn: 0, long: SHORT, load: [['stunt', 'lexiik'], ['ratos', 'gouda']] },
  { at: [6.6, -7.2], turn: PI / 2, long: SHORT, load: [['gouda', 'wine'], ['mrkvicka', 'stunt']] },
  { at: [9.4, -15.4], turn: 0, long: LONG, load: [['lexiik', 'gouda', 'ratos'], ['stunt', 'mrkvicka', 'green']] },
  { at: [16.2, -8.2], turn: PI / 2, long: SHORT, load: [['honzig'], ['stunt']], open: true },
  { at: [25.4, -12.4], turn: PI / 2, long: LONG, load: [['mrkvicka', 'stunt'], ['gouda', 'ratos']] },
  { at: [-28.2, -4.4], turn: PI / 2, long: SHORT, load: [['honzig', 'grey'], ['ratos', 'wine']] }
];
// Lamps of the north half over the lanes and what they hang on: an arm from a container or two cables, [x, y, z]
const LAMPS = [
  { at: [-18.6, 3.6, -1.9], arm: [-18.6, 4.5, -3.38] }, { at: [-8.4, 3.6, -12.6], cables: [[-12.3, 5.1, -13.7], [-6, 6.4, -19.9]] }, { at: [12.6, 3.6, -13], arm: [12.6, 4.5, -14.18] },
  { at: [1.4, 3.6, -6.4], arm: [1.05, 4.5, -6.1] }, { at: [21, 3.6, -9.6], cables: [[24.18, 5.1, -9.2], [16.2, 3.0, -11.2]] }, { at: [22.4, 3, -3.2], cables: [[24.2, 5.1, -6.4], [19.5, 5.1, 3.4]], cold: true }
];
const PLATES = [[-9, -12, 3, 2], [1.2, -14, 2.4, 3], [21, -3.4, 4, 2], [-20.4, -5.4, 2, 3], [11.6, -10.6, 3, 1.5]];   // steel on the ground: x, z, size
const POOLS = [[-7.6, -6.4, 2.2, 1.3], [12.2, -5, 1.9, 2.4], [-19, -9.4, 1.6, 2.6], [3, -11.2, 1.8, 1.4], [20.6, -14.6, 1.7, 2.6], [-26.2, -14.6, 2.6, 1.7], [-1.6, -17.2, 2.6, 1.1], [24.8, -3.2, 2, 1.2]];
const both = list => list.flatMap(({ at, r, min: a, max: b, ...o }) => at ? [{ ...o, at, r }, { ...o, at: at.map(v => -v), r }] : [{ ...o, min: a, max: b }, { ...o, min: b.map(v => -v), max: a.map(v => -v) }]);
const spread = ([x, z], w, d) => ({ min: [x - w / 2, z - d / 2], max: [x + w / 2, z + d / 2] });
const inside = ({ at, turn, long }) => spread(at, turn ? WIDE : long, turn ? long : WIDE);

export default {
  area: { min: [0.5 - X, 0.5 - Z], max: [X - 0.5, Z - 0.5] }, start: [-20, 0], air: 5, apart: 22,
  light: [-21, 2.4, 0.4],
  show: { at: [-21.1, 1.65], yaw: -0.38, eye: [-24, 1.35, 3], look: [-21.7, 1.05, 0.77], fov: 38 },
  room: 'yard', ground: 'asphalt',
  floors: both([
    ...POOLS.map(([x, z, a, b]) => ({ ground: 'puddle', at: [x, z], r: [a * 0.85, b * 0.85] })),
    ...PLATES.map(([x, z, w, d]) => ({ ground: 'metal', ...spread([x, z], w, d) })),
    ...BOXES.filter(b => b.open).map(b => ({ ground: 'wood', ...inside(b) }))
  ]),
  look: { exposure: 1.2, bloom: 0.17, aoReach: [0.55, 0.02], air: { beams: 0.05, lamps: 0.6, thick: 0.006, low: 0.08, reach: 40 } },
  surfaces: createMaterials, build
};

async function build(stage, base, m) {
  const rest = pace(), { scene } = stage, { time } = m, kit = createKit(stage, m, base);
  await m.painted;

  // ---- Ground
  kit.ground(2 * X + 4, 2 * Z + 4, 'concrete');
  const pools = POOLS.flatMap(([x, z, a, b]) => [[x, z, a, b], [-x, -z, a, b]]);
  scene.add(
    layer(m.asphalt, [-44, -34, 44, 34], () => 1, 0, 4),
    layer(m.pool, [-X, -Z, X, Z], (x, z) => max(0, ...pools.map(([u, v, a, b]) => 1.15 - 0.72 * hypot((x - u) / a, (z - v) / b))), 0.004)
  );
  // Painted lanes and the numbers of places
  const line = (w, d, x, z, tint = '#c9c7bb') => kit.box('paint', w, 0.004, d, [x, 0, z], { edge: 0, tint });
  for (const z of [-1.9, 1.9]) line(2 * X - 2, 0.14, 0, z, '#c79a2a');

  await rest();
  // The stack in the middle that nobody sees over
  kit.within([0, 0, 0], PI / 2, () => { container(kit, LONG, 'honzig', 0); container(kit, LONG, 'ratos', TALL); });
  // The same on both halves, with a rest between the containers: all of them at once is a quarter of a second
  for (const side of [0, 1]) {
    const half = fn => kit.within([0, 0, 0], side * PI, fn);
    for (const { at: [x, z], turn, long, load, open } of BOXES) {
      half(() => kit.within([x, 0, z], turn, () => load[side].forEach((owner, j) => container(kit, long, owner, j * TALL, { open: open && !j }))));
      await rest();
    }
    half(() => {
      for (const [x, z, w, d] of PLATES) plate(kit, w, d, x, z);
      for (const [x, z, turn] of [[-7.3, -2.9, 0], [3.6, -4.2, PI / 2], [18.9, -1.9, PI / 2], [-24.6, -1.6, 0], [28.2, -4.8, 0]]) kit.within([x, 0, z], turn, () => barrier(kit));
      for (const [x, z, n, turn] of [[-17.6, -8.6, 2, 0.04], [0.8, -17.2, 2, -0.05], [11.4, -2.9, 1, 0.06], [20.4, -16.6, 2, 0], [-9.8, -17.4, 2, 0.03], [-28.6, -10.8, 1, -0.03]]) kit.within([x, 0, z], turn, () => crates(kit, n, side, 7 * x + z));
      for (const [x, z] of [[-9.9, -7.0], [14.2, -12.2], [-19.4, -17.6]]) kit.within([x, 0, z], x, () => spool(kit));
      for (const [x, z] of [[-6.4, -14.6], [-5.75, -14.9], [-6.2, -15.3], [21.7, -7.6], [22.3, -7.9], [-25.6, -7.4]]) kit.within([x, 0, z], z, () => drum(kit));
      kit.within([-24.8, 0, -17.2], 0.2, () => coils(kit)); kit.within([2.6, 0, -2.3], 0, () => coils(kit));
      kit.within([-12.2, 0, -10.6], 0.35, () => forklift(kit));
      for (const [x, z] of [[-26, -17.9], [-1.2, -18.6]]) kit.within([x, 0, z], 0, () => bollard(kit));
      crane(kit);
      for (const o of LAMPS) hanging(kit, o);
      ground(kit, side);
      edge(kit, side);
      posters(kit, side);
    });
    await rest();
  }
  await kit.finish();
  const afar = createKit(stage, m, null, { cell: 400 });
  harbour(afar); await afar.finish();

  // ---- Light: cold floodlights from the crane, warm lamps between the containers, signs over the gates
  sunlight(scene, '#b9d2ff', 2.2, MAST, [X + 1, Z + 1], { high: 8 });
  scene.add(new THREE.HemisphereLight('#6382ae', '#50525e', 0.8));
  const lamps = [], shine = (at, ...how) => { for (const s of [-1, 1]) lamps.push(lamp(scene, new THREE.Vector3(-s * at[0], at[1], -s * at[2]), ...how)); };
  for (const { at, cold } of LAMPS) shine(at, ...cold ? ['#cfe0ff', 18, 8] : ['#ff9a3c', 36, 11]);
  for (const { at: [x, z], open } of BOXES) if (open) shine([x, 2.2, z], '#bfe0ff', 5, 5);
  lamps.push(lamp(scene, new THREE.Vector3(BAR[0], BAR[1], 1 - Z), '#ff5a2a', 22, 9), lamp(scene, new THREE.Vector3(-CARGO[0], CARGO[1], Z - 1), '#8fc4ff', 22, 9));
  for (const l of lamps.slice(-2)) l.userData.air = 0.25;
  scene.fog = new THREE.FogExp2('#172231', 0.0145);
  scene.environmentIntensity = 1;
  scene.add(sky({ low: [0.06, 0.077, 0.115], high: [0.009, 0.015, 0.034], sun: [0.08, 0.1, 0.14], way: [-0.5, 0.35, 0.6], disc: 2, clouds: 0.95, cloud: [0.043, 0.05, 0.068] }));

  // ---- Rain: none in containers, and it drips from their long edges
  const stood = [...BOXES.flatMap(b => { const { min: a, max: c } = inside(b), h = b.load[0].length * TALL; return [[...a, ...c, h], [-c[0], -c[1], -a[0], -a[1], h]]; }), [-WIDE / 2, -LONG / 2, WIDE / 2, LONG / 2, 2 * TALL]];
  createRain(scene, { time, lamps, covers: stood, edges: stood.flatMap(([a, b, c, d, h]) => [[a, b - 0.02, c, b - 0.02, h], [a, d + 0.02, c, d + 0.02, h], [a - 0.02, b, a - 0.02, d, h], [c + 0.02, b, c + 0.02, d, h]]) });
  // In a container it drums on the roof, at its door one hears a little of both
  const roofs = BOXES.filter(b => b.open).flatMap(b => { const { min: [a, c], max: [d, e] } = inside(b); return [[a, c, d, e], [-d, -e, -a, -c]]; });
  const covered = ({ x, y, z }) => y > TALL ? 0 : max(0, ...roofs.map(([a, b, c, d]) => min(1, max(0, 0.4 + min(x - a, c - x, z - b, d - z) / 0.9))));
  return { surround: kit.surround, air: { id: 'rain', at: eyes => ({ roof: covered(eyes) }) }, update(dt) { time.value = (time.value + dt) % 3600; } };
}

// ---- Things ----
// A container along x. y = where it stands, open = without its doors and with a floor to walk on
function container(kit, long, owner, y = 0, { open = false } = {}) {
  const [tint, number = 'noRAT'] = OWNERS[owner] ?? [HUES[owner]], logo = OWNERS[owner] && owner, ink = owner === 'ratos' || owner === 'white' || owner === 'grey' ? '#27374a' : '#e8e6dc', L = long / 2, W = WIDE / 2, H = TALL, put = (w, h, d, x, v, z, o = {}) => kit.box('steel', w, h, d, [x, y + v, z], { tint, edge: 0.012, ...o });
  // Frame
  for (const x of [-1, 1]) for (const z of [-1, 1]) put(0.16, H, 0.16, x * (L - 0.08), 0, z * (W - 0.08));
  for (const z of [-1, 1]) { put(long - 0.3, 0.16, 0.1, 0, 0, z * (W - 0.06)); put(long - 0.3, 0.1, 0.08, 0, H - 0.1, z * (W - 0.05)); }
  for (const x of [-1, 1]) { put(0.12, 0.16, WIDE - 0.3, x * (L - 0.07), open ? -0.12 : 0, 0); put(0.12, 0.12, WIDE - 0.3, x * (L - 0.07), H - 0.12, 0); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) for (const v of [0, H - 0.118]) kit.box('steel', 0.18, 0.118, 0.165, [x * (L - 0.088), y + v, z * (W - 0.08)], { tint: '#6d7072', edge: 0.008 });
  // Walls with ribs, drawn from both sides
  for (const z of [-1, 1]) kit.put('steel', ribs(long - 0.3, H - 0.24), [0, y + 0.15, z * (W - 0.06)], { tint, turn: z > 0 ? 0 : PI });
  kit.put('steel', ribs(WIDE - 0.28, long - 0.24, 0.02).rotateX(-PI / 2).rotateY(PI / 2), [L - 0.12, y + H - 0.045, 0], { tint });
  // The logo and the number, painted over the ribs
  for (const z of [-1, 1]) kit.within([0, y + 0.15, z * (W - 0.06)], z > 0 ? 0 : PI, () => {
    if (logo) painted(kit, long - 0.3, logo, long > 7 ? 5.7 : open ? 3.3 : 4.9, long > 7 ? -1.6 * z : 0, open ? 0.62 : 0.3);
    painted(kit, long - 0.3, number, 1.5, open ? 0 : long / 2 - 1.15, 2.02, ink);
  });
  if (open) {
    kit.box('plywood', long - 0.1, 0.035, WIDE - 0.14, [0, y, 0], { edge: 0, uv: 'grain' });
    for (const z of [-1, 1]) kit.solid(long, H - 0.02, 0.12, [0, y, z * (W - 0.06)], 'metal', { hollow: 0.001 });   // a thin sheet: pistols are stopped by its second side, rifles go through
    kit.solid(long, 0.1, WIDE, [0, y + H - 0.1, 0], 'metal');
    // Doors turned to the sides
    for (const x of [-1, 1]) for (const z of [-1, 1]) { kit.box('steel', 1.14, H - 0.24, 0.05, [x * (L - 0.6), y + 0.12, z * (W + 0.05)], { tint }); for (const u of [-0.25, 0.25]) kit.put('steel', new THREE.CylinderGeometry(0.017, 0.017, H - 0.3, 8), [x * (L - 0.6) + u, y + H / 2, z * (W + 0.1)], { tint: '#9a9da0' }); }
    kit.box('glow', 1.1, 0.03, 0.06, [0, y + H - 0.13, 0], { edge: 0, uv: 'own' });
    return;
  }
  // Doors on one end, a plain wall on the other
  kit.put('steel', ribs(WIDE - 0.3, H - 0.26), [-L + 0.05, y + 0.14, 0], { tint, turn: -PI / 2 });
  for (const z of [-1, 1]) {
    kit.box('steel', 0.05, H - 0.28, WIDE / 2 - 0.18, [L - 0.05, y + 0.15, z * (WIDE / 4 - 0.08)], { tint });
    for (const u of [0.24, 0.78]) { kit.put('steel', new THREE.CylinderGeometry(0.018, 0.018, H - 0.2, 8), [L + 0.0, y + H / 2, z * u], { tint: '#a9acae' }); kit.box('steel', 0.03, 0.03, 0.3, [L + 0.02, y + 1.05, z * u - 0.1], { edge: 0, tint: '#a9acae' }); for (const v of [0.35, H - 0.45]) kit.box('steel', 0.03, 0.05, 0.1, [L + 0.0, y + v, z * u], { edge: 0, tint: '#777' }); }
  }
  sign(kit, 'weights', 0.78, [L - 0.022, y + 1.42, -0.5], PI / 2, ink); sign(kit, number, 0.86, [L - 0.022, y + 2.12, 0.51], PI / 2, ink);
  if (owner === 'mrkvicka') sign(kit, 'danger', 0.4, [L - 0.021, y + 1.55, 0.51], PI / 2);
  kit.solid(long, H, WIDE, [0, y, 0], 'metal');
}
// ---- Signs: a part of signs.webp, `at` = its middle, wide = m
function cut(geo, name) {
  const [x, y, w, h] = SIGNS[name], uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + uv.getX(i) * w) / SIZE[0], 1 - (y + (1 - uv.getY(i)) * h) / SIZE[1]);
  return geo;
}
const highOf = (name, wide) => wide * SIGNS[name][3] / SIGNS[name][2];
function sign(kit, name, wide, at, turn, tint, material = 'signs') { kit.put(material, cut(new THREE.PlaneGeometry(wide, highOf(name, wide)), name), at, { uv: 'own', turn, tint }); }
// The same on a wall of ribs(w, ...): it goes up and down with the sheet. x = its middle, y = its lower edge
function painted(kit, w, name, wide, x, y, tint, deep = 0.034) {
  const n = Math.round(w / 0.28), step = w / n, from = x - wide / 2, to = x + wide / 2, high = highOf(name, wide), bends = [];
  for (let i = 0; i <= n; i++) for (const [u, v] of [[0, 1], [0.26, 1], [0.5, 0], [0.76, 0]]) bends.push([-w / 2 + (i + u) * step, i === n ? 1 : v]);
  const depth = p => { const i = max(1, bends.findIndex(b => b[0] >= p)), [a, c] = bends[i - 1], [b, d] = bends[i]; return (c + (d - c) * (p - a) / (b - a)) * deep; };
  const line = [from, ...bends.map(b => b[0]).filter(p => p > from + 0.002 && p < to - 0.002), to], pos = [], nor = [], uv = [];
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i], b = line[i + 1], c = depth(a), d = depth(b), l = hypot(b - a, d - c), nx = (c - d) / l, nz = (b - a) / l;
    for (const [p, q, up] of [[a, c, 0], [b, d, 0], [b, d, 1], [a, c, 0], [b, d, 1], [a, c, 1]]) { pos.push(p + nx * 0.002, y + up * high, q + nz * 0.002); nor.push(nx, 0, nz); uv.push((p - from) / wide, up); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  kit.put('signs', cut(g, name), [0, 0, 0], { uv: 'own', tint });
}
// A bar from a to b, for arms, cables and pipes
function rod(kit, name, a, b, r, tint, seg = 6) {
  const from = new THREE.Vector3(...a), way = new THREE.Vector3(...b).sub(from), g = new THREE.CylinderGeometry(r, r, way.length(), seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.clone().normalize()));
  kit.put(name, g, from.addScaledVector(way, 0.5).toArray(), { tint });
}
// A lamp over a lane: a shade with a bulb under it
function hanging(kit, { at: [x, y, z], arm, cables, cold }) {
  const top = [x, y + 0.34, z];
  if (arm) { const high = [x, arm[1], z]; rod(kit, 'steel', arm, high, 0.028, '#3a3f44'); rod(kit, 'steel', high, top, 0.02, '#3a3f44'); rod(kit, 'steel', [arm[0], arm[1] - 0.55, arm[2]], [(arm[0] + x) / 2, arm[1], (arm[2] + z) / 2], 0.018, '#3a3f44'); }
  // A cable sags, so it is a few straight pieces
  for (const end of cables ?? []) { let old = top; for (let i = 1; i <= 5; i++) { const k = i / 5, p = top.map((v, j) => v + (end[j] - v) * k - (j === 1 ? 0.35 * k * (1 - k) * 2 : 0)); rod(kit, 'rubber', old, p, 0.011, '#15171a', 5); old = p; } }
  kit.put('steel', upright([[0, 0.27], [0.05, 0.27], [0.07, 0.17], [0.23, 0.04], [0.24, 0], [0.22, 0.005], [0.06, 0.15], [0, 0.15]], 18, 0.003), [x, y + 0.07, z], { tint: cold ? '#4c5a63' : '#50412f' });
  kit.put(cold ? 'glow' : 'glow2', new THREE.SphereGeometry(0.062, 12, 8), [x, y + 0.1, z], { uv: 'own' });
}
// What is painted on the ground, and drains in it
function ground(kit, side) {
  for (const [i, x] of [-24, -8, 8, 24].entries()) { kit.put('signs', cut(new THREE.PlaneGeometry(2.5, 1.41).rotateX(-PI / 2), 'gate' + 'AB'[side] + (i + 1)), [x, 0.012, 3.1 - Z], { uv: 'own', tint: '#c9c7bb' }); for (const s of [-1, 1]) kit.box('paint', 0.12, 0.004, 4.4, [x + s * 2.4, 0, 2.6 - Z], { edge: 0, tint: '#c79a2a' }); }
  for (const [x, z] of [[-20.6, 0], [-6.2, 0], [9.6, 0], [-10.6, -8.2], [13.4, -17.8], [29.2, -9]]) {
    kit.box('steel', 0.86, 0.008, 0.46, [x, 0, z], { edge: 0, tint: '#2c2f31' });
    for (let i = 0; i < 11; i++) kit.box('steel', 0.035, 0.016, 0.4, [x - 0.36 + i * 0.072, 0, z], { edge: 0, tint: '#7d8285' });
  }
  // Cables that somebody left there
  for (const [x, z, long, seed] of [[-16.4, -7.2, 5, 1], [14, -6.4, 4, 4], [-2.4, -13, 4.4, 7]]) { let old = null; for (let i = 0; i <= 16; i++) { const p = [x + long * i / 16, 0.014, z + 0.34 * sin(i * 0.7 + seed) + 0.16 * sin(i * 1.9 + seed)]; if (old) rod(kit, 'rubber', old, p, 0.014, '#1a1c1f', 5); old = p; } }
}
// Paper and boards on the warehouse and on containers
const BAR = [-15.8, 4.75], CARGO = [0, 4.9];
function posters(kit, side) {
  const wall = -Z + 0.062, board = (name, x, y = 1.62, wide = 0.84, tilt = 0) => { const h = highOf(name, wide); kit.box('fresh', wide + 0.06, h + 0.06, 0.014, [x, y - h / 2 - 0.03, wall], { edge: 0.004, tint: '#6b6257' }); kit.put('signs', cut(new THREE.PlaneGeometry(wide, h), name), [x, y, wall + 0.0095], { uv: 'own', turn: [0, 0, tilt] }); };
  const lists = [[['rules', -20.6], ['days', -19.4, 1.7, 1], ['wanted', -12.2], ['missing', -11.2, 1.55, 0.74, 0.03], ['fly', -4.4, 1.7, 0.95], ['month', 3.6], ['safety', 4.7, 1.62, 0.9], ['school', 19.6], ['missing', 28.2, 1.5, 0.74, -0.04]],
    [['safety', -20.4, 1.65, 0.95], ['school', -11.8, 1.65, 0.95], ['rules', -4.3], ['month', -3.2], ['fly', 3.8, 1.7, 1], ['wanted', 11.8], ['missing', 12.8, 1.5, 0.74, 0.05], ['days', 19.8, 1.7, 1], ['fly', 28.4, 1.65, 0.84]]];
  for (const o of lists[side]) board(...o);
  // Glued on containers, over the ribs: x, z and turn of the wall as in BOXES, its length, then place on it
  const stuck = (i, face, name, x, y, wide = 0.62) => { const { at: [u, v], turn, long } = BOXES[i]; kit.within([u, 0.15, v], turn, () => kit.within([0, 0, face * (WIDE / 2 - 0.06)], face > 0 ? 0 : PI, () => painted(kit, long - 0.3, name, wide, x, y))); };
  for (const o of side ? [[0, 1, 'wanted', -4.6, 0.95], [0, 1, 'missing', -3.85, 0.9, 0.55], [5, 1, 'safety', -4.9, 0.95], [7, -1, 'days', 4.6, 0.9, 0.7]] : [[0, 1, 'missing', -4.8, 0.95], [0, 1, 'school', 3.9, 0.9, 0.7], [5, 1, 'rules', 4.4, 0.95], [7, -1, 'wanted', -4.6, 0.95, 0.7]]) stuck(...o);
  // One lit sign on each warehouse
  const [x, y] = side ? CARGO : BAR, name = side ? 'cargo' : 'bar', wide = side ? 4.4 : 4.6, high = highOf(name, wide);
  kit.box('steel', wide + 0.12, high + 0.12, 0.16, [x, y - high / 2 - 0.06, wall + 0.02], { tint: '#15181c' }); sign(kit, name, wide, [x, y, wall + 0.106], 0, null, side ? 'lit' : 'neon');
  for (const s of [-1, 1]) rod(kit, 'steel', [x + s * wide * 0.4, y + high / 2, wall], [x + s * wide * 0.4, y + high / 2 + 0.6, -Z + 0.02], 0.02, '#2a2d30');
}
// A wall of bent sheet, w along x from the middle, h up from zero, looks to +z
const made = new Map();
function ribs(w, h, deep = 0.034) {
  const key = [w, h, deep].join();
  if (!made.has(key)) {
    const n = Math.round(w / 0.28), step = w / n, points = [];
    for (let i = 0; i < n; i++) for (const [u, v] of [[0, 1], [0.26, 1], [0.5, 0], [0.76, 0]]) points.push([-w / 2 + (i + u) * step, v * deep]);
    points.push([w / 2, deep]);
    const pos = [], nor = [];
    for (let i = 0; i + 1 < points.length; i++) { const [a, c] = points[i], [b, d] = points[i + 1], l = hypot(b - a, d - c), nx = -(d - c) / l, nz = (b - a) / l; for (const [x, y, z] of [[a, 0, c], [b, 0, d], [b, h, d], [a, 0, c], [b, h, d], [a, h, c]]) { pos.push(x, y, z); nor.push(nx, 0, nz); } }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    made.set(key, g);
  }
  return made.get(key).clone();
}
function plate(kit, w, d, x, z) {
  kit.box('tread', w, 0.018, d, [x, 0, z], { edge: 0.006, tint: '#9b9a96' });
  for (const a of [-1, 1]) for (const b of [-1, 1]) kit.put('steel', upright([[0, 0.03], [0.012, 0.026], [0.012, 0]], 10), [x + a * (w / 2 - 0.12), 0.016, z + b * (d / 2 - 0.12)], { tint: '#777' });
  // Its edge is painted so that nobody trips
  for (const a of [-1, 1]) kit.box('stripes', w, 0.005, 0.09, [x, 0.016, z + a * (d / 2 - 0.05)], { edge: 0 });
}
function barrier(kit) {
  const side = [[-0.3, 0], [0.3, 0], [0.3, 0.09], [0.16, 0.34], [0.1, 0.92], [-0.1, 0.92], [-0.16, 0.34], [-0.3, 0.09]];
  const s = new THREE.Shape(side.map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(s, { depth: 2.36, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelOffset: -0.015, bevelSegments: 1 }).translate(0, 0, -1.18), breaks = { form: outlineForm([side], 2.39) };
  kit.put('concrete', g, [0, 0, 0], { turn: PI / 2, breaks }); for (const z of [-1, 1]) kit.put('stripes', new THREE.PlaneGeometry(2.2, 0.14), [0, 0.74, z * 0.127], { turn: [z * -0.1, z > 0 ? 0 : PI, 0], breaks: { shred: true } });
  breaks.target = kit.shape(g.clone(), [0, 0, 0], 'concrete', PI / 2); kit.breaking(breaks.target);
  kit.solid(2.4, 0.92, 0.34, [0, 0, 0], 'concrete', { shot: false });
}
// Wooden crates on pallets, 1.1 m each
function crates(kit, n, side, seed) {
  const one = (x, y, z, w, h, turn, tint) => kit.within([x, y, z], turn, () => {
    kit.box('fresh', w, h, w, [0, 0, 0], { uv: 'grain', tint, edge: 0.008 });
    for (const a of [-1, 1]) for (const b of [-1, 1]) kit.box('fresh', 0.09, h + 0.01, 0.09, [a * (w / 2 - 0.03), 0, b * (w / 2 - 0.03)], { uv: 'grain', tint: '#9c8467', edge: 0.006 });
    for (const a of [-1, 1]) for (const v of [0.02, h - 0.1]) { kit.box('fresh', w, 0.09, 0.03, [0, v, a * (w / 2 + 0.008)], { uv: 'grain', tint: '#9c8467', edge: 0.004 }); kit.box('fresh', 0.03, 0.09, w, [a * (w / 2 + 0.008), v, 0], { uv: 'grain', tint: '#9c8467', edge: 0.004 }); }
  });
  for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 1.24; for (const z of [-0.4, 0, 0.4]) kit.box('fresh', 1.15, 0.12, 0.1, [x, 0, z], { edge: 0, uv: 'grain', tint: '#8d775c' }); one(x, 0.12, 0, 1.1, 1.0, 0, i ? '#d3b48a' : '#c0a27c'); }
  const words = ['fragile', 'notbomb', 'tails', 'upside'], pick = i => words[(abs(Math.round(seed)) + i + 2 * side) % 4];
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) sign(kit, pick(i + (s > 0 ? 1 : 0)), 0.78, [(i - (n - 1) / 2) * 1.24, 0.62, s * 0.5525], s > 0 ? 0 : PI);
  if (n > 1) { one(-0.6 + 0.1 * side, 1.12, 0, 0.8, 0.72, 0.12, '#cbb08a'); kit.solid(0.86, 0.74, 0.86, [-0.6, 1.12, 0], 'wood'); }
  kit.solid(n * 1.24 - 0.1, 1.12, 1.14, [0, 0, 0], 'wood');
}
function spool(kit) {
  for (const z of [-0.42, 0.42]) kit.put('fresh', new THREE.CylinderGeometry(0.72, 0.72, 0.09, 30).rotateX(PI / 2), [0, 0.72, z], { tint: '#b3956c' });
  kit.put('rubber', new THREE.CylinderGeometry(0.52, 0.52, 0.76, 28).rotateX(PI / 2), [0, 0.72, 0], { tint: '#25282b' });
  for (let i = 0; i < 9; i++) kit.put('rubber', new THREE.TorusGeometry(0.52, 0.04, 6, 26), [0, 0.72, -0.34 + i * 0.085], { tint: '#1d2022' });
  kit.solid(1.2, 1.38, 0.95, [0, 0, 0], 'wood', { shot: false }); kit.shape(new THREE.CylinderGeometry(0.7, 0.7, 0.94, 18).rotateX(PI / 2), [0, 0.72, 0], 'wood');
}
function drum(kit) {
  const tint = kit.rnd.pick(['#2f5b80', '#9a4a22', '#5a6a3c', '#a5882f']);
  kit.put('steel', upright([[0, 0], [0, 0.285], [0.02, 0.29], [0.29, 0.285], [0.3, 0.297], [0.32, 0.285], [0.58, 0.285], [0.6, 0.297], [0.62, 0.285], [0.86, 0.29], [0.88, 0.285], [0.88, 0.27], [0.865, 0.26], [0.865, 0]], 24), [0, 0, 0], { tint });
  kit.solid(0.52, 0.88, 0.52, [0, 0, 0], 'metal', { shot: false }); kit.shape(new THREE.CylinderGeometry(0.29, 0.29, 0.88, 16), [0, 0.44, 0], 'metal');
}
// Thick rope, coiled, low enough to step over
function coils(kit) { for (let i = 0; i < 4; i++) kit.put('rope', new THREE.TorusGeometry(0.42 - i * 0.012, 0.045, 7, 30).rotateX(PI / 2), [0.02 * sin(i * 3), 0.045 + i * 0.08, 0.02 * cos(i * 5)], { tint: '#a08a62' }); kit.put('rope', new THREE.TorusGeometry(0.29, 0.045, 7, 26).rotateX(PI / 2), [0, 0.05, 0], { tint: '#93805c' }); }
function bollard(kit) { kit.put('steel', upright([[0, 0.3], [0.04, 0.3], [0.08, 0.18], [0.42, 0.17], [0.5, 0.27], [0.6, 0.25], [0.64, 0]], 24, 0.02), [0, 0, 0], { tint: '#4a4a48' }); kit.solid(0.44, 0.62, 0.44, [0, 0, 0], 'metal'); }
function forklift(kit) {
  const tint = '#d29a1c', dark = '#26282a', wheel = (x, z, r) => { kit.put('rubber', new THREE.CylinderGeometry(r, r, 0.22, 24).rotateX(PI / 2), [x, r, z], { tint: '#1a1b1c' }); kit.put('steel', new THREE.CylinderGeometry(r * 0.55, r * 0.55, 0.23, 16).rotateX(PI / 2), [x, r, z], { tint: '#b9b5a6' }); };
  kit.box('steel', 1.9, 0.5, 1.0, [-0.1, 0.24, 0], { tint, edge: 0.06 }); kit.box('steel', 0.62, 0.62, 1.04, [-0.8, 0.5, 0], { tint, edge: 0.12 }); kit.box('steel', 0.7, 0.06, 0.8, [0.35, 0.74, 0], { tint: dark });
  kit.box('rubber', 0.5, 0.12, 0.5, [-0.28, 0.86, 0], { tint: dark, edge: 0.04 }); kit.box('rubber', 0.1, 0.5, 0.48, [-0.52, 0.95, 0], { tint: dark, edge: 0.04 });
  for (const [x, z] of [[-0.62, -0.46], [-0.62, 0.46], [0.62, -0.46], [0.62, 0.46]]) kit.box('steel', 0.06, 1.35, 0.06, [x, 0.74, z], { tint: dark }); kit.box('steel', 1.36, 0.05, 1.0, [0, 2.08, 0], { tint: dark });
  for (const z of [-0.3, 0.3]) { kit.box('steel', 0.12, 2.1, 0.1, [0.98, 0.1, z], { tint: dark }); kit.box('steel', 1.1, 0.04, 0.12, [1.6, 0.12, z * 0.8], { tint: '#8c8c88' }); }
  for (const y of [0.3, 1.1, 2.0]) kit.box('steel', 0.08, 0.1, 0.7, [0.98, y, 0], { tint: dark });
  kit.put('steel', new THREE.TorusGeometry(0.16, 0.016, 6, 22), [0.36, 1.2, 0], { tint: dark, turn: [0, PI / 2, 0] }); kit.put('beacon', new THREE.SphereGeometry(0.06, 12, 8), [-0.5, 2.18, 0], { uv: 'own' });
  wheel(0.62, -0.52, 0.32); wheel(0.62, 0.52, 0.32); wheel(-0.72, -0.5, 0.27); wheel(-0.72, 0.5, 0.27);
  kit.solid(2.1, 1.05, 1.1, [-0.02, 0, 0], 'metal'); kit.solid(0.14, 2.1, 0.74, [0.98, 0.1, 0], 'metal', { walk: false }); kit.solid(1.36, 0.06, 1, [0, 2.08, 0], 'metal', { walk: false });
}
// Half of the portal crane: one pair of legs. Its girders go over the whole yard
function crane(kit) {
  const tint = '#c7801f';
  for (const z of [-17.4, 17.4]) {
    kit.block('steel', 1.1, 0.9, 2.6, [-19.6, 0.12, z], 'metal', { tint, edge: 0.04 });
    for (const s of [-1, 1]) kit.put('rubber', new THREE.CylinderGeometry(0.4, 0.4, 0.3, 20).rotateZ(PI / 2), [-19.6, 0.4, z + s * 0.9], { tint: '#1a1b1c' });
    kit.box('steel', 0.7, 13, 0.7, [-19.6, 1.0, z], { tint, edge: 0.03 }); kit.solid(0.7, 9, 0.7, [-19.6, 1, z], 'metal', { walk: false });
    kit.box('stripes', 0.72, 0.9, 0.72, [-19.6, 1.2, z], { edge: 0.01 });
    for (let i = 0; i < 22; i++) kit.box('steel', 0.04, 0.03, 0.4, [-19.6 + 0.45, 2.4 + i * 0.5, z], { edge: 0, tint: '#d8b13a' });
  }
  kit.box('steel', 0.9, 1.3, 36, [-19.6, 13.8, 0], { tint, edge: 0.03 });
  kit.box('steel', 39, 0.9, 0.7, [0, 14.4, -4.2], { tint, edge: 0.03 });
  for (let i = 0; i < 26; i++) kit.put('steel', new THREE.BoxGeometry(0.09, 1.7, 0.09), [-18.5 + i * 1.5, 15.9, -4.2], { tint, turn: [0, 0, i % 2 ? 0.75 : -0.75] }); kit.box('steel', 39, 0.12, 0.12, [0, 16.5, -4.2], { tint });
  for (const x of [-14, -6, 6]) { kit.box('steel', 0.9, 0.3, 0.5, [x, 13.95, -4.2], { tint: '#2a2c2e' }); kit.box('flood', 0.8, 0.02, 0.4, [x, 13.93, -4.2], { edge: 0, uv: 'own' }); }
}
// What closes the yard: a warehouse along the north, containers behind a wall on the short sides
function edge(kit, side) {
  const wallTint = side ? '#6d7f8a' : '#8a6f62';
  kit.put('steel', ribs(2 * X, 7.2, 0.05), [0, 0.9, -Z], { tint: wallTint }); kit.box('concrete', 2 * X, 0.9, 0.24, [0, 0, -Z - 0.06], { edge: 0.01 });
  kit.solid(2 * X + 2, 12, 1, [0, 0, -Z - 0.5], 'metal');
  for (const x of [-24, -8, 8, 24]) {
    // Rolling gates with a lamp over them
    kit.box('steel', 4.6, 3.6, 0.1, [x, 0, -Z + 0.07], { tint: '#5c6469' }); for (let i = 0; i < 17; i++) kit.box('steel', 4.4, 0.03, 0.04, [x, 0.15 + i * 0.2, -Z + 0.13], { edge: 0, tint: '#474e53' });
    for (const s of [-1, 1]) kit.box('stripes', 0.16, 3.6, 0.16, [x + s * 2.36, 0, -Z + 0.1], { edge: 0.01 });
    kit.box('steel', 0.5, 0.14, 0.3, [x, 4.0, -Z + 0.18], { tint: '#222' }); kit.box('glow2', 0.42, 0.02, 0.22, [x, 3.98, -Z + 0.18], { edge: 0, uv: 'own' });
    sign(kit, 'gate' + 'AB'[side] + ((x + 24) / 16 + 1), 1.5, [x + 3.35, 3.25, -Z + 0.07], 0, '#d9d5c4');
    // A pipe from the roof, its water runs over the yard
    kit.put('steel', new THREE.CylinderGeometry(0.07, 0.07, 7.6, 10), [x - 3.1, 4.1, -Z + 0.14], { tint: '#6f777b' }); for (const y of [1.2, 3.4, 5.8]) kit.box('steel', 0.22, 0.05, 0.16, [x - 3.1, y, -Z + 0.1], { edge: 0.004, tint: '#4a5053' });
    rod(kit, 'steel', [x - 3.1, 0.34, -Z + 0.14], [x - 3.1, 0.16, -Z + 0.36], 0.07, '#6f777b', 10);
  }
  for (const x of [-16, 0, 16]) for (let i = 0; i < 5; i++) kit.box('steel', 1.2, 0.9, 0.04, [x - 2.8 + i * 1.4, 5.6, -Z + 0.05], { edge: 0, tint: i % 2 ? '#1a2530' : '#223140' });
  // Short side: wall of concrete, a fence on it, piles of containers behind
  const breaks = { edge: 0.02, closed: [true, false, true, false, true, true] }; kit.box('concrete', 0.3, 1.2, 2 * Z, [-X, 0, 0], { edge: 0.02, breaks }); kit.solid(0.8, 12, 2 * Z + 1, [-X - 0.24, 0, 0], 'metal', { shot: false }); breaks.target = kit.shape(new THREE.BoxGeometry(0.3, 1.2, 2 * Z), [-X, 0.6, 0], 'concrete'); kit.breaking(breaks.target);
  for (let i = 0; i <= 13; i++) kit.put('steel', new THREE.CylinderGeometry(0.03, 0.03, 2, 8), [-X, 2.1, -Z + i * 2 * Z / 13], { tint: '#8d9294' });
  const mesh = new THREE.PlaneGeometry(2 * Z, 1.8), uv = mesh.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * 2 * Z, uv.getY(i) * 1.8);
  kit.put('fence', mesh, [-X, 2.1, 0], { uv: 'own', turn: PI / 2, tint: '#a3a8aa' });
  const names = Object.keys(HUES);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3 - (i % 2); j++) kit.within([-X - 2.3, j * TALL, -13 + i * 13], PI / 2, () => { kit.box('steel', LONG, TALL - 0.04, WIDE, [0, 0, 0], { tint: HUES[names[(i * 3 + j + side * 2) % 8]], far: true, edge: 0 }); kit.put('steel', ribs(LONG - 0.3, TALL - 0.2), [0, 0.1, WIDE / 2], { tint: HUES[names[(i * 3 + j + side * 2) % 8]], far: true }); });
}

// Far behind the fence: cranes of the harbour with red lights on them, a ship with its bridge lit, windows of the town
function harbour(kit) {
  const far = (w, h, d, at, tint = '#2b3440') => kit.box('steel', w, h, d, at, { edge: 0, far: true, tint }), light = (at, name = 'beacon', s = 0.35) => kit.box(name, s, s, s, at, { edge: 0, uv: 'own', far: true });
  for (const s of [-1, 1]) for (const [x, z, k] of [[62, -26, 1], [74, 6, 1.15], [66, 34, 0.95]]) kit.within([s * x, 0, s * z], s > 0 ? 0 : PI, () => {
    for (const a of [-6, 6]) for (const b of [-5, 5]) far(1.1, 30 * k, 1.1, [a, 0, b]);
    far(14, 2, 12, [0, 28 * k, 0]); far(52, 1.6, 2.2, [-10, 31 * k, 0]); far(1.4, 15 * k, 1.4, [4, 31 * k, 0]);
    for (const [u, l] of [[-34, 36], [14, 11]]) { const g = new THREE.BoxGeometry(hypot(u - 4, 13 * k), 0.4, 0.4); kit.put('steel', g, [(u + 4) / 2, 38.5 * k, 0], { turn: [0, 0, Math.atan2(13 * k, u < 0 ? 38 : -10)], far: true, tint: '#2b3440' }); }
    light([4, 46.4 * k, 0], 'beacon', 0.6); light([-35, 32.8 * k, 0], 'beacon', 0.5); for (const u of [-28, -18, -8]) light([u, 30.6 * k, 0], 'flood', 0.4);
  });
  // The ship lies behind the western fence
  kit.within([-58, 0, 4], 0, () => {
    far(10, 9, 78, [0, 0, 0], '#1d2733'); far(9, 15, 9, [0, 9, 26], '#8d959c'); far(13, 2.4, 6, [0, 21, 25], '#8d959c'); far(3, 7, 3, [0, 23, 29], '#9c2f26');
    const hues = Object.values(HUES); for (let i = 0; i < 8; i++) for (let j = 0; j < 3 + (i * 5) % 3; j++) far(9.6, 2.5, 5.9, [0, 9 + j * TALL, -34 + i * 6.6], hues[(i * 3 + j * 5) % 8]);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) if ((i * 7 + j * 3) % 4) light([4.6, 11 + j * 2.7, 22.6 + i * 1.7], 'window', 0.8);
    light([0, 31, 29], 'beacon', 0.5);
  });
}

// ---- Surfaces ----
let sheet = null;   // the picture of the signs is there once for the page
function createMaterials() {
  const cloud = rough('port-cloud', 3, 3, 5), grit = rough('port-grit', 64, 64, 3), lump = rough('port-lump', 8, 8, 4), run = rough('port-run', 24, 3, 3), time = { value: 0 };
  const make = o => makeSurface({ size: 512, vertexColors: true, ...o });
  const asphalt = spotted(photo('asphalt', { tone: [0.27, 0.272, 0.28], sharp: 16, close: 0.5, roughness: 0.65 }), { spots: 0.3, size: 6 });
  // Water over the asphalt, still and dark
  const pool = spotted(makeSurface({ metres: 1.6, size: 512, sharp: 16, paint(p) { p.color = [0.11, 0.12, 0.135]; p.height = 0; p.rough = 0.12; } }), { spots: 0, edge: 0.35 });
  const steel = make({ metres: 2.2, close: 0.4, paint(p, x, y) { const g = grit(x, y), r = soft(0.62, 0.8, lump(x, y) * 0.6 + run(x, y) * 0.3 + g * 0.1), w = soft(0.45, 0.75, run(x, y)) * 0.2; p.color = blend([0.92, 0.92, 0.92].map(v => v * (0.84 + 0.16 * cloud(x, y) - w)), [0.56, 0.38, 0.27], r * 0.6); p.height = g * 0.0005 - r * 0.0007; p.rough = 0.36 + r * 0.4 + g * 0.12; } });
  const concrete = photo('concrete', { vertexColors: true, tone: [0.52, 0.515, 0.5], close: 0.6 });
  // Steel with raised drops against slipping
  const tread = make({ metres: 0.32, paint(p, x, y) { const u = x * 8, v = y * 8, i = floor(u), j = floor(v), a = u - i - 0.5, b = v - j - 0.5, t = (i + j) % 2 ? PI / 4 : -PI / 4, q = a * cos(t) + b * sin(t), r = -a * sin(t) + b * cos(t), h = soft(1, 0.7, hypot(q / 0.42, r / 0.13)), g = grit(x, y); p.color = blend([0.46, 0.44, 0.42], [0.8, 0.79, 0.77], h * 0.7 + g * 0.2); p.height = h * 0.0022; p.rough = 0.42 - h * 0.12 + g * 0.1; p.metal = 0.75; } });
  const plywood = photo('planks', { vertexColors: true, tone: [0.5, 0.38, 0.26], close: 0.4, along: [0.12, 1] });
  const fresh = photo('planks', { vertexColors: true, tone: [0.74, 0.6, 0.43], close: 0.4, along: [0.12, 1] });
  const plain = o => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  const wearing = canvasTexture(512, 512, (g, n) => { const rnd = dice(8); g.fillStyle = '#fff'; g.fillRect(0, 0, n, n); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 1500; i++) { g.globalAlpha = rnd.of(0.2, 0.9); g.fillRect(rnd() * n, rnd() * n, rnd.of(1, 9), rnd.of(1, 6)); } });
  wearing.wrapS = wearing.wrapT = THREE.RepeatWrapping;
  const striped = canvasTexture(256, 256, (g, n) => { g.fillStyle = '#c99a12'; g.fillRect(0, 0, n, n); g.fillStyle = '#121212'; for (let k = -n; k < n; k += n / 2) { g.beginPath(); g.moveTo(k, n); g.lineTo(k + n / 4, n); g.lineTo(k + n * 1.25, 0); g.lineTo(k + n, 0); g.fill(); } });
  striped.wrapS = striped.wrapT = THREE.RepeatWrapping; striped.repeat.set(2, 2);
  const net = canvasTexture(128, 128, (g, n) => { g.strokeStyle = '#fff'; g.lineWidth = 9; for (const [a, b, c, d] of [[0, 0, n, n], [n, 0, 0, n]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); } });
  net.wrapS = net.wrapT = THREE.RepeatWrapping; net.repeat.set(9, 9);
  // Signs: a picture of its own, they come with it or not at all
  sheet ??= new THREE.TextureLoader().loadAsync(new URL('./port/signs.webp', import.meta.url).href).then(t => t.image, e => { console.error('Signs have not come', e); sheet = null; return null; });
  const map = new THREE.Texture(), over = { map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 };
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const signs = plain({ ...over, roughness: 0.55 }), neon = new THREE.MeshBasicMaterial({ ...over, color: new THREE.Color(4.2, 3.4, 3.4) }), lit = new THREE.MeshBasicMaterial({ ...over, color: new THREE.Color(0.62, 0.68, 0.76) });
  // Paint and paper wear off where the wall is worn, spotMap comes from soaked()
  signs.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
{ vec2 w = vec2(vRoom.x + vRoom.z, vRoom.y); vec4 old = texture2D(spotMap, w * vec2(0.36, 0.21) + 0.3); float worn = old.r * 0.35 + old.g * 0.3 + old.b * 0.35; diffuseColor.a *= 0.97 - 0.4 * smoothstep(0.62, 0.74, worn); diffuseColor.rgb *= 0.82 + 0.3 * worn; }`); };
  signs.customProgramCacheKey = () => 'port signs';
  const painted = sheet.then(image => { if (image) { map.image = image; map.needsUpdate = true; } else for (const o of [signs, neon, lit]) o.visible = false; });
  const shine = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) });
  const m = {
    asphalt, pool, steel, concrete, tread, plywood, fresh, signs, neon, lit,
    paint: plain({ map: wearing, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, roughness: 0.45 }),
    stripes: plain({ map: striped, roughness: 0.5 }), rubber: plain({ roughness: 0.75 }), rope: plain({ roughness: 0.95 }), fence: plain({ map: net, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.4 }),
    glow: shine(5, 6.6, 8), glow2: shine(9, 5, 2), flood: shine(22, 26, 32), beacon: shine(9, 1.2, 0.3), window: shine(3.2, 2.3, 1.2)
  };
  steel.side = THREE.DoubleSide;
  soaked(asphalt, 'ground', time); soaked(pool, 'pool', time); soaked(steel, 'steel', time);
  for (const o of [concrete, fresh, tread, signs, m.paint, m.stripes, m.rubber, m.rope]) soaked(o, 'thing', time);
  sheltered(m, BOXES.filter(b => b.open).flatMap(b => { const { min: a, max: c } = inside(b); return [[a[0] + 0.05, a[1] + 0.05, c[0] - 0.05, c[1] - 0.05, TALL - 0.02], [0.05 - c[0], 0.05 - c[1], -a[0] - 0.05, -a[1] - 0.05, TALL - 0.02]]; }), 0.6);
  return { ...m, time, painted };
}
