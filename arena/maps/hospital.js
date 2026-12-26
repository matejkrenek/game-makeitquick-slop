// Map of the zombie mode: an abandoned hospital, inside. Every floor is another one: plan.js draws up its rooms and corridors from a number, here they are built. things of the rooms are in hospital-things.js, materials in hospital-surfaces.js
// The moon shines in through the windows, elsewhere old lamps are dying. They come from the ends of the corridors and from dark rooms, and climb in through broken windows. The lift takes the player to the next floor
import * as THREE from 'three';
import { createAfar, createLamps, createMotes, createRooms, pace } from 'engine';
import { createKit, dice, lamp, sunlight } from '../../duel/maps/large/kit.js';
import { frame, wall } from '../../duel/maps/large/build.js';
import { clock, radiator } from './hospital-fittings.js';
import { LIE, page } from './hospital-floor.js';
import { lightOf } from './hospital-light.js';
import { SIDE, WRITTEN, createMaterials, mark, writing } from './hospital-surfaces.js';
import { signBoard } from './hospital-signs.js';
import { MORE } from './hospital-rooms.js';
import { HANG, TALL, dress } from './hospital-walls.js';
import { DRAW, bag } from './hospital-things.js';
import { createGateDoors, hallLift, stairs } from './gates.js';
import { cabin, createDoors, liftMaterials } from './lift.js';
import { HIGH, LAMPS, LIFT, METAL, ROOMS, SOUTH, T, areaOf, middle, placeOf, planFloor } from './plan.js';
import { MOON, createOutside, outsideMaterials } from './outside.js';
import { doorGate, flicker, pipe, pulse, roomOf, signals, windowGate } from './things.js';
import { brokenWindow, wholeWindow, windowMaterials } from './windows.js';

const THINGS = { ...DRAW, ...MORE };
const TILE = 1.35, { PI, sin, cos, abs, min, max, floor } = Math, NEAR = T / 2 + 0.02;
// What makes one floor different from another at the first sight: tiles in corridors, in rooms and in the foyer, light in corridors and in rooms, the dimmest light everywhere
const THEMES = [
  { tiles: ['#7fa394', '#8aa5b0', '#a9a48c'], hall: '#d5f0e2', rooms: ['#d9f4ff', '#c8f5d8', '#ffd9a0', '#ffcf96'], sky: '#a9c0c8' },
  { tiles: ['#8aa5b0', '#9fb0b4', '#7d93a8'], hall: '#cfe4ff', rooms: ['#d6ecff', '#bcd8ff', '#e6f2ff', '#ffdcae'], sky: '#9fb6d0' },
  { tiles: ['#b09a72', '#a9a48c', '#8f9a7a'], hall: '#ffdca4', rooms: ['#ffe6bd', '#ffcf96', '#e9ffdc', '#ffd9a0'], sky: '#bdb49a' },
  { tiles: ['#9a7f7a', '#a39a94', '#7f8a88'], hall: '#ffd2c0', rooms: ['#ff9a7a', '#ffe2d0', '#d9f4ff', '#ff7a55'], sky: '#b0a6a6' }
];
const FLOORS = { concrete: { lino: ['#8f8d86', '#85807a'] }, rubber: { lino: ['#a9c2ae', '#a9b9c2', '#b9b3a2', '#c0ad92'] }, tile: { white: ['#ffffff', '#c3dbd3', '#cfd8e2'], check: ['#ffffff', '#e3ddd0'] } };

// The number says which floor it is, `storey` how high in the house. The Maps view and tools look at the first one
// All that may ever stand, hang or lie on a floor, for the Objects view, see duel/maps/found.js. What has a name in hospital-exhibit.js is not asked for
function things(one, kit, rnd) {
  const all = { ...DRAW, ...MORE };
  for (const id in all) one(id, () => all[id](kit, rnd, 'storage'));
  for (const id in HANG) one(id, () => HANG[id][3](kit, rnd, (...list) => rnd.pick(list)));
  for (const id in LIE) one(id, () => LIE[id](kit, rnd));
}

export default (seed = 7, storey = 1) => {
  const plan = planFloor(seed), { box, zones, gates: doors, broken, show, start } = plan, gates = [...doors.map(doorGate), ...broken.map(windowGate)], rect = ([a, b, c, d], ground) => ({ ground, min: [a, b], max: [c, d] }), area = areaOf(box);
  const [x, z] = show;
  return {
    things,
    area, start, yaw: 0, gates, air: 21, plan, light: [0, 1.7, middle(zones.find(o => o.kind === 'foyer').rect)[1] + 2.4],
    show: plan.shop ? { at: [x, z], yaw: 0, eye: [x - 0.9, 1.5, z + 1.4], look: [x - 0.4, 1.35, z - 3], fov: 46 } : { at: [x, z], yaw: -PI / 2, eye: [x - 3.1, 1.35, z - 0.25], look: [x, 1.1, z], fov: 46 },
    room: 'hall', ground: 'tile',
    floors: [...zones.filter(o => ROOMS[o.type]?.ground === 'rubber').map(o => rect(o.rect, 'rubber')), ...zones.filter(o => ROOMS[o.type]?.ground === 'concrete').map(o => rect(o.rect, 'concrete')), ...doors.map(roomOf).map(r => rect(r, 'concrete')), rect([-LIFT.wide / 2, SOUTH - T / 2, LIFT.wide / 2, SOUTH + T / 2 + LIFT.deep], 'metal')],
    look: { exposure: 1.3, bloom: 0.12, aoReach: [0.55, 0.02], air: { beams: 0.16, lamps: 0.4, thick: 0.004, reach: 26, tint: '#dcf0ea' } },
    surfaces: () => ({ ...createMaterials(), ...outsideMaterials(), ...windowMaterials(), ...liftMaterials() }), build: (stage, base, m) => build(stage, base, m, plan, gates, storey)
  };
};

// Who sees into which room, the lift is one of them. What the doors at the gates are in belongs to no room
function roomsOf({ zones, edges }) {
  const w = LIFT.wide / 2, lift = zones.length, holes = edges.flatMap(({ turn, z, low, high, open, from, to, holes }) => open ? [{ turn, z, low, high, from, to }] : holes.filter(h => h.kind !== 'gate').map(h => ({ turn, z, low, high: h.kind === 'lift' ? lift : high, from: h.at - h.w / 2, to: h.at + h.w / 2 })));
  return createRooms([...zones.map(o => o.rect), [-w, SOUTH, w, SOUTH + T / 2 + LIFT.deep]], holes, { thick: T });
}

async function build(stage, base, shared, plan, gates, storey) {
  const rest = pace(), { scene } = stage, { zones, items } = plan, theme = THEMES[plan.theme], bulbs = bulbsOf(plan, theme);
  // Materials that know the lamps of this floor and what stands in their way
  const lamps = createLamps(scene, { around: { ...await lightOf(plan, bulbs.map(o => ({ ...o, power: o.power * (o.alarm ? 0.3 : 1), color: new THREE.Color(o.color).toArray() })), rest), own: 0.4 } }), m = { ...shared };
  for (const name in m) if (!['lawn', 'bark'].includes(name)) m[name] = lamps.on(m[name]);
  const rooms = roomsOf(plan), afar = createAfar(), kit = createKit(stage, m, base, { quiet: ['lino', 'check', 'white', 'blood', 'dried', 'wet', 'grime', 'glow', 'beacon', 'gloom', 'pane', 'shard', 'panel', 'posters', 'posters2', 'shown', 'films', 'goods', 'telly', 'screens', 'flame', 'wares'], rooms, afar }), rnd = dice(plan.seed % 99991 + 17);
  kit.ground(56, 56, 'tile');
  for (const o of zones) {
    const [x0, z0, x1, z1] = o.rect, look = ROOMS[o.type]?.look ?? 'check', { ground } = ROOMS[o.type] ?? { ground: 'tile' };
    kit.put(look, new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-PI / 2), [(x0 + x1) / 2, 0, (z0 + z1) / 2], { tint: rnd.pick(FLOORS[ground][look]) });
  }
  walls(kit, plan, theme, rnd);
  await rest();
  ceiling(kit, plan, rnd);
  let letter = 0;
  for (const [i, d] of plan.gates.entries()) { kit.within([d.at[0], 0, d.at[1]], d.turn, () => d.hall ? hallLift(kit, d, rnd, 'BCD'[letter++ % 3]) : stairs(kit, d, dice(plan.seed % 9973 + 31 * i + 3), plan.seed + i)); await rest(); }
  await rest();
  for (const it of items) { kit.within([it.at[0], 0, it.at[1]], it.turn, () => THINGS[it.id](kit, rnd, zones[it.zone].type)); await rest(); }
  cabin(kit);
  const written = traces(kit, plan, rnd);
  await rest();
  const rails = dress(kit, plan, dice(plan.seed % 9973 + 5), written);
  await rest();
  ledges(kit, plan);
  const world = plan.shop ? { update() {} } : await createOutside(scene, plan, m, rest, storey, rooms, afar);   // the merchant has no windows
  await rest();
  await kit.finish();
  await rest();
  const doors = createDoors(scene, m, kit), halls = createGateDoors(scene, m, plan.gates), night = new THREE.HemisphereLight(theme.sky, '#74786e', 0.88), light = lights(scene, plan, bulbs, m, lamps, night);
  const moon = sunlight(scene, '#b4cdff', 7, MOON, [23, 20], { high: HIGH });
  scene.add(night);
  rooms.keep(scene); scene.userData.afar = afar;
  scene.environmentIntensity = AROUND;
  scene.fog = new THREE.FogExp2('#0f1716', 0.014);
  const warn = signals(scene, plan.gates.map((d, i) => ({ at: [d.at[0] + (T / 2 + 0.06) * sin(d.turn), d.hall ? 2.95 : 2.72, d.at[1] + (T / 2 + 0.06) * cos(d.turn)], turn: d.turn, shape: new THREE.SphereGeometry(0.085, 14, 8, 0, 2 * PI, 0, PI / 2).rotateX(PI / 2), gate: gates[i] })));
  const motes = createMotes(scene, { sun: moon, lamps: [light.middle], count: 700, box: [13, 3, 13], size: 0.0055, color: [0.8, 0.9, 1], dim: 0.05, drift: [0.015, -0.008, 0.01] });
  return {
    surround(gun) { kit.surround(gun); doors.surround(gun); for (const o of halls.leaves) gun.target(o, 'metal', { still: false }); }, lift: doors, halls, rooms, metal: [...items.filter(it => METAL[it.id]).map(it => footprint(it)), ...rails], number: m.number, beacons: plan.lit.map(o => new THREE.Vector3(...beaconAt(o))),
    // An alarm, see arena/alarm.js. seen = the scene this floor is shown in, which has the light from everywhere for itself
    mood(now, seen = scene) { light.mood(now, seen); },
    // who = where all are who walk there, the doors at the ends of corridors open for them
    update(dt, stage, who, say) { motes.update(dt); warn.update(dt); light.update(dt); world.update(dt); halls.update(dt, who, say); }
  };
}

// The box around a thing that is of metal, for shocks
const footprint = ({ id, rect: [x0, z0, x1, z1] }) => ({ min: new THREE.Vector3(x0, 0, z0), max: new THREE.Vector3(x1, METAL[id], z1) });

// ---- Light. Always the same number of lamps, see LAMPS in plan.js
function bulbsOf(plan, theme) {
  const { zones } = plan, list = plan.lit.map((o, i) => {
    const { type } = zones[o.zone], color = type === 'corridor' ? theme.hall : type === 'surgery' ? '#d9f4ff' : type === 'foyer' ? '#e3f5ea' : type === 'shop' ? '#ffd9a0' : theme.rooms[i % theme.rooms.length];
    return { at: o.at, y: type === 'surgery' ? 2.1 : HIGH - 0.12, color, power: o.power * (type === 'corridor' ? 1.2 : 1.55), far: o.far + 1, bad: o.bad, foyer: type === 'foyer' };
  });
  while (list.length < LAMPS - 3) list.push({ at: plan.start, y: 2, color: '#000000', power: 0, far: 0.2 });   // a small floor has less of them, but the number may not change: it would make every shader again
  // Whoever comes from two of the gates is seen as a shadow before a red light first
  for (const d of plan.gates.slice(0, 2)) list.push({ at: [d.at[0] + 0.45 * sin(d.turn), d.at[1] + 0.45 * cos(d.turn)], y: 2.72, color: '#ff2a16', power: 13, far: 7, alarm: true });
  while (list.length < LAMPS - 1) list.push({ at: plan.start, y: 2, color: '#000000', power: 0, far: 0.2, alarm: true });
  return list;
}
// In an alarm the lamps themselves turn red, so no light more is needed and no shader is made again
const AROUND = 0.42, TUBE = [9, 11, 10], RED = new THREE.Color('#ff1408'), REDDER = 0.8, LEFT = [0.19, 0.22, 0.27], BACK = [0.62, 0.05, 0.035], DIM = 0.3;   // light from everywhere, light of a tube, share of the light of a lamp that the red one has, light in the dark that is left of what bounced, what a red flash adds to it, share of the light from everywhere that is left
function lights(scene, plan, bulbs, m, lamps, night) {
  const tubes = [m.tube, m.tube1, m.tube2];
  for (const t of tubes) t.color.setRGB(...TUBE);   // the floor before may have left them dark
  m.beacon.color.setRGB(...BEACON);
  const all = bulbs.map(o => lamps.add(lamp(scene, new THREE.Vector3(o.at[0], o.y, o.at[1]), o.color, o.power, o.far), { hangs: !o.alarm })), of = test => all.filter((_, i) => test(bulbs[i]));
  const run = [...of(o => o.bad).map((l, i) => flicker([l], { seed: 1 + 4 * i, glow: m['tube' + (i + 1)] })), pulse(of(o => o.alarm))];
  const full = all.map(l => l.intensity), colors = all.map(l => l.color.clone()), whole = night.intensity;
  let power = 1, red = 0, changed = false, seen = scene;
  function shine() {
    all.forEach((l, i) => {
      const own = l.intensity * power, more = full[i] * REDDER * red;
      l.intensity = own + more;
      if (l.intensity) l.color.copy(colors[i]).lerp(RED, more / l.intensity);
    });
    for (const t of tubes) t.color.multiplyScalar(power);
    m.beacon.color.setRGB(BEACON[0] + 7 * red, BEACON[1] + 0.25 * red, BEACON[2] + 0.12 * red);
    const [r, g, b] = LEFT.map((v, i) => power + (1 - power) * v + BACK[i] * red), k = power + (1 - power) * DIM;
    lamps.bounced.setRGB(r, g, b); night.intensity = whole * k; seen.environmentIntensity = AROUND * k;
  }
  return {
    middle: of(o => o.foyer)[0] ?? all[0],
    mood(now, where) { changed ||= now.power !== power || now.red !== red; ({ power, red } = now); seen = where; },
    update(dt) {
      const alarm = changed || power < 1 || red > 0;
      if (alarm) { all.forEach((l, i) => { l.intensity = full[i]; }); m.tube.color.setRGB(...TUBE); }
      for (const f of run) f(dt);
      if (alarm) shine();
      changed = false;
    }
  };
}

// ---- Building ----
function walls(kit, { edges, zones }, theme, rnd) {
  const tintOf = i => i < 0 ? null : ROOMS[zones[i].type]?.tiles ?? theme.tiles[zones[i].kind === 'corridor' ? 0 : zones[i].kind === 'foyer' ? 2 : 1], posts = new Map();
  for (const e of edges) {
    if (e.open) continue;
    const { turn, z } = e, faces = [tintOf(e.low), tintOf(e.high)], at = (u, y, off) => turn ? [z + off, y, u] : [u, y, z + off], size = (w, h, d) => turn ? [d, h, w] : [w, h, d];
    for (const u of [e.from, e.to]) { const p = placeOf(e, u), key = p.map(v => v.toFixed(2)).join(); posts.set(key, [p, posts.get(key)?.[1] ?? faces.find(Boolean)]); }
    // Plaster with tiles up to TILE on both sides, nothing on the side nobody sees
    const skin = (a, b, y0, y1) => {
      kit.box('plaster', ...size(b - a, y1 - y0, T - 0.03), at((a + b) / 2, y0, 0), { edge: 0, tint: '#b7c0b4' });
      for (const [s, tint] of [[-1, faces[0]], [1, faces[1]]]) {
        if (!tint) continue;
        const lay = (name, v0, v1, deep, tint) => { const lo = max(v0, y0), hi = min(v1, y1); if (hi - lo > 0.01) kit.box(name, ...size(b - a, hi - lo, 0.03 + deep), at((a + b) / 2, lo, s * (T / 2 - 0.015)), { edge: 0, tint }); };
        lay('tiles', 0.1, TILE, 0, tint); lay('trim', 0, 0.1, 0.012, '#3c4542'); lay('trim', TILE, TILE + 0.05, 0.012, '#56655f'); lay('plaster', TILE + 0.05, HIGH, -0.006, '#c3cbbd');
      }
    };
    wall(kit, 'plaster', { x0: e.from + T / 2, x1: e.to - T / 2, z, high: HIGH, thick: T, holes: e.holes, turn, surface: 'concrete', skin });
    for (const h of e.holes) {
      frame(kit, 'steel', { ...h, z, thick: T, turn, wide: 0.09, out: 0.025, tint: h.y0 ? '#8f9690' : h.kind === 'lift' ? '#a9b3b0' : '#7d8d88', hit: 'metal' });
      if (h.kind === 'door') sign(kit, e, h, zones, rnd);
      if (!h.y0) continue;
      kit.solid(...size(h.w, h.y1 - h.y0, T), at(h.at, h.y0, 0), 'metal', { shot: false });
      const into = e.low < 0 ? 1 : -1, [x, z0] = placeOf(e, h.at);
      kit.within([x, h.y0, z0], turn ? into * PI / 2 : into > 0 ? 0 : PI, () => (h.broken ? brokenWindow : wholeWindow)(kit, h, rnd));
    }
  }
  // Another coat outside, over all joints and corners: without it the moon shines in through them as thin white lines
  for (const e of edges) if (e.low < 0 || e.high < 0) {
    const out = (e.low < 0 ? -1 : 1) * (T / 2 + 0.06), coat = (a, b, y0, y1) => { if (b - a > 0.01 && y1 > y0) kit.box('dark', ...(e.turn ? [0.12, y1 - y0, b - a] : [b - a, y1 - y0, 0.12]), e.turn ? [e.z + out, y0, (a + b) / 2] : [(a + b) / 2, y0, e.z + out], { edge: 0 }); };
    let from = e.from - 0.18;
    for (const h of [...e.holes].sort((a, b) => a.at - b.at)) { coat(from, h.at - h.w / 2, -0.4, HIGH + 0.4); coat(h.at - h.w / 2, h.at + h.w / 2, h.y1, HIGH + 0.4); if (h.y0) coat(h.at - h.w / 2, h.at + h.w / 2, -0.4, h.y0); from = h.at + h.w / 2; }
    coat(from, e.to + 0.18, -0.4, HIGH + 0.4);
  }
  // Where walls meet, and where one ends
  for (const [[x, z], tint] of posts.values()) {
    kit.box('tiles', T, TILE - 0.1, T, [x, 0.1, z], { edge: 0, tint }); kit.box('trim', T + 0.024, 0.1, T + 0.024, [x, 0, z], { edge: 0, tint: '#3c4542' }); kit.box('trim', T + 0.024, 0.05, T + 0.024, [x, TILE, z], { edge: 0, tint: '#56655f' }); kit.box('plaster', T - 0.012, HIGH - TILE - 0.05, T - 0.012, [x, TILE + 0.05, z], { edge: 0, tint: '#c3cbbd' });
    kit.solid(T, HIGH, T, [x, 0, z], 'concrete');
  }
}
// What is behind a door is written over it, for who stands in the corridor. The foyer is where the lift is
function sign(kit, e, h, zones, rnd) {
  const inCorridor = [e.low, e.high].findIndex(i => zones[i].kind === 'corridor');
  if (inCorridor < 0) return;
  const { type } = zones[inCorridor ? e.low : e.high], word = type === 'foyer' ? 'LIFT' : ROOMS[type].name, s = inCorridor ? 1 : -1, [x, z] = placeOf(e, h.at), turn = e.turn ? s * PI / 2 : s > 0 ? 0 : PI;
  kit.within([x, h.y1 + 0.16, z], turn, () => plate(kit, word, rnd));
}
export const plate = (kit, word, rnd) => kit.within([0, 0.12, T / 2], 0, () => signBoard(kit, rnd, { word, w: 1.24, h: 0.24, red: word === 'LIFT', end: word === 'LIFT' ? 'down' : 'number' }));
export const hangingPanel = (kit, x, z) => kit.put('panels', new THREE.BoxGeometry(0.58, 0.02, 0.58), [x + 0.05, HIGH - 0.26, z], { turn: [0, 0, 1.15], tint: '#a9ab9e' });
export const hangingWire = (kit, x, z) => kit.put('rubber', pipe([[x, HIGH, z], [x + 0.1, HIGH - 0.4, z + 0.04], [x + 0.02, HIGH - 0.75, z + 0.1], [x + 0.16, HIGH - 0.95, z]], 0.011, 5), [0, 0, 0], { tint: '#1a1c1e' });
// The red light of the alarm beside a lamp, dark most of the time
const BEACON = [0.16, 0.012, 0.008], beaconAt = o => [o.at[0] + (o.along ? 0 : 0.34), HIGH - 0.1, o.at[1] + (o.along ? 0.34 : 0)];
function beacon(kit, o) {
  const [x, y, z] = beaconAt(o);
  kit.put('steel', new THREE.CylinderGeometry(0.085, 0.095, 0.04, 20), [x, HIGH - 0.02, z], { tint: '#6d7370' });
  kit.put('beacon', new THREE.SphereGeometry(0.065, 18, 10, 0, 2 * PI, PI / 2, PI / 2).scale(1, 1.25, 1), [x, HIGH - 0.04, z], { uv: 'own' });
}
// A lamp, name = the material of its tubes
export function tubes(kit, name) { kit.box('steel', 1.3, 0.05, 0.3, [0, HIGH - 0.05, 0], { tint: '#cfd5cf', edge: 0.01 }); for (const s of [-0.07, 0.07]) kit.box(name, 1.2, 0.025, 0.035, [0, HIGH - 0.076, s], { edge: 0, uv: 'own' }); }
function ceiling(kit, { box: [x0, z0, x1, z1], edges, zones, lit, off, shop }, rnd) {
  const w = x1 - x0, d = z1 - z0, x = (x0 + x1) / 2, z = (z0 + z1) / 2;
  kit.box('panels', w + T, 0.12, d + T, [x, HIGH, z], { edge: 0 }); kit.box('dark', w + 1, 0.1, d + 1, [x, HIGH + 0.35, z], { edge: 0 });
  kit.solid(w + 7, 0.4, d + 7, [x, HIGH, z], 'concrete', { shot: false }); kit.solid(w + T, 0.4, d + T, [x, HIGH, z], 'concrete', { walk: false, cases: false });   // people stay under it outside too, bullets fly up the stairs behind the gates
  // Panels that fell down, some hang on a wire
  for (let i = 0; i < (shop ? 5 : 44); i++) {
    const x = floor(rnd.of(x0 + 1, x1 - 1) / 0.6) * 0.6 + 0.3, z = floor(rnd.of(z0 + 1, z1 - 1) / 0.6) * 0.6 + 0.3;
    if (edges.some(e => abs((e.turn ? x : z) - e.z) < 0.6)) continue;
    kit.box('dark', 0.58, 0.01, 0.58, [x, HIGH - 0.008, z], { edge: 0 });
    if (i % 3 === 0) hangingPanel(kit, x, z);
    if (i % 3 === 1) hangingWire(kit, x, z);
  }
  let bad = 0;
  for (const o of [...lit, ...off]) { const name = off.includes(o) ? 'off' : o.bad ? 'tube' + ++bad : 'tube'; kit.within([o.at[0], 0, o.at[1]], o.along ? 0 : PI / 2, () => tubes(kit, name)); }
  for (const o of lit) beacon(kit, o);
  // Pipes along the corridors
  for (const o of zones) if (o.kind === 'corridor' && o.rect[2] - o.rect[0] > o.rect[3] - o.rect[1]) for (const [i, tint] of ['#9aa39c', '#8a4a36'].entries()) kit.put('steel', new THREE.CylinderGeometry(0.05, 0.05, o.rect[2] - o.rect[0] - 0.3, 10).rotateZ(PI / 2), [middle(o.rect)[0], HIGH - 0.14 - i * 0.13, o.rect[1] + 0.25], { tint, hit: 'metal' });
}
// Doors that stay open, dark behind them, and over them the way out that leads nowhere
// ---- What the last people here left behind. All of it is only seen
function traces(kit, { edges, zones, items, seed }, rnd) {
  // Places on walls where a wall is whole for `half` m to both sides
  const spots = half => edges.filter(e => !e.open).flatMap(e => [-1, 1].filter(s => (s < 0 ? e.low : e.high) >= 0).flatMap(s => { const list = []; for (let u = e.from + half + 0.2 + rnd() * 1.4; u < e.to - half - 0.2; u += rnd.of(1.9, 4.2)) if (e.holes.every(h => abs(h.at - u) > h.w / 2 + half + 0.1)) { const [x, z] = placeOf(e, u); list.push({ x: x + (e.turn ? s * NEAR : 0), z: z + (e.turn ? 0 : s * NEAR), turn: e.turn ? s * PI / 2 : s > 0 ? 0 : PI, zone: s < 0 ? e.low : e.high, out: [e.turn ? s : 0, e.turn ? 0 : s] }); } return list; }));
  const on = (name, o, y, w, geo, more = 0, tint) => kit.put(name, geo, [o.x + o.out[0] * more, y, o.z + o.out[1] * more], { uv: 'own', turn: o.turn, tint });
  const flat = (w, h, name) => mark(new THREE.PlaneGeometry(w, h), name);
  // Water ran down from the ceiling, dirt lies along the floor
  for (const o of spots(0.7)) { const k = rnd(); if (k < 0.5) { const w = rnd.of(1.1, 1.5), h = rnd.of(0.9, 2.3); on('grime', o, HIGH - h / 2, w, flat(w, h, k < 0.25 ? 'run' : 'run2')); } else if (k < 0.62) { const h = rnd.of(1.2, 2); on('grime', o, HIGH - h / 2, 0.9, flat(0.9, h, 'pipe')); } if (rnd() < 0.55) { const w = rnd.of(1.1, 1.5); on('grime', o, rnd.of(0.25, 0.6), w, flat(w, rnd.of(0.9, 1.3), rnd() < 0.5 ? 'dirt' : 'dirt2')); } }
  // Somebody was hit here, or held on to the wall. A hand is as large as a hand
  for (const o of spots(0.8)) if (rnd() < 0.24) {
    const about = (name, what, w, h, u, y, more, turn = 0) => kit.put(name, flat(w, h, what).rotateZ(turn), [o.x + o.out[0] * more + o.out[1] * u, y, o.z + o.out[1] * more - o.out[0] * u], { uv: 'own', turn: o.turn });
    if (rnd() < 0.5) { const s = rnd.of(1, 1.6); about('blood', 'splash', s, s, 0, rnd.of(1.2, 1.6), 0.004, rnd() * 6); about('dried', 'splash', 0.8, 1, rnd.of(-0.2, 0.2), 1, 0.003, rnd() * 6); about('blood', 'wiped', 0.95, 0.5, rnd.of(-0.1, 0.1), 0.62, 0.005, PI / 2); }
    else { const y = rnd.of(1.15, 1.5); for (let i = 0, n = 1 + floor(rnd() * 3); i < n; i++) about(rnd() < 0.5 ? 'blood' : 'dried', 'hand', 0.23, 0.23, -0.35 + i * 0.32 + rnd.of(-0.06, 0.06), y + rnd.of(-0.18, 0.18), 0.004 + i * 0.0005, rnd.of(-0.5, 0.5)); if (rnd() < 0.5) about('dried', 'wiped', 0.7, 0.26, 0.1, y - 0.35, 0.003, PI / 2 + rnd.of(-0.2, 0.2)); }
  }
  // Written with fingers, one of each at most, and nothing high stands before it
  const hidden = o => items.some(it => it.zone === o.zone && (TALL[it.id] ?? 1.1) > 1.15 && [0, 1].every(k => { const at = k ? o.z : o.x, reach = o.out[k] ? 0.7 : 0.75; return it.rect[k] < at + reach && it.rect[k + 2] > at - reach; }));
  const free = spots(0.85).filter(o => !hidden(o)), written = [];
  for (const text of WRITTEN) if (free.length && rnd() < 0.7) { const [o] = free.splice(floor(rnd() * free.length), 1); written.push(o); on('written', o, 2.44 - SIDE / 2, SIDE, writing(text), 0.006); }
  // Clocks that stopped at the same time
  for (const o of spots(0.5).filter((o, i) => i % 19 === 3 && !written.some(w => abs(w.x - o.x) + abs(w.z - o.z) < 1.2)).slice(0, 3)) kit.within([o.x, 0, o.z], o.turn, () => clock(kit));
  for (const e of edges) for (const h of e.holes) if (h.kind === 'window' && !h.broken) {   // radiators
    const s = e.low < 0 ? 1 : -1, [x, z] = placeOf(e, h.at), p = e.turn ? [x + s * (T / 2 + 0.07), z] : [x, z + s * (T / 2 + 0.07)];
    if (!items.some(it => p[0] > it.rect[0] - 0.5 && p[0] < it.rect[2] + 0.5 && p[1] > it.rect[1] - 0.5 && p[1] < it.rect[3] + 0.5)) kit.within([p[0], 0, p[1]], e.turn ? s * PI / 2 : s > 0 ? 0 : PI, () => radiator(kit));
  }
  const lay = (name, x, z, s, i, turn, y, d = s) => kit.put(name, mark(new THREE.PlaneGeometry(s, d).rotateX(-PI / 2), i), [x, y, z], { uv: 'own', turn });
  zones.forEach((o, i) => {
    const [x0, z0, x1, z1] = o.rect, w = x1 - x0, d = z1 - z0, size = w * d, along = o.kind === 'corridor', inside = k => [rnd.of(x0 + k, x1 - k), rnd.of(z0 + k, z1 - k)], open = ([x, z], r) => !items.some(it => it.zone === i && x > it.rect[0] - r && x < it.rect[2] + r && z > it.rect[1] - r && z < it.rect[3] + r);
    for (let k = 0; k < size / 28; k++) lay('grime', ...inside(1.4), rnd.of(1.6, 2.6), k % 2 ? 'dirt' : 'dirt2', rnd() * 6, 0.003);
    for (let k = 0; k < size / 38; k++) { const [x, z] = inside(1.2), turn = rnd() * 6; if (rnd() < 0.5) { const s = rnd.of(0.9, 1.7); lay('blood', x, z, s, 'pool', turn, 0.006); if (rnd() < 0.6) lay('dried', x + cos(turn) * s * 0.55, z - sin(turn) * s * 0.55, 1.3, 'wiped', turn, 0.005, 0.5); } else { lay('blood', x, z, rnd.of(1.2, 2), 'splash', turn, 0.006); lay('dried', x + 0.3, z, 1.5, 'splash', turn + 2, 0.005); } }
    // Somebody was dragged along a corridor
    if (along && rnd() < 0.75) { const far = w > d, long = far ? w : d, from = rnd.of(1.5, long * 0.4), to = from + rnd.of(6, long * 0.5); for (let u = from; u < min(to, long - 1.5); u += 1.05) lay('dried', far ? x0 + u : (x0 + x1) / 2 + 0.2 * sin(u * 2), far ? (z0 + z1) / 2 + 0.2 * sin(u * 2) : z0 + u, 1.5, 'wiped', (far ? 0 : PI / 2) + 0.06 * sin(u), 0.0055 + (u % 2 > 1 ? 0.0006 : 0), 0.62); }
    if (rnd() < 0.25) { const [x, z] = inside(1.5); kit.put('wet', new THREE.PlaneGeometry(2.8, 1.8).rotateX(-PI / 2), [x, 0.004, z], { uv: 'own', turn: along && d > w ? PI / 2 : 0 }); }
    for (let k = 0; k < size / 14; k++) { const [x, z] = inside(0.5); page(kit, [x, 0.006 + (k % 5) * 0.001, z], rnd() * 6, rnd); }
    for (let k = 0, n = o.type === 'morgue' ? 3 : rnd() < 0.3 ? 1 : 0; k < n; k++) { const p = inside(1.6); if (open(p, 1.1)) kit.within([p[0], 0, p[1]], rnd() * 6, () => bag(kit, seed % 97 + i + k)); }
  });
  return written;
}
// Under the windows somebody climbs along: a landing of the fire stairs, the rest of them is in outside.js
export function ledges(kit, { broken }) {
  const iron = { tint: '#3a4042', edge: 0, far: true };
  for (const { at: [x, z], turn } of broken) kit.within([x, 0, z], turn, () => {
    for (let i = 0; i < 9; i++) kit.box('steel', 3.4, 0.035, 0.055, [0, -0.06, -0.2 - i * 0.122], iron);
    for (const u of [-1.68, -0.84, 0, 0.84, 1.68]) kit.box('steel', 0.05, 0.06, 1.1, [u, -0.12, -0.68], iron);
    for (const u of [-1.68, 0, 1.68]) kit.box('steel', 0.04, 0.98, 0.04, [u, 0, -1.2], iron);
    for (const y of [0.48, 0.95]) kit.box('steel', 3.4, 0.035, 0.035, [0, y, -1.2], iron);
  });
}
