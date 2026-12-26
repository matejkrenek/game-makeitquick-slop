// Map of the zombie mode: a skyscraper that nobody will finish, open to all sides, high over the city. Every floor is another one: tower/plan.js draws it up from a number, tower/things.js draws what stands there, tower/materials.js has what it is made of
// The moon shines in from the side, lamps hang on columns. They climb over the edge from the scaffolding, come out of the stairs in the core and through holes in the floor. The hoist on the facade takes the player to the next floor, see tower/hoist.js
import * as THREE from 'three';
import { createAfar, createMotes, pace } from 'engine';
import { createKit, dice, lamp, sunlight } from '../../duel/maps/large/kit.js';
import { MORE } from './hospital-rooms.js';
import { createMaterials, mark } from './hospital-surfaces.js';
import { DRAW as BASE } from './hospital-things.js';
import { ledges } from './hospital.js';
import { liftMaterials } from './lift.js';
import { MOON, createOutside, outsideMaterials } from './outside.js';
import { LIFT, SOUTH, T } from './plan.js';
import { bar, doorGate, flicker, roomOf, signals, windowGate } from './things.js';
import { cast, trodden, worn } from './tower/cement.js';
import { cage, createHoist, STOREY } from './tower/hoist.js';
import { ceiling, ground } from './tower/lines.js';
import { towerMaterials } from './tower/materials.js';
import { mixed, poster } from './tower/posters.js';
import { sign } from './tower/signs.js';
import { AREA, BAYS, BOX, CORE, DOOR, KINDS, LAMPS, LENT, POSTS, RAIL, highestOf, pickTower, planTower, shellOf } from './tower/plan.js';
import { UPWARD, coreStairs } from './tower/stairs.js';
import { supplyMaterials } from './tower/supplies.js';
import { createLifter } from './tower/lifter.js';
import { createAround } from './tower/around.js';
import { LITTER, cyl, ladder, shade } from './tower/site.js';
import { foil, tarpaulin } from './tower/tarps.js';
import { DRAW, stop } from './tower/things.js';
import { createToilets } from './tower/toilet.js';
import { windowMaterials } from './windows.js';

const LENDS = { ...BASE, ...MORE }, { PI, sin, cos, abs, max, min } = Math, [X0, Z0, X1, Z1] = BOX, LIP = 0.3, HOUSING = 1.16, MIDDLE = (Z0 + Z1) / 2;   // m the floor goes on behind the railing, how far the frame of the hoist reaches beside its door
const LIGHT = { offices: ['#ffe3b8', '#dfeaff'], bare: ['#ffd9a0', '#ffc27a'], steel: ['#ffe0b0', '#ffb765'] };

export const pick = pickTower;
export default (seed = 7, storey = 1) => {
  const plan = planTower(seed), doors = plan.doors ?? [], edges = plan.edges ?? [], rect = ([a, b, c, d], ground) => ({ ground, min: [a, b], max: [c, d] });
  const gates = plan.shop ? [] : [...doors.map(doorGate), ...plan.holes.map(({ at }, i) => ({ kind: 'ground', at, way: [[0, 1], [1, 0], [0, -1], [-1, 0]][(seed + i) % 4], wide: 0.4 })), ...edges.map(windowGate)], [x, z] = plan.shop ? plan.show : [0, 12.6];
  return {
    things,
    area: AREA, start: plan.start, yaw: 0, gates, air: 13, plan, climbs: true, edge: plan.shop ? null : [X0, Z0, X1, 99], light: [0, 1.7, 13],
    show: plan.shop ? { at: [x, z], yaw: 0, eye: [x - 0.9, 1.5, z + 1.4], look: [x - 0.4, 1.35, z - 3], fov: 46 } : { at: [10, -16.9], yaw: PI / 2, eye: [13.4, 1.6, -17], look: [3, 1.35, -17.4], fov: 58 },
    room: 'field', ground: 'concrete',
    floors: [rect([-LIFT.wide / 2, SOUTH - T / 2, LIFT.wide / 2, SOUTH + T / 2 + LIFT.deep], 'metal'), ...plan.shop ? [] : doors.map(roomOf).map(r => rect(r, 'concrete'))],
    look: { exposure: 1.25, bloom: 0.16, aoReach: [0.6, 0.02], air: { beams: 0.2, lamps: 0.5, thick: 0.004, reach: 40, tint: '#c9d8ee' } },
    surfaces: () => ({ ...createMaterials(), ...outsideMaterials(), ...windowMaterials(), ...liftMaterials(), ...towerMaterials(), ...supplyMaterials() }), build: (stage, base, m) => build(stage, base, m, plan, gates, storey)
  };
};

// All that may ever stand or lie on a floor, for the Objects view, see duel/maps/found.js
function things(one, kit, rnd, round) {
  const kinds = Object.values(KINDS), how = { ...kinds[round % kinds.length], theme: round % 3 };
  for (const id in DRAW) one(id, () => DRAW[id](kit, rnd, how));
  for (const id in LITTER) one(id, () => LITTER[id](kit, rnd));
}

async function build(stage, base, m, plan, gates, storey, lifters = []) {
  const rest = pace(), { scene, person } = stage, how = { ...KINDS[plan.kind], theme: plan.theme }, afar = createAfar(), rnd = dice(plan.seed % 99991 + 17);
  const kit = createKit({ scene, person }, m, base, { quiet: ['slab', 'blood', 'dried', 'wet', 'grime', 'wire', 'net', 'flood', 'floodBad', 'cagelight', 'pit', 'boards', 'pasted', 'bands', 'labels', 'drums', 'mixer', 'racks', 'bits', 'glow', 'gloom', 'tarp', 'canvas', 'halvor', 'tape', 'sheet', 'lit', 'shown', 'films', 'goods', 'telly', 'screens', 'wares', 'loo', 'dome'], afar });
  shell(kit, plan, how);
  floor(kit, plan, how, rnd);
  await rest();
  above(kit, plan, how, rnd);
  await rest();
  if (!plan.shop) { ceiling(kit, plan, how, dice(plan.seed % 9967 + 5)); await rest(); ground(kit, plan, how, dice(plan.seed % 9949 + 9)); await rest(); }
  if (plan.shop) { shop(kit, plan, rnd); await rest(); } else {
    posts(kit, plan, how, rnd); core(kit, plan, how, rnd);
    await rest();
    for (const it of plan.items) if (it.id !== 'lifter') { kit.within([it.at[0], 0, it.at[1]], it.turn, () => { if (LENT.includes(it.id)) LENDS[it.id](kit, rnd, 'storage'); else { DRAW[it.id](kit, rnd, how); stop(kit, it.id, how); } }); await rest(); }
    for (const it of plan.items) if (it.id === 'lifter') { lifters.push(await createLifter(stage, m, kit, it, { top: highestOf(plan, it), rnd })); await rest(); }
    for (const o of plan.holes) hole(kit, o, rnd);
    litter(kit, plan, how, rnd);
    await rest();
  }
  railing(kit, plan.shop ? [] : plan.edges, rnd);
  await rest();
  below(kit); crane(kit);
  cage(kit);
  const city = await createOutside(scene, plan, m, rest, storey, null, afar, { own: false });
  await rest();
  const around = await createAround(scene, m, person);
  await rest();
  const hoist = await createHoist(stage, m, kit, city, storey, around);
  await rest();
  await kit.finish();
  await rest();
  const toilets = await createToilets(stage, m, plan);
  await rest();
  scene.userData.afar = afar;
  // Light: the moon, the sky, always the same number of lamps
  const night = new THREE.HemisphereLight('#a9bcdc', '#6a665e', 2), moon = sunlight(scene, '#b4cdff', 4, MOON, [28, 22], { high: how.high }), lamps = lights(scene, plan, m, night);
  scene.add(night);
  scene.environmentIntensity = AROUND;
  scene.fog = new THREE.FogExp2('#131c2b', 0.006);
  const dome = new THREE.SphereGeometry(0.075, 14, 8, 0, 2 * PI, 0, PI / 2), marks = plan.shop ? [] : [
    ...plan.doors.map((d, i) => ({ at: [d.at[0] + 0.21 * sin(d.turn), 2.5, d.at[1] + 0.21 * cos(d.turn)], turn: d.turn, shape: dome.clone().rotateX(PI / 2), gate: gates[i] })),
    ...plan.holes.map(({ at: [x, z], size }, i) => ({ at: [x - size / 2 - 0.02, 0.26, z - size / 2 - 0.02], shape: dome, gate: gates[plan.doors.length + i] })),
    ...plan.edges.map(({ at: [x, z], turn }, i) => ({ at: [x - 1.28 * cos(turn), 1.13, z + 1.28 * sin(turn)], shape: dome, gate: gates[plan.doors.length + plan.holes.length + i] }))
  ], warn = signals(scene, marks);
  const motes = createMotes(scene, { sun: moon, lamps: [lamps.middle], count: 1100, box: [24, 4, 18], size: 0.006, color: [0.85, 0.9, 1], dim: 0.05, drift: [0.12, -0.02, 0.07] });   // the wind blows dust over the floor
  return {
    surround(gun) { kit.surround(gun); hoist.surround(gun); toilets.surround(gun); for (const o of lifters) o.surround(gun); }, uses: [...toilets.uses, ...lifters], moving: lifters, lift: hoist, number: m.number, beacons: plan.lit.map(o => new THREE.Vector3(o.at[0], 3, o.at[1])),
    // An alarm, see arena/alarm.js: the lamps go out and burn red. The moon stays
    mood(now, seen = scene) { lamps.mood(now, seen); },
    update(dt, stage, who, say) { if (!stage?.bare) for (const o of lifters) o.update(dt, say); toilets.update(dt, who, say); motes.update(dt); warn.update(dt); lamps.update(dt); city.update(dt); around.update(dt); hoist.update(); }
  };
}

// ---- Light ----
const AROUND = 0.55, FLOOD = [14, 11.5, 8], RED = new THREE.Color('#ff1408');
function lights(scene, plan, m, night) {
  for (const t of [m.flood, m.floodBad]) t.color.setRGB(...FLOOD);   // the floor before may have left them dark
  const list = plan.shop ? plan.lit.map(o => ({ at: o.at, y: 2.7, color: '#ffd9a0', power: o.power * 1.3, far: o.far + 2 })) : plan.lit.map((o, i) => ({ at: o.at, y: 2.75, color: LIGHT[plan.kind][o.warm ? 0 : 1], power: 34, far: 15, bad: i === 2 }));
  while (list.length < LAMPS) list.push({ at: plan.start, y: 2, color: '#000000', power: 0, far: 0.2 });
  const all = list.map(o => lamp(scene, new THREE.Vector3(o.at[0], o.y, o.at[1]), o.color, o.power, o.far)), full = all.map(l => l.intensity), colors = all.map(l => l.color.clone()), whole = night.intensity, dies = flicker(all.filter((_, i) => list[i].bad), { seed: 3, glow: m.floodBad });
  let power = 1, red = 0, seen = scene, changed = false;
  return {
    middle: all[0],
    mood(now, where) { changed ||= now.power !== power || now.red !== red; ({ power, red } = now); seen = where; },
    update(dt) {
      const alarm = changed || power < 1 || red > 0;
      if (alarm) { all.forEach((l, i) => { l.intensity = full[i]; }); m.flood.color.setRGB(...FLOOD); }
      dies(dt);
      if (!alarm) return;
      all.forEach((l, i) => { const own = l.intensity * power, more = full[i] * 0.8 * red; l.intensity = own + more; if (l.intensity) l.color.copy(colors[i]).lerp(RED, more / l.intensity); });
      for (const t of [m.flood, m.floodBad]) { const c = t.color; c.multiplyScalar(power); c.r += 9 * red; c.g += 0.4 * red; c.b += 0.2 * red; }
      night.intensity = whole * (0.6 + 0.4 * power); seen.environmentIntensity = AROUND * (0.6 + 0.4 * power);
      changed = false;
    }
  };
}

// ---- The house ----
// The rectangle from x0, z0 to x1, z1 without the inside of the core, where the stairs go on up: [w, d, x, z] of its parts
function roundCore({ core }, x0, z0, x1, z1) {
  if (!core) return [[x1 - x0, z1 - z0, (x0 + x1) / 2, (z0 + z1) / 2]];
  const g = 0.16, [a, b, c, d] = core.rect.map((v, i) => v + (i < 2 ? g : -g));
  return [[x0, z0, x1, b], [x0, d, x1, z1], [x0, b, a, d], [c, b, x1, d]].map(([a, b, c, d]) => [c - a, d - b, (a + c) / 2, (b + d) / 2]);
}
// What stops people of the house itself. Bullets fly over the railing and through the cage
function shell(kit, plan, { high, open }) {
  for (const { what, min: a, max: b } of shellOf(plan)) kit.solid(b.x - a.x, b.y - a.y, b.z - a.z, [(a.x + b.x) / 2, a.y, (a.z + b.z) / 2], what === 'south' ? 'cloth' : what === 'cage' ? 'metal' : 'concrete', { shot: !['edge', 'cage', 'stairs'].includes(what) && !(what === 'south' && !a.y), cases: what !== 'stairs' });
  for (const s of [-1, 1]) kit.solid(HOUSING, high, T, [s * (LIFT.door + HOUSING) / 2, 0, SOUTH], 'metal', { walk: false, cases: false });   // beside the door, further on bullets meet the tarpaulin itself
  kit.solid(X1 - X0 + 2, 0.6, Z1 - Z0 + 1, [0, high, MIDDLE], 'concrete', { shot: false });
  if (!open) for (const [w, d, x, z] of roundCore(plan, X0 - 1, Z0 - 0.5, X1 + 1, Z1 + 0.5)) kit.solid(w, 0.6, d, [x, high, z], 'concrete', { walk: false, cases: false });
  kit.solid(LIFT.wide, 0.5, LIFT.deep, [0, 2.55, SOUTH + T / 2 + LIFT.deep / 2], 'metal', { shot: false });
  kit.within([0, 0, (Z0 - LIP + SOUTH) / 2], 0, () => kit.ground(X1 - X0 + 2 * LIP, SOUTH - Z0 + LIP, 'concrete'));
}
function floor(kit, { kind, shop, core, seed }, { high }, rnd) {
  const w = X1 - X0 + 2 * LIP, z0 = Z0 - LIP;
  kit.put('slab', new THREE.PlaneGeometry(w, SOUTH - z0).rotateX(-PI / 2), [0, 0, (z0 + SOUTH) / 2], { tint: { offices: '#d8d5cc', bare: '#c9c6bd', steel: '#aeb3b6' }[kind] });
  kit.box('soffit', w, 0.28, SOUTH - z0, [0, -0.285, (z0 + SOUTH) / 2], { tint: '#8d8a82', edge: 0 });
  // The inner side of the tarpaulin with pipes of the scaffolding before it
  const top = high > 6 ? 4.4 : high, a = LIFT.door / 2 + HOUSING, b = X1 + LIP, own = dice(seed % 9973 + 5);
  kit.within([0, 0, SOUTH - T / 2], PI, () => { for (const [from, to, low] of [[a, b], [-b, -a], [-a, a, 2.85]]) tarpaulin(kit, own, { from, to, top, low }); });
  if (shop) return;
  trodden(kit, rnd, [X0, Z0, X1, SOUTH], (x, z, r) => x > core.rect[0] - r && x < core.rect[2] + r && z > core.rect[1] - r && z < core.rect[3] + r);
  // Stains, puddles, dust of cement, what the people who worked here have left
  const lay = (name, x, z, s, what, y, d = s) => kit.put(name, mark(new THREE.PlaneGeometry(s, d).rotateX(-PI / 2), what), [x, y, z], { uv: 'own', turn: rnd() * 6 }), any = () => [rnd.of(X0 + 1.5, X1 - 1.5), rnd.of(Z0 + 1.5, SOUTH - 1.5)], inside = ([x, z]) => x > core.rect[0] - 0.8 && x < core.rect[2] + 0.8 && z > core.rect[1] - 0.8 && z < core.rect[3] + 0.8;
  for (let i = 0; i < 50; i++) { const p = any(); if (!inside(p)) lay('grime', ...p, rnd.of(1.6, 3.4), i % 2 ? 'dirt' : 'dirt2', 0.003); }
  for (let i = 0; i < 13; i++) { const p = any(); if (!inside(p)) kit.put('wet', new THREE.PlaneGeometry(rnd.of(2.4, 3.6), rnd.of(1.4, 2.2)).rotateX(-PI / 2), [p[0], 0.004 + i % 7 * 0.0003, p[1]], { uv: 'own', turn: rnd() * 6 }); }
  for (let i = 0; i < 16; i++) { const p = any(); if (!inside(p)) { lay('blood', ...p, rnd.of(1, 1.9), rnd() < 0.5 ? 'pool' : 'splash', 0.006); if (rnd() < 0.6) lay('dried', p[0] + 0.6, p[1], 1.5, 'wiped', 0.005, 0.6); } }
  for (let i = 0; i < 88; i++) { const [x, z] = any(); if (inside([x, z])) continue; const k = rnd(); if (k < 0.4) kit.put('concrete', new THREE.DodecahedronGeometry(rnd.of(0.02, 0.06), 0), [x, 0.02, z], { tint: '#97948b', turn: [rnd() * 3, rnd() * 3, 0] }); else if (k < 0.7) kit.box('ply', rnd.of(0.3, 1.1), 0.025, 0.09, [x, 0, z], { tint: shade(rnd, '#a58c62'), edge: 0, turn: rnd() * 6, uv: 'grain' }); else if (k < 0.85) cyl(kit, 'rust', 0.008, rnd.of(0.4, 1.2), [x, 0.01, z], { lie: 'x', seg: 5, turn: rnd() * 6 }); else kit.put('plastic', new THREE.SphereGeometry(0.13, 14, 8, 0, 2 * PI, 0, PI / 2).scale(1, 0.95, 1.2), [x, 0.01, z], { tint: rnd.pick(['#d8b21e', '#d7dad8', '#b8411f']), turn: rnd() * 6 }); }
}
// What is over the head: a ceiling of concrete with beams and what hangs from it, or the steel skeleton and the sky
function above(kit, plan, { high, open }, rnd) {
  const { kind, theme, core } = plan, inCore = (x, z) => !!core && x > core.rect[0] && x < core.rect[2] && z > core.rect[1] && z < core.rect[3];
  const w = X1 - X0 + 2 * LIP, d = SOUTH - Z0 + LIP, z = (Z0 - LIP + SOUTH) / 2, steel = { tint: ['#7d3423', '#6a7074', '#84502a'][theme], edge: 0 };
  if (!open) {
    for (const [a, b, x, v] of roundCore(plan, -w / 2, Z0 - LIP, w / 2, SOUTH)) kit.box('soffit', a, 0.28, b, [x, high, v], { tint: '#b0ada3', edge: 0 });
    for (const x of POSTS.x) kit.box('soffit', 0.5, 0.42, d, [x, high - 0.42, z], { tint: '#aaa79d', edge: 0.01 });
    trodden(kit, rnd, [X0, Z0, X1, SOUTH], (x, z, r) => (!!core && x > core.rect[0] - r && x < core.rect[2] + r && z > core.rect[1] - r && z < core.rect[3] + r) || POSTS.x.some(p => abs(p - x) < r + 0.25), { under: high });
    if (kind === 'offices') {
      // The frame of a lower ceiling, most of its plates never came, a duct
      for (const x of BAYS.x) if (x) { const a = z - (d - 3) / 2, b = z + (d - 3) / 2, cut = core && inCore(x, core.at[1]); for (const [p, q] of cut ? [[a, core.rect[1]], [core.rect[3], b]] : [[a, b]]) if (q - p > 0.1) kit.box('iron', 0.62, 0.4, q - p, [x, high - 0.48, (p + q) / 2], { tint: '#9aa2a5', edge: 0.02 }); for (let v = Z0 + 1.4; v < SOUTH - 2; v += 1.3) if (!inCore(x, v)) kit.box('iron', 0.66, 0.44, 0.05, [x, high - 0.5, v], { tint: '#838b8e', edge: 0.008 }); }
    } else {
      // Boards and props that still hold the fresh concrete along two edges
      for (const s of [-1, 1]) { kit.box('ply', 3, 0.03, d - 2, [s * (X1 - 2.1), high - 0.04, z], { tint: '#b3935f', edge: 0, uv: 'grain' }); for (let v = Z0 + 2; v < SOUTH - 1; v += 1.2) kit.box('ply', 3, 0.12, 0.09, [s * (X1 - 2.1), high - 0.16, v], { tint: '#9a7d50', edge: 0, uv: 'grain' }); }
      for (let i = 0; i < 76; i++) { const long = rnd.of(0.15, 0.4), x = rnd.of(4 - X1, X1 - 4), v = rnd.of(Z0 + 1, SOUTH - 1); if (!inCore(x, v)) cyl(kit, 'rust', 0.012, long, [x, high - 0.1, v], { seg: 5 }); }
    }
    return;
  }
  // Beams of steel with flanges, some still miss
  const beam = (x0, z0, x1, z1, y, thick = 0.34) => { const long = Math.hypot(x1 - x0, z1 - z0); kit.within([(x0 + x1) / 2, y, (z0 + z1) / 2], abs(x1 - x0) > abs(z1 - z0) ? 0 : PI / 2, () => { kit.box('painted', long, thick, 0.025, [0, 0, 0], steel); for (const v of [0, thick - 0.03]) kit.box('painted', long, 0.03, 0.24, [0, v, 0], steel); }); };
  const top = high + 0.2;
  for (const x of POSTS.x) for (let i = -1; i < POSTS.z.length; i++) if (rnd() < 0.86) beam(x, POSTS.z[i] ?? Z0, x, POSTS.z[i + 1] ?? SOUTH, top);
  for (const v of POSTS.z) for (let i = 0; i < POSTS.x.length - 1; i++) if (rnd() < 0.86) beam(POSTS.x[i], v, POSTS.x[i + 1], v, top);
  for (let i = 0; i < 10; i++) { const x = rnd.pick(POSTS.x.slice(0, -1)) + rnd.of(2, 6.5), v = rnd.pick(POSTS.z.slice(0, -1)); beam(x, v, x, v + 8.5, top + 0.08, 0.24); }
  for (const [x, v] of [[-8.5, -5.9], [17, -14.4]]) for (let i = 0; i < 9; i++) kit.box('iron', 8.4, 0.05, 0.9, [x, top + 0.36, v + i * 0.92], { tint: '#6d7477', edge: 0 });   // the first sheets of the next floor
}
// Columns: concrete with starter bars, or steel. On some of them hangs a lamp
function posts(kit, { kind, lit, theme }, { high, open }, rnd) {
  const tall = open ? high + 0.2 : high, W = POSTS.wide, steel = { tint: ['#7d3423', '#6a7074', '#84502a'][theme], edge: 0 };
  for (const x of POSTS.x) for (const z of POSTS.z) kit.within([x, 0, z], 0, () => {
    if (open) { for (const s of [-1, 1]) kit.box('painted', W, tall, 0.05, [0, 0, s * (W / 2 - 0.025)], steel); kit.box('painted', 0.05, tall, W - 0.1, [0, 0, 0], steel); kit.box('iron', W + 0.12, 0.05, W + 0.12, [0, 0, 0], { tint: '#5a5f61' }); for (const a of [-1, 1]) for (const b of [-1, 1]) cyl(kit, 'iron', 0.022, 0.06, [a * (W / 2 + 0.02), 0.07, b * (W / 2 + 0.02)], { seg: 6, tint: '#8d9598' }); }
    else { cast(kit, W, tall, W, [0, 0, 0], { tint: kind === 'offices' ? '#cfccc2' : '#c0bcb2', rnd, foot: true }); const band = rnd() < 0.6; if (band) kit.box('stripes', W + 0.012, 0.5, W + 0.012, [0, 0.5, 0], { edge: 0.014 }); for (const t of [0, PI / 2, PI, -PI / 2]) kit.within([0, 0, 0], t, () => worn(kit, rnd, W, tall - 0.42, W / 2, { keep: band ? [[-1, 0.45, 1, 1.05]] : [] })); }
  });
  for (const [i, o] of lit.entries()) kit.within([o.post[0], 0, o.post[1]], o.turn, () => {
    const z = W / 2, name = i === 2 ? 'floodBad' : 'flood';
    kit.box('painted', 0.5, 0.06, 0.05, [0, 2.95, z + 0.02], { tint: '#23272a' }); kit.box('iron', 0.04, 0.05, 0.22, [0, 2.95, z + 0.12], { tint: '#8d9598', edge: 0 });
    kit.within([0, 2.93, z + 0.24], [0.5, 0, 0], () => { kit.box('painted', 0.46, 0.32, 0.09, [0, -0.16, 0], { tint: '#23272a', edge: 0.015 }); kit.box(name, 0.4, 0.26, 0.012, [0, -0.13, 0.045], { edge: 0, uv: 'own' }); for (let k = 0; k < 5; k++) kit.box('painted', 0.44, 0.02, 0.05, [0, -0.13 + k * 0.06, -0.06], { tint: '#16191b', edge: 0 }); });
  });
}
// The core: a box of concrete, two doorways to its stairs, which go up to the next floor, see tower/stairs.js
function core(kit, plan, { high, open }, rnd) {
  const names = mixed(dice(plan.seed % 9967 + 5)), paste = (w, at, turn) => kit.within(at, turn, () => { kit.put('pasted', poster(names.pop(), w), [0, 0, 0], { uv: 'own' }); kit.shape(new THREE.BoxGeometry(w, w * 4 / 3, 0.2), [0, 0, -0.1], 'concrete'); });   // all six of them, each once. Bullets meet the paper, or their marks would be hidden behind it
  const { at, turn } = plan.core, tall = open ? UPWARD + 0.1 : high, W = CORE.x, D = CORE.z, wing = W - DOOR / 2, parts = shellOf(plan).filter(o => o.what === 'core');
  for (const { min: a, max: b } of parts) { const top = min(b.y, tall); if (a.y > 2.4) continue;
    const w = b.x - a.x, d = b.z - a.z, x = (a.x + b.x) / 2, z = (a.z + b.z) / 2;
    // Its corner is free when no other part goes on around it
    const free = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([u, v]) => !parts.some(p => p.min.y < 2 && x + u * (w / 2 + 0.01) > p.min.x && x + u * (w / 2 + 0.01) < p.max.x && z + v * (d / 2 - 0.01) > p.min.z && z + v * (d / 2 - 0.01) < p.max.z || p.min.y < 2 && x + u * (w / 2 - 0.01) > p.min.x && x + u * (w / 2 - 0.01) < p.max.x && z + v * (d / 2 + 0.01) > p.min.z && z + v * (d / 2 + 0.01) < p.max.z));
    cast(kit, w, top - a.y, d, [x, a.y, z], { tint: '#bfbbb1', rnd, free: a.y ? [0, 0, 0, 0] : free, from: [x - at[0], z - at[1]] });
  }
  kit.within([at[0], 0, at[1]], turn, () => {
    for (const t of [0, PI]) { kit.within([0, 0, 0], t, () => worn(kit, rnd, 2 * W, tall, D + CORE.thick / 2, { keep: [[-DOOR / 2 - 1, 0, DOOR / 2 + 0.45, 2.7], [DOOR / 2 + 0.4, 0.75, DOOR / 2 + 1.86, 2.7]] })); kit.within([0, 0, 0], t + PI / 2, () => worn(kit, rnd, 2 * D, tall, W, { keep: [-2.05, 2.05].map(v => [v - 1.12, 0.46, v + 1.12, 3.44]) })); }
    for (const s of [-1, 1]) for (const v of [-2.05, 2.05]) paste(2.2, [s * (W + 0.003), 1.95, v], [0, s * PI / 2, 0]);   // the long sides without doors, beside the pipes that go up their middle (lines.js)
    for (const [i, t] of [0, PI].entries()) kit.within([0, 0, 0], t, () => {
      // Its stairs go on through the ceiling and are shut with what was at hand
      const front = D - CORE.thick / 2, own = dice(plan.seed % 9973 + 31 * i + 3);
      kit.box('concrete', 2 * W - 0.6, 0.006, D - 0.1, [0, 0, D / 2], { tint: '#3a3935', edge: 0 });
      coreStairs(kit, { side: plan.doors[i].side, front, rnd: own, block: ['cement', 'closed'][(plan.seed + i) % 2] });
      for (const s of [-1, 1]) kit.box('iron', 0.07, 2.3, 0.34, [s * (DOOR / 2 - 0.02), 0, D], { tint: '#5a5f61' }); kit.box('iron', DOOR, 0.07, 0.34, [0, 2.26, D], { tint: '#5a5f61' });
      sign(kit, 0.55, 'stairs', [-DOOR / 2 - 0.55, 1.75, D + 0.152]);
      paste(1.4, [DOOR / 2 + 1.13, 1.72, D + 0.153], [0, 0, 0.015 - 0.03 * i]);
      const u = rnd.of(1.3, wing + 0.6); kit.put('grime', mark(new THREE.PlaneGeometry(1.4, 2.4), 'run'), [u, 2.9, D + 0.154], { uv: 'own' });
      if (rnd() < 0.7) kit.put('blood', mark(new THREE.PlaneGeometry(0.24, 0.24), 'hand'), [DOOR / 2 + 0.2, 1.2, D + 0.155], { uv: 'own', turn: [0, 0, rnd.of(-0.5, 0.5)] });
    });
  });
}
// A hole that somebody covered with a net and a few boards. The net is torn, there they come through
function hole(kit, { at: [x, z], size: s }, rnd) {
  const pit = new THREE.PlaneGeometry(s, s).rotateX(-PI / 2), { position: p, uv } = pit.attributes;
  for (let i = 0; i < 4; i++) uv.setXY(i, p.getX(i), p.getZ(i));
  kit.put('pit', pit, [x, 0.005, z], { uv: 'own' });
  kit.put('net', new THREE.PlaneGeometry(s, s).rotateX(-PI / 2), [x, 0.02, z]);
  for (const t of [0, PI / 2, PI, -PI / 2]) kit.within([x, 0, z], t, () => { kit.box('ply', s + 0.24, 0.12, 0.12, [0, 0, s / 2 + 0.06], { tint: shade(rnd, '#a58c62'), edge: 0.006, uv: 'grain' }); for (let i = 0; i < 7; i++) cyl(kit, 'rust', 0.01, rnd.of(0.15, 0.35), [(i - 3) * 0.36, 0.0, s / 2 - 0.1], { lie: 'z', seg: 5 }); });
  for (const u of [-0.95, 0.88]) kit.box('ply', 0.3, 0.035, s + 0.5, [x + u, 0.1, z], { tint: shade(rnd, '#b39a6c'), edge: 0.004, turn: rnd.of(-0.08, 0.08), uv: 'grain' });
  kit.put('blood', mark(new THREE.PlaneGeometry(1.6, 0.8).rotateX(-PI / 2), 'wiped'), [x + 0.2, 0.0065, z + s / 2 + 0.7], { uv: 'own', turn: PI / 2 });
}
// Pipes of the railing with a board at the feet and signs. Where they climb over, it is bent and the scaffolding reaches up to it
function railing(kit, edges, rnd) {
  const iron = { tint: '#c9a227' };
  for (const [turn, line, from, to] of [[0, Z0, X0, X1], [PI / 2, X0, Z0, SOUTH], [-PI / 2, X1, Z0, SOUTH]]) {
    const here = edges.filter(e => e.turn === turn).map(e => turn ? e.at[1] : e.at[0]).sort((a, b) => a - b), at = (u, y, out = 0.06) => turn ? [line - Math.sign(turn) * out, y, u] : [u, y, line - out], along = turn ? 'z' : 'x';
    let a = from;
    for (const b of [...here.map(u => u - 1.25), to]) {
      const n = max(1, Math.round((b - a) / 2.1));
      for (let i = 0; i <= n; i++) kit.box('painted', 0.05, RAIL + 0.1, 0.05, at(a + (b - a) * i / n, 0), iron);
      for (const y of [0.52, RAIL + 0.08]) cyl(kit, 'painted', 0.024, b - a, at((a + b) / 2, y), { lie: along, seg: 9, ...iron });
      kit.box('ply', turn ? 0.03 : b - a, 0.16, turn ? b - a : 0.03, at((a + b) / 2, 0), { tint: '#a58c62', edge: 0, uv: 'grain' });
      kit.put('net', new THREE.PlaneGeometry(b - a, RAIL - 0.12), at((a + b) / 2, 0.58, 0.075), { turn });
      if (b - a > 4) sign(kit, 0.46, rnd.pick(['edge', 'edge', 'hats', 'gap']), at(a + (b - a) * rnd.of(0.3, 0.7), 0.76, 0.028), turn);
      a = b + 2.5;
    }
    for (const u of here) { const [x, , z] = at(u, 0); kit.within([x, 0, z], turn, () => { cyl(kit, 'painted', 0.024, 1.3, [-0.7, 0.62, 0.12], { lie: 'x', seg: 9, turn: [0, -0.3, -0.5], ...iron }); cyl(kit, 'painted', 0.024, 0.9, [0.85, 0.3, 0.16], { lie: 'x', seg: 9, turn: [0, 0.4, 0.7], ...iron }); kit.put('blood', mark(new THREE.PlaneGeometry(1.8, 1.1).rotateX(-PI / 2), 'wiped'), [0, 0.0062, 1], { uv: 'own', turn: PI / 2 }); }); }
  }
  // The scaffolding they climb up on
  kit.within([0, 0, 0], 0, () => ledges(kit, { broken: edges.map(({ at: [x, z], turn }) => ({ at: [x - 0.18 * sin(turn), z - 0.18 * cos(turn)], turn })) }));
  for (const { at: [x, z], turn } of edges) kit.within([x - 0.18 * sin(turn), 0, z - 0.18 * cos(turn)], turn, () => {
    const o = { tint: '#8d9598', far: true, seg: 6 };
    for (const u of [-1.72, 1.72]) for (const v of [-0.25, -1.22]) cyl(kit, 'iron', 0.03, 22, [u, -10, v], o);
    for (let i = 1; i < 6; i++) { kit.box('ply', 3.4, 0.05, 1, [0, -i * STOREY / 2, -0.72], { tint: '#8a7a5c', far: true, edge: 0 }); cyl(kit, 'iron', 0.026, 3.44, [0, 1 - i * STOREY / 2, -1.22], { ...o, lie: 'x' }); }
  });
}
// Small things lie about where nobody runs: at the feet of columns, walls and whatever stands there. And what hangs at the edge or stands outside of it
function litter(kit, plan, { high }, rnd) {
  const { core, edges, holes, items } = plan, r = POSTS.wide / 2, off = ([a, b, c, d], x, z, gap) => x < a - gap || x > c + gap || z < b - gap || z > d + gap, spots = [], names = Object.keys(LITTER);
  const free = (x, z) => x > X0 + 0.7 && x < X1 - 0.7 && z > Z0 + 0.7 && z < SOUTH - 0.9 && !(abs(x) < 2.4 && z > 11) && off(core.rect, x, z, 0.25) && items.every(it => off(it.rect, x, z, 0.22)) && holes.every(({ at: [a, b], size: s }) => off([a - s / 2, b - s / 2, a + s / 2, b + s / 2], x, z, 0.5)) && [...edges, ...plan.doors].every(({ at }) => Math.hypot(at[0] - x, at[1] - z) > 2) && spots.every(o => Math.hypot(o[0] - x, o[1] - z) > 1.7);
  const by = ([a, b, c, d], out) => { for (const [x, z, turn] of [[a + (c - a) * rnd.of(0.15, 0.85), b - out, PI], [a + (c - a) * rnd.of(0.15, 0.85), d + out, 0], [a - out, b + (d - b) * rnd.of(0.15, 0.85), -PI / 2], [c + out, b + (d - b) * rnd.of(0.15, 0.85), PI / 2]]) if (rnd() < 0.55 && free(x, z)) spots.push([x, z, turn]); };
  for (const x of POSTS.x) for (const z of POSTS.z) by([x - r, z - r, x + r, z + r], 0.42);
  for (const it of items) by(it.rect, 0.42);
  for (let i = 0; i < 14; i++) { const s = rnd() < 0.5 ? -1 : 1, z = rnd.of(Z0 + 1, SOUTH - 1.5), side = s * (X1 - 0.9); if (free(side, z)) spots.push([side, z, -s * PI / 2]); const x = rnd.of(X0 + 1, X1 - 1); if (free(x, Z0 + 0.9)) spots.push([x, Z0 + 0.9, 0]); }
  let bag = [];
  for (const [x, z, turn] of spots.slice(0, 84)) { if (!bag.length) bag = names.map(n => [rnd(), n]).sort((a, b) => a[0] - b[0]).map(q => q[1]); kit.within([x, 0, z], turn + rnd.of(-0.35, 0.35), () => LITTER[bag.pop()](kit, rnd)); }
  // Ladders lean on what is high enough, on the shaft only where it has no doors
  for (const it of items.filter(it => ['container', 'cabin', 'shaft'].includes(it.id))) { const [a, b, c, d] = it.rect, across = it.id === 'shaft' ? abs(cos(it.turn)) > 0.5 : null; for (const [x, z, turn] of [[(a + c) / 2 + 1, d, 0], [(a + c) / 2 - 1, b, PI], [c, (b + d) / 2, PI / 2], [a, (b + d) / 2, -PI / 2]]) if ((across === null || across === abs(sin(turn)) > 0.5) && free(x + 0.62 * sin(turn), z + 0.62 * cos(turn))) { kit.within([x, 0, z], turn, () => ladder(kit, 2.7)); break; } }
  // Foil against the wind on one or two bays, a platform for loads and a chute for rubble outside
  const sides = [[0, Z0, BAYS.x], [PI / 2, X0, BAYS.z], [-PI / 2, X1, BAYS.z]], bays = sides.flatMap(([turn, line, along]) => along.map(u => ({ turn, line, u }))).filter(o => edges.every(e => e.turn !== o.turn || abs((o.turn ? e.at[1] : e.at[0]) - o.u) > 3.4)).map(o => [rnd(), o]).sort((a, b) => a[0] - b[0]).map(q => q[1]), at = ({ turn, line, u }, fn) => kit.within(turn ? [line, 0, u] : [u, 0, line], turn, fn);
  const put = [o => { kit.box('iron', 3.6, 0.14, 2.3, [0, -0.15, -1.55], { tint: '#6d7578', far: true }); for (const s of [-1, 1]) { bar(kit, 'painted', [s * 1.7, 0, -2.65], [s * 1.7, 3.4, -0.35], 0.025, { tint: '#c9a227', far: true }); for (const y of [0.5, 1]) kit.box('painted', 0.04, 0.05, 2.2, [s * 1.76, y, -1.55], { tint: '#c9a227', far: true, edge: 0 }); } for (const y of [0.5, 1]) kit.box('painted', 3.56, 0.05, 0.04, [0, y, -2.66], { tint: '#c9a227', far: true, edge: 0 }); kit.within([-0.7, 0, -1.6], 0.1, () => DRAW.bags(kit, rnd, {})); kit.within([0.95, 0, -1.5], 0.3, () => LITTER.barrow(kit, rnd)); },
    o => { for (let i = 0; i < 22; i++) cyl(kit, 'plastic', 0.24, 1.1, [0, 0.5 - i, -0.75], { r2: 0.34, seg: 14, tint: i % 2 ? '#c08a1c' : '#cf9a26', far: true }); kit.box('painted', 0.9, 0.5, 0.05, [0, 0.95, -0.45], { tint: '#c08a1c', turn: [-0.6, 0, 0], far: true }); for (const s of [-1, 1]) bar(kit, 'iron', [s * 0.45, 0, -0.2], [s * 0.3, 1.1, -0.75], 0.02, { tint: '#8d9598', far: true }); }];
  for (const fn of put) { const o = bays.shift(); if (o) at(o, () => fn(o)); }
  if (high < 6) for (const o of bays.slice(0, 4)) at(o, () => foil(kit, rnd, { top: min(high - 0.44, 4.2), turn: o.turn }));
}
// The floors below, seen by who looks down over the edge
function below(kit) {
  const w = X1 - X0 + 2 * LIP, d = SOUTH - Z0 + LIP, z = (Z0 - LIP + SOUTH) / 2;
  kit.box('gloom', w - 3, 78, d - 3, [0, -78.4, z], { edge: 0, far: true });
  for (let i = 1; i < 18; i++) kit.box('concrete', w, 0.3, d, [0, -i * STOREY - 0.28, z], { tint: '#6f6c66', edge: 0, far: true });
  for (const [x, v] of [...[X0, ...BAYS.x, X1].map(x => [x, Z0]), ...[X0, X1].flatMap(x => BAYS.z.map(v => [x, v]))]) kit.box('concrete', 0.5, 64, 0.5, [x, -64.3, v], { tint: '#6f6c66', edge: 0, far: true });
}
// A crane beside the house that still holds a load over it
function crane(kit) {
  const side = (w, h, at, turn, tint = '#b3861c') => { const g = new THREE.PlaneGeometry(w, h), { uv } = g.attributes, long = max(w, h) / min(w, h); for (let i = 0; i < 4; i++) uv.setXY(i, w > h ? uv.getY(i) : uv.getX(i), (w > h ? uv.getX(i) : uv.getY(i)) * Math.round(long)); kit.put('lattice', g, at, { uv: 'own', far: true, turn, tint }); };
  kit.within([32, 0, -26], 0.5, () => {
    for (const [x, z, t] of [[0, 0.8, 0], [0, -0.8, 0], [0.8, 0, PI / 2], [-0.8, 0, PI / 2]]) side(1.6, 88, [x, -26, z], t);
    kit.box('painted', 2, 2.2, 2, [0, 17, 1.6], { tint: '#d6d2c4', far: true }); kit.box('dark', 1.7, 1, 0.02, [0, 17.9, 2.61], { far: true, edge: 0 });
    for (const s of [-1, 1]) side(46, 1.4, [-14, 18.9, s * 0.6], 0); kit.box('painted', 46, 0.1, 1.2, [-14, 18.2, 0], { tint: '#b3861c', far: true, edge: 0 });
    side(1.4, 7, [0, 21.6, 0], 0); for (const [x0, y0, x1] of [[0, 25, -30], [0, 25, 8]]) { const long = Math.hypot(x1 - x0, y0 - 19.6); cyl(kit, 'iron', 0.05, long, [(x0 + x1) / 2, (y0 + 19.6) / 2, 0], { lie: 'x', seg: 5, far: true, turn: [0, 0, x1 < 0 ? Math.atan2(y0 - 19.6, 30) : -Math.atan2(y0 - 19.6, 8)] }); }
    kit.box('concrete', 3, 2.4, 1.6, [7.4, 16.2, 0], { tint: '#7d7a72', far: true });
    for (const s of [-1, 1]) cyl(kit, 'iron', 0.03, 7, [-20 + s * 0.2, 14.7, 0], { seg: 4, far: true }); kit.box('painted', 6, 0.4, 0.3, [-20, 10.8, 0], { tint: '#7d3423', far: true, edge: 0 });
    kit.put('warn', new THREE.SphereGeometry(0.22, 10, 8), [0, 25.3, 0], { uv: 'own', far: true }); for (const x of [-37, 9]) kit.put('warn', new THREE.SphereGeometry(0.16, 10, 8), [x, 19.8, 0], { uv: 'own', far: true });
  });
}
// The merchant between two floors has made his shop from dry walls right before the hoist
function shop(kit, plan, rnd) {
  const [x0, z0, x1, z1] = plan.box, H = 3.4, o = { tint: '#b9b8a8', edge: 0 };
  for (const [w, d, x, z] of [[0.24, z1 - z0, x0, (z0 + z1) / 2], [0.24, z1 - z0, x1, (z0 + z1) / 2], [x1 - x0 + 0.24, 0.24, 0, z0]]) { kit.block('plaster', w, H, d, [x, 0, z], 'concrete', o); kit.box('trim', w + 0.02, 0.1, d + 0.02, [x, 0, z], { tint: '#3c4542', edge: 0 }); }
  kit.block('ply', x1 - x0 + 0.24, 0.08, z1 - z0 + 0.1, [0, H, (z0 + z1) / 2], 'wood', { tint: '#a08a62', edge: 0, uv: 'grain' }); for (let z = z0 + 1; z < z1; z += 1.4) kit.box('ply', x1 - x0, 0.14, 0.09, [0, H - 0.14, z], { tint: '#8a7350', edge: 0, uv: 'grain' });
  for (const { at: [x, z], power } of plan.lit) if (power) { kit.box('iron', 1.3, 0.05, 0.16, [x, H - 0.4, z], { tint: '#3a4042' }); kit.box('flood', 1.2, 0.02, 0.07, [x, H - 0.42, z], { edge: 0, uv: 'own' }); for (const s of [-0.6, 0.6]) cyl(kit, 'iron', 0.006, 0.4, [x + s, H - 0.2, z], { seg: 4 }); }
  for (const it of plan.items) kit.within([it.at[0], 0, it.at[1]], it.turn, () => LENDS[it.id](kit, rnd, 'shop'));
}
