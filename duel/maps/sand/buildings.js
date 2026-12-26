// Buildings of Desert town: houses to walk through, broken walls with arches, and fronts of houses around the map. The layout is the map's, here is only how they look and what stops people and bullets on them
//   house(kit, rnd, { x: [x0, x1], z: [z0, z1], high, mat, openings: [{ side: 's', at, w, y0, y1, arch }] })     side: s looks to +z, n to -z, e to +x, w to -x. y0 = 0 is a door
//   ruin(kit, rnd, { x0, x1, z, thick, holes, top }), ruinZ(kit, rnd, { z0, z1, x, ... })
//   houseFront(kit, rnd, mat, x0, x1, z, high, { door, windows: [[x, y, w, h]], beams, rug })     its face is at z and looks to +z
// Whatever number of random numbers they use, each takes one of `rnd`, so nothing else on the map changes with them
import * as THREE from 'three';
import { chamfer, dice, upright } from '../large/kit.js';
import { PAINT, THICK, WASH, aged, archStones, band, board, cap, log, mark, net, outline, skirt, slab, wall } from './clay.js';

const { PI, abs, ceil, cos, floor, hypot, max, min, round, sin, sqrt } = Math;
const own = rnd => dice(1 + floor(rnd() * 2e9)), WOOD = ['#c9b8a4', '#b8a48e', '#d8c8b2', '#a8937c'];
const plank = (kit, w, h, d, at, o = {}) => kit.put('wood', chamfer(w, h, d, 0.008), at, { uv: 'grain', ...o });

// ---- Doors and windows ----
const stud = new THREE.ConeGeometry(0.02, 0.018, 6, 1, true).rotateX(PI / 2);
// A leaf of a door from x = 0 to w, its bottom at y 0, its face at z 0. topAt(x) = how high it is there
function doorLeaf(kit, rnd, { w, topAt, tint, kind = rnd.pick(['straps', 'panels', 'cross']), ring = 1 }) {
  const n = max(3, round(w / 0.17)), each = w / n;
  for (let i = 0; i < n; i++) { const x = (i + 0.5) * each, low = min(topAt(i * each + 0.004), topAt((i + 1) * each - 0.004)); kit.put('paintedwood', board(rnd, each - 0.005, low, 0.036, { topped: u => topAt(x + u) - low }), [x, low / 2, -0.018 - rnd() * 0.004], { uv: 'own', tint, hit: 'wood' }); }
  const free = topAt(0.03) < topAt(w - 0.03) ? topAt(0.03) : topAt(w - 0.03);
  if (kind === 'straps') for (const y of [0.32, free * 0.5, free - 0.16]) {
    kit.put('iron', chamfer(w - 0.05, 0.075, 0.008, 0.003), [w / 2, y, 0.004]);
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) kit.put('iron', stud, [(i + 0.5) * each + s * each * 0.24, y, 0.016]);
  } else if (kind === 'panels') {
    for (const x of [0.055, w - 0.055]) kit.put('paintedwood', board(rnd, 0.1, free - 0.02, 0.024), [x, free / 2, 0.012], { uv: 'own', tint });
    for (const k of [0.06, 0.35, 0.66, 0.97]) kit.put('paintedwood', board(rnd, 0.11, w - 0.2, 0.024), [w / 2, k * free, 0.012], { uv: 'own', tint, turn: [0, 0, PI / 2] });
    for (const k of [0.205, 0.505, 0.815]) kit.put('paintedwood', chamfer(w - 0.32, free * 0.17, 0.022, 0.011), [w / 2, k * free, 0.009], { tint });
  } else {
    for (const y of [0.24, free - 0.18]) kit.put('paintedwood', board(rnd, 0.12, w - 0.04, 0.026), [w / 2, y, 0.013], { uv: 'own', tint, turn: [0, 0, PI / 2] });
    const high = free - 0.54, long = hypot(w - 0.1, high); kit.put('paintedwood', board(rnd, 0.11, long, 0.026), [w / 2, 0.24 + high / 2 + 0.06, 0.013], { uv: 'own', tint, turn: [0, 0, -Math.atan2(w - 0.1, high)] });
    for (const y of [0.24, free - 0.18]) for (let i = 0; i < n; i++) kit.put('iron', stud, [(i + 0.5) * each, y, 0.034]);
  }
  const x = ring > 0 ? w - 0.1 : 0.1;
  kit.put('iron', chamfer(0.075, 0.19, 0.008, 0.003), [x, 1.08, 0.028]); kit.put('iron', new THREE.TorusGeometry(0.052, 0.008, 5, 14), [x, 1.08, 0.045], { turn: [0.25, 0, 0] });
}
const archTop = h => x => h.arch ? h.y1 - h.w / 2 + sqrt(max(0, (h.w / 2) ** 2 - (x - h.w / 2) ** 2)) : h.y1;
// A closed door in a hole of a front, `deep` m behind the face
function closedDoor(kit, rnd, h, deep) {
  const tint = rnd.pick(PAINT), top = archTop(h), two = rnd() < 0.6, kind = rnd.pick(['straps', 'panels', 'cross']), x0 = h.at - h.w / 2;
  if (two) { const w = h.w / 2 - 0.004; kit.within([x0, 0.03, -deep], 0, () => doorLeaf(kit, rnd, { w, topAt: x => top(x) - 0.03, tint, kind })); kit.within([h.at + 0.004, 0.03, -deep], 0, () => doorLeaf(kit, rnd, { w, topAt: x => top(x + h.w / 2) - 0.03, tint, kind, ring: -1 })); }
  else kit.within([x0, 0.03, -deep], 0, () => doorLeaf(kit, rnd, { w: h.w, topAt: x => top(x) - 0.03, tint, kind }));
  kit.put('stone', chamfer(h.w + 0.12, 0.09, deep + 0.16, 0.02), [h.at, 0.005, -deep / 2 + 0.06], { tint: '#e2d5c0' });   // a step worn by feet
}
// A pair of shutters, open almost to the wall. half = one hangs lower, its hinge has gone
function shutters(kit, rnd, h) {
  const tint = rnd.pick(PAINT), w = h.w / 2 + 0.01, high = h.y1 - h.y0 - (h.arch ? h.w / 2 : 0) + 0.06, y = h.y0 - 0.03 + high / 2, bad = rnd() < 0.35;
  for (const s of [-1, 1]) kit.within([h.at + s * (h.w / 2 + 0.005), y, 0.03], [0, s * rnd.of(-0.42, -0.1), bad && s > 0 ? -0.07 : 0], () => {
    const n = 3, each = w / n;
    for (let i = 0; i < n; i++) kit.put('paintedwood', board(rnd, each - 0.005, high - rnd() * 0.012, 0.026), [s * (i + 0.5) * each, 0, 0], { uv: 'own', tint, hit: 'wood' });
    for (const k of [-0.34, 0.34]) { kit.put('paintedwood', board(rnd, 0.075, w - 0.03, 0.022), [s * w / 2, k * high, 0.022], { uv: 'own', tint, turn: [0, 0, PI / 2] }); kit.put('iron', chamfer(0.16, 0.028, 0.008, 0.003), [s * 0.07, k * high, 0.036]); }
  });
}
// Beams over a hole and a sill under it, through the wall `thick` m
function lintel(kit, rnd, h, thick) {
  const n = 2, d = thick / n;
  if (!h.arch) for (let i = 0; i < n; i++) kit.put('wood', log(rnd, 0.075, h.w + 0.42 + rnd() * 0.16, { seg: 7, rings: 3, bend: 0.004 }), [h.at + rnd.of(-0.03, 0.03), h.y1 + 0.052, -d * (i + 0.5) + (i ? -0.045 : 0.045)], { uv: 'grain', tint: rnd.pick(WOOD) });
  if (h.y0) kit.put('stone', chamfer(h.w + 0.16, 0.07, thick + 0.15, 0.018), [h.at, h.y0 - 0.015, -thick / 2], { tint: '#efe2cc', hit: 'clay' });
}
// What is in the windows of fronts, `deep` m behind the face
function lattice(kit, rnd, h, deep) {   // thin strips across each other, a frame around
  const high = h.y1 - h.y0, z = -deep, tint = rnd.pick(WOOD), s = 0.085, a = h.w / 2, r = h.arch ? a : 0, topAt = x => h.y1 - r + (r ? sqrt(max(0, r * r - x * x)) : 0);
  const strip = new THREE.BoxGeometry(0.016, 1, 0.014), across = new THREE.BoxGeometry(1, 0.016, 0.014), knob = new THREE.OctahedronGeometry(0.017);
  const nx = round(h.w / s), ny = round(high / s);
  for (let i = 1; i < nx; i++) { const x = -a + i * h.w / nx, l = topAt(x) - h.y0; kit.put('wood', strip, [h.at + x, h.y0 + l / 2, z], { uv: 'grain', tint, scale: [1, l, 1] }); }
  for (let j = 1; j < ny; j++) { const y = h.y0 + j * high / ny, w = y > h.y1 - r ? 2 * sqrt(max(0, r * r - (y - h.y1 + r) ** 2)) : h.w; if (w > 0.05) kit.put('wood', across, [h.at, y, z + 0.012], { uv: 'grain', tint, scale: [w, 1, 1] }); for (let i = 1 + j % 2; i < nx; i += 2) { const x = -a + i * h.w / nx; if (abs(x) < w / 2 - 0.02) kit.put('wood', knob, [h.at + x, y, z + 0.016], { tint }); } }
  plank(kit, h.w, 0.05, 0.05, [h.at, h.y0 + 0.045, z + 0.01], { tint }); plank(kit, 0.05, high - r, 0.05, [h.at - a + 0.02, h.y0 + (high - r) / 2, z + 0.01], { tint }); plank(kit, 0.05, high - r, 0.05, [h.at + a - 0.02, h.y0 + (high - r) / 2, z + 0.01], { tint });
}
function ironBars(kit, rnd, h) {   // they come out like a belly, so that a pot of flowers fits behind them
  const high = h.y1 - h.y0, n = max(4, round(h.w / 0.13)), belly = k => 0.05 + 0.13 * sin(min(1, (1 - k) * 1.25) * PI) ** 1.5;
  for (let i = 0; i <= n; i++) { const x = h.at + (i / n - 0.5) * (h.w + 0.1), points = [0, 0.15, 0.3, 0.45, 0.62, 0.8, 1].map(k => new THREE.Vector3(x, h.y0 + 0.04 + k * (high - 0.04), belly(k))); kit.put('iron', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 8, 0.008, 5), [0, 0, 0]); }
  for (const k of [0.03, 0.34, 0.68, 0.97]) { const z = belly(k), y = h.y0 + 0.04 + k * (high - 0.04), w = h.w + 0.12; kit.put('iron', chamfer(w, 0.025, 0.008, 0.002), [h.at, y, z + 0.008]); for (const s of [-1, 1]) kit.put('iron', new THREE.BoxGeometry(0.008, 0.025, z + 0.02), [h.at + s * w / 2, y, z / 2]); }
}
function curtain(kit, rnd, h, deep) {
  const n = 14, w = h.w * rnd.of(0.45, 0.8), s = rnd() < 0.5 ? -1 : 1, x = h.at + s * (h.w - w) / 2;
  kit.put(rnd.pick(['sail', 'red', 'blue']), net(n, 1, (i, j) => [x + (i / n - 0.5) * w, h.y0 + (j ? h.y1 - h.y0 : 0), 0.018 * sin(i * 2.1) * (1 - 0.4 * j)]), [0, 0, -deep], {});
}

// ---- Things on walls ----
// Half of a hollow trunk takes rain from the roof. at = where it comes out of the wall
function rainSpout(kit, rnd, x, y) {
  const r = 0.07, long = rnd.of(0.5, 0.68), t = 0.016, n = 6, ring = (i, q) => { const a = PI + i / n * PI; return [cos(a) * q, sin(a) * q]; };
  const side = q => net(n, 1, (i, j) => { const [u, v] = ring(q === r ? n - i : i, q); return [u, v, j * long]; });
  kit.within([x, y, -0.05], [0.13, 0, 0], () => {
    for (const q of [r, r - t]) kit.put('wood', side(q), [0, 0, 0], { uv: 'grain', tint: '#a8937c' });
    kit.put('wood', net(n, 1, (i, j) => [...ring(i, j ? r : r - t), long]), [0, 0, 0], { tint: '#c9b8a4' });
    for (const s of [-1, 1]) kit.put('wood', new THREE.BoxGeometry(t, 0.004, long), [s * (r - t / 2), 0, long / 2], { uv: 'grain', tint: '#a8937c' });
  });
}
// Peppers and garlic dry in the sun by a door
function strungPeppers(kit, rnd, x, y) {
  const pod = new THREE.ConeGeometry(0.014, 0.1, 5, 1).rotateX(PI), n = 26, garlic = rnd() < 0.3;
  kit.put('rope', new THREE.CylinderGeometry(0.005, 0.005, 0.62, 5), [x, y - 0.26, 0.05]);
  for (let i = 0; i < n; i++) { const a = i * 2.4, k = i / n; if (garlic) kit.put('mudplaster', new THREE.SphereGeometry(0.034, 7, 5), [x + cos(a) * 0.035, y - 0.06 - k * 0.5, 0.05 + sin(a) * 0.03], { tint: '#fff6ea' }); else kit.put('mudplaster', pod, [x + cos(a) * 0.03, y - 0.08 - k * 0.48, 0.052 + sin(a) * 0.026], { tint: rnd.pick(['#a01c10', '#b52a12', '#7d130c']), turn: [sin(a) * 0.6, 0, cos(a) * 0.75] }); }
}
// A lamp of pierced brass under a ceiling, y = the ceiling
function hungLantern(kit, rnd, x, y, z) {
  const long = rnd.of(0.28, 0.4), Y = y - long;
  kit.put('iron', new THREE.CylinderGeometry(0.005, 0.005, long, 5), [x, y - long / 2, z]);
  kit.put('iron', upright([[0, 0], [0, 0.03], [0.05, 0.075], [0.055, 0.075], [0.055, 0]], 8), [x, Y - 0.27, z], { tint: '#c89a4a' }); kit.put('iron', upright([[0, 0], [0, 0.095], [0.02, 0.09], [0.09, 0.03], [0.11, 0.012], [0.12, 0]], 8), [x, Y - 0.1, z], { tint: '#c89a4a' });
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * 2 * PI; kit.put('iron', new THREE.BoxGeometry(0.01, 0.125, 0.006), [x + cos(a) * 0.076, Y - 0.158, z + sin(a) * 0.076], { turn: [0, -a + PI / 2, 0], tint: '#c89a4a' }); }
  kit.put('sail', new THREE.CylinderGeometry(0.066, 0.066, 0.115, 8, 1, true), [x, Y - 0.158, z], { tint: '#ffb45a' });
}
// Pegs in a wall with something on them
function wallPegs(kit, rnd, x, y) {
  plank(kit, 0.74, 0.07, 0.025, [x, y, 0.012], { tint: '#b8a48e' });
  for (let i = 0; i < 4; i++) kit.put('wood', new THREE.CylinderGeometry(0.011, 0.014, 0.1, 6).rotateX(PI / 2 - 0.25), [x - 0.27 + i * 0.18, y, 0.065], { tint: '#c9b8a4' });
  const hung = (name, u, w, h) => kit.put(name, net(10, 5, (i, j) => { const k = 1 - j / 5, a = i / 10 * 2 * PI; return [x + u + cos(a) * w * (0.25 + 0.75 * k ** 0.6) * (1 + 0.12 * sin(i * 2.6)), y + 0.02 - k * h, 0.075 + sin(a) * 0.035 * (0.5 + k)]; }, true), [0, 0, 0]);
  hung(rnd.pick(['blue', 'red']), -0.27, 0.12, 0.72); if (rnd() < 0.7) hung('sail', 0.09, 0.09, 0.5);
}
// Beams of a roof along z from z0 to z1. Their ends are seen on both faces
function roofBeams(kit, rnd, x0, x1, z0, z1, y, { step = 0.62, r = 0.07 } = {}) {
  const n = max(2, round((x1 - x0) / step));
  for (let i = 0; i < n; i++) { const long = z1 - z0 + rnd.of(-0.1, 0.12); kit.put('wood', log(rnd, r * rnd.of(0.88, 1.12), long, { rings: long > 1 ? 6 : 1, bend: long > 1 ? 0.008 : 0 }), [x0 + (i + 0.5) * (x1 - x0) / n + rnd.of(-0.04, 0.04), y + rnd.of(-0.012, 0.012), (z0 + z1) / 2], { uv: 'grain', turn: PI / 2, tint: rnd.pick(WOOD) }); }
}

// ---- A house to walk through ----
const FACES = { s: [0, 1], e: [PI / 2, -1], n: [PI, -1], w: [-PI / 2, 1] };   // turn of a face, and which way x along it goes in the map
export function house(kit, seed, { x: [x0, x1], z: [z0, z1], high, mat = 'ochre', openings = [], lamp = true }) {
  const rnd = own(seed), top = high + 0.42, wide = x1 - x0, deep = z1 - z0, inner = mat === 'white' ? '#e9dcc6' : '#f3e6cf', mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, dado = rnd.pick(['#7fa6ae', '#9c5b46', '#a98a5e', '#6f8f86']), trim = mat === 'white' ? '#86aebb' : 'white';
  const at = { s: [0, 0, z1], n: [0, 0, z0], e: [x1, 0, 0], w: [x0, 0, 0] };
  const logsAlongZ = deep <= wide;
  for (const side of 'snew') {
    const [turn, way] = FACES[side], long = 'sn'.includes(side), [a, b] = long ? [x0, x1] : [z0 + 0.1, z1 - 0.1], [l, r] = way > 0 ? [a, b] : [-b, -a], holes = openings.filter(o => o.side === side).map(o => ({ ...o, at: o.at * way })), tight = long ? THICK : THICK - 0.1;
    kit.within(at[side], turn, () => {
      wall(kit, { x0: l, x1: r, high: top, holes, tint: mat, inner });
      cap(kit, rnd, { x0: l, x1: r, y: top, tint: mat });
      const doors = holes.filter(h => !h.y0).sort((p, q) => p.at - q.at), keep = holes.map(h => [h.at - h.w / 2 - 0.2, h.y0 ? h.y0 - 0.2 : -1, h.at + h.w / 2 + 0.2, h.y1 + 0.2]);
      let from = l + (long ? 0 : -0.1);
      for (const h of [...doors, { at: r + (long ? 0 : 0.1), w: 0 }]) { skirt(kit, rnd, { x0: from, x1: h.at - h.w / 2 - (h.w ? 0.14 : 0), tint: mat }); from = h.at + h.w / 2 + 0.14; }
      aged(kit, rnd, { x0: l, x1: r, high: top - 0.05, keep, torn: true });
      for (const h of holes) {
        lintel(kit, rnd, h, THICK);
        if (h.arch) band(kit, h, { tint: trim });
        if (h.y0) { if (rnd() < 0.8) shutters(kit, rnd, h); }
        else {
          kit.put('stone', chamfer(h.w + 0.1, 0.05, THICK + 0.24, 0.015), [h.at, -0.008, -THICK / 2], { tint: '#d9c9b0' });
          // Its door is open, along the wall inside, where there is room for it
          const room = [-1, 1].filter(s => { const u = h.at + s * h.w / 2, v = u + s * (h.w + 0.05); return min(u, v) > l + tight && max(u, v) < r - tight && !holes.some(o => o !== h && o.at - o.w / 2 < max(u, v) && o.at + o.w / 2 > min(u, v)); });
          if (room.length) { const s = room[0], tall = archTop(h); kit.within([h.at + s * h.w / 2, 0.03, -THICK - 0.05], [0, PI + s * 0.05, 0], () => kit.within([s > 0 ? -h.w : 0, 0, 0], 0, () => doorLeaf(kit, rnd, { w: h.w, topAt: x => tall(x) - 0.05, tint: PAINT[floor(rnd() * 3)], ring: s > 0 ? -1 : 1 }))); }
          if (rnd() < 0.5) strungPeppers(kit, rnd, h.at + (h.at + h.w / 2 + 0.4 < r - 0.2 ? 1 : -1) * (h.w / 2 + 0.32), 2.05);
          if (rnd() < 0.45) mark(kit, 'hands', 0.5, 0.5, [h.at + (h.at - h.w / 2 - 0.6 > l ? -1 : 1) * (h.w / 2 + 0.42), 1.55], { torn: true });
        }
      }
      if (!(long && logsAlongZ) && (long || logsAlongZ)) for (const k of wide > 3 ? [0.24, 0.76] : [0.5]) { const x = l + (r - l) * k; rainSpout(kit, rnd, x, high + 0.24); mark(kit, 'run', 0.5, 1.5, [x, high - 0.6], { torn: true, tint: '#e6d8c6' }); }
    });
    // The same wall from inside: x along it goes the other way
    kit.within(at[side], turn + PI, () => kit.within([0, 0, THICK], 0, () => {
      const inL = -r + tight, inR = -l - tight, back = holes.map(h => ({ ...h, at: -h.at })), keep = back.map(h => [h.at - h.w / 2 - 0.12, h.y0 ? h.y0 - 0.12 : -1, h.at + h.w / 2 + 0.12, h.y1 + 0.12]);
      // Painted as high as one leans on it
      let from = inL;
      const line = 0.98, strip = (a, b, y1) => { if (a === inL) a -= 0.02; if (b === inR) b += 0.02; if (b - a < 0.03 || y1 < 0.05) return; kit.put('mudplaster', new THREE.PlaneGeometry(b - a, y1, ceil((b - a) / 0.25), ceil(y1 / 0.25)), [(a + b) / 2, y1 / 2, 0.002], { tint: dado, breaks: { shred: true } }); };
      for (const h of back.filter(h => h.y0 < line).sort((p, q) => p.at - q.at)) { strip(from, h.at - h.w / 2 - 0.028, line); if (h.y0) strip(h.at - h.w / 2 - 0.028, h.at + h.w / 2 + 0.028, h.y0 - 0.06); from = h.at + h.w / 2 + 0.028; }
      strip(from, inR, line);
      aged(kit, rnd, { x0: inL, x1: inR, high, keep, torn: true, inside: true, much: 0.7 });
      const spot = w => { for (let i = 0; i < 12; i++) { const x = rnd.of(inL + w / 2 + 0.1, inR - w / 2 - 0.1); if (inR - inL > w + 0.2 && !back.some(h => abs(x - h.at) < h.w / 2 * (h.y0 ? 1 : 3) + w / 2 + 0.15)) return x; } return null; };
      const u = side === 'n' ? spot(0.75) : null, v = side === 'e' ? spot(0.6) : null;
      if (u !== null) wallPegs(kit, rnd, u, 1.78);
      if (v !== null) mark(kit, 'tally', 0.6, 0.6, [v, 1.5], { torn: true });
    }));
  }
  // The roof: beams, canes across them, clay on top
  const along = logsAlongZ ? [x0, x1, z0, z1] : [-z1, -z0, x0, x1];
  kit.within([0, 0, 0], logsAlongZ ? 0 : PI / 2, () => {
    const [a, b, c, d] = along, n = round((b - a - 0.4) / 0.62);
    roofBeams(kit, rnd, a + 0.3, b - 0.3, c - 0.36, d + 0.36, high - 0.085);
    kit.put('cane', net(n * 2, 1, (i, j) => [a + 0.2 + (b - a - 0.4) * i / (n * 2), high - 0.012 - (i % 2 ? 0 : 0.014), j ? d - 0.2 : c + 0.2]), [0, 0, 0]);
  });
  kit.put('mudplaster', net(8, 8, (i, j) => [x0 + 0.25 + (wide - 0.5) * i / 8, high + 0.1 + 0.06 * sin(i / 8 * PI) * sin(j / 8 * PI) + rnd.of(-0.012, 0.012), z1 - 0.25 - (deep - 0.5) * j / 8]), [0, 0, 0], { tint: WASH.clay, hit: 'clay' });
  kit.solid(wide - 0.5, 0.14, deep - 0.5, [mx, high, mz], 'clay');
  // Trodden earth inside
  kit.put('mudplaster', net(8, 8, (i, j) => [x0 + THICK - 0.04 + (wide - 2 * THICK + 0.08) * i / 8, 0.006 + (i % 8 && j % 8 ? rnd() * 0.004 : 0), z1 - THICK + 0.04 - (deep - 2 * THICK + 0.08) * j / 8]), [0, 0, 0], { tint: '#a98c6a' });
  if (lamp) hungLantern(kit, rnd, mx + rnd.of(-0.5, 0.5), high - 0.15, mz + rnd.of(-0.3, 0.3));
}

// ---- What is left of a wall ----
const COURSE = 0.125, BRICK = 0.32;
export function ruin(kit, seed, { x0, x1, z = 0, thick = 0.45, holes = [], top, mat = 'clay' }) {
  const rnd = own(seed), topAt = x => { for (let i = 1; i < top.length; i++) if (x <= top[i][0]) return top[i - 1][1] + (top[i][1] - top[i - 1][1]) * (x - top[i - 1][0]) / (top[i][0] - top[i - 1][0] || 1); return top.at(-1)[1]; };
  // Bricks fell off one by one, so it ends in steps
  const steps = [], n = round((x1 - x0) / BRICK), each = (x1 - x0) / n, highOver = x => max(0, ...holes.map(h => abs(x - h.at) < h.w / 2 + each ? h.y1 + 0.3 : 0));
  for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * each; steps.push(max(highOver(x), COURSE * round((topAt(x) + rnd.of(-0.1, 0.08)) / COURSE))); }
  const stairs = steps.flatMap((y, i) => [[x0 + i * each + (i ? 0.001 : 0), y], [x0 + (i + 1) * each, y]]);
  kit.within([0, 0, z + thick / 2], 0, () => {
    wall(kit, { x0, x1, thick, holes, top: stairs, name: 'mudbrick', tint: '#f2e4cf', edge: 0.018, steps: 0.6 });
    // Loose ones on top
    for (let i = 0; i < n; i++) if (rnd() < 0.62) for (let k = rnd() < 0.3 ? 2 : 1; k--;) kit.put('mudbrick', chamfer(rnd.of(0.2, 0.31), COURSE - 0.012, rnd.of(0.14, 0.2), 0.02), [x0 + (i + rnd.of(0.3, 0.7)) * each, steps[i] + COURSE / 2 - 0.004, -thick / 2 + (k ? 0.11 : -0.1) + rnd.of(-0.03, 0.03)], { turn: [0, rnd.of(-0.25, 0.25), rnd.of(-0.05, 0.05)], tint: rnd.pick(['#fff', '#eadbc4', '#d8c5a8']), hit: 'clay' });
    for (const h of holes) if (h.arch) archStones(kit, rnd, h, { thick, two: rnd() < 0.5 });
  });
  for (const s of [-1, 1]) kit.within([0, 0, z + s * thick / 2], s > 0 ? 0 : PI, () => {
    const flip = p => s > 0 ? p : -p, a = s > 0 ? x0 : -x1, b = s > 0 ? x1 : -x0, gates = holes.map(h => ({ ...h, at: flip(h.at) })).sort((p, q) => p.at - q.at), high = x => steps[max(0, min(n - 1, floor((flip(x) - x0) / each)))];
    // Plaster that still holds, one sheet between two arches: its edge goes under the broken top and around the stones
    const sheet = (l, r) => {
      if (r - l < 0.5) return;
      const m = ceil((r - l) / 0.13), up = [], ragged = v => v + rnd.of(-0.035, 0.035);
      let sink = rnd.of(0.1, 0.4);
      for (let i = 0; i <= m; i++) { const x = l + (r - l) * i / m; sink = max(0.05, min(0.75, sink + rnd.of(-0.16, 0.16))); let y = min(high(x - 0.1), high(x + 0.1)) - sink; for (const h of gates) { const d = abs(x - h.at), R = h.w / 2 + 0.33; if (d < R) y = max(y, h.y1 - h.w / 2 + sqrt(R * R - d * d) + 0.12); } up.push([x, max(0.12, min(y, min(high(x - 0.1), high(x + 0.1)) - 0.02))]); }
      const shape = new THREE.Shape(), low = i => i % 5 === 0 && rnd() < 0.5 ? rnd.of(0.05, 0.35) : -0.05;
      shape.moveTo(l, -0.05);
      const k = ceil((r - l) / 0.4); let lift = 0; for (let i = 1; i < k; i++) { lift = max(-0.05, low(i)); shape.lineTo(l + (r - l) * i / k, lift); }
      shape.lineTo(r, -0.05);
      const right = up.at(-1)[1], left = up[0][1];
      for (let y = 0.15; y < right - 0.1; y += 0.16) shape.lineTo(r - rnd.of(0, 0.07), y);
      for (const [x, y] of [...up].reverse()) shape.lineTo(x, ragged(y));
      for (let y = left - 0.16; y > 0.1; y -= 0.16) shape.lineTo(l + rnd.of(0, 0.07), y);
      shape.closePath();
      const wounds = [];
      for (let i = floor((r - l) * 0.7 + rnd()); i--;) for (let t = 0; t < 12; t++) {   // and places where it does not
        const R = rnd.of(0.14, 0.42), x = rnd.of(l + R * 1.5 + 0.12, r - R * 1.5 - 0.12), y = rnd.of(R + 0.4, 2.6);
        if (r - l < 3 * R + 0.3 || y + R * 1.2 > high(x) - 0.55 || [-R * 1.4, R * 1.4].some(d => high(x + d) - 0.55 < y + R * 1.2) || wounds.some(w => hypot(w[0] - x, w[1] - y) < (w[2] + R) * 1.7)) continue;
        wounds.push([x, y, R]);
        const p = new THREE.Path(), c = 17; for (let q = 0; q < c; q++) { const g = -q / c * 2 * PI, d = R * rnd.of(0.72, 1.18); p[q ? 'lineTo' : 'moveTo'](x + cos(g) * d * 1.35, y + sin(g) * d); } p.closePath(); shape.holes.push(p);
        break;
      }
      slab(kit, 'mudplaster', shape, 0.034, { z: 0.026, edge: 0, tint: WASH[mat], core: false });
    };
    let from = a + 0.02;
    for (const h of gates) { sheet(from, h.at - h.w / 2 - 0.29); from = h.at + h.w / 2 + 0.29; }
    sheet(from, b - 0.02);
    // Over an arch
    aged(kit, rnd, { x0: a, x1: b, high: max(0.8, min(...steps) - 0.2), keep: gates.map(h => [h.at - h.w / 2 - 0.4, -1, h.at + h.w / 2 + 0.4, 9]), much: 0.4, torn: true, inside: true });
  });
  // What fell down lies at both of its feet, most of it where the wall is the lowest
  const tall = max(...steps);
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * each, gone = (tall - steps[i]) / tall;
    if (holes.some(h => abs(x - h.at) < h.w / 2 + 0.25)) continue;
    for (let k = floor(gone * 4.2 + rnd() * 1.2); k--;) { const far = rnd() ** 1.6 * 0.95 + 0.12, whole = rnd() < 0.45, w = whole ? rnd.of(0.2, 0.3) : rnd.of(0.06, 0.16), h = whole ? 0.11 : w * 0.7; kit.put(rnd() < 0.75 ? 'mudbrick' : 'mudplaster', chamfer(w, h, whole ? 0.16 : w * 0.8, 0.018), [x + rnd.of(-0.2, 0.2), h * 0.42, z + s * (thick / 2 + far)], { turn: [rnd.of(-0.2, 0.2), rnd() * 6.3, rnd.of(-0.35, 0.35)], tint: rnd.pick(['#fff', '#e6d5ba', '#d4be9c']) }); }
  }
  for (const [end, s] of [[x0, -1], [x1, 1]]) { const y = steps[s < 0 ? 0 : n - 1]; if (y < tall - 0.4) heap(kit, rnd, end + s * 0.12, z, rnd.of(0.55, 0.8), 0.24); }
}
// Clay that rain washed down into a low heap
function heap(kit, rnd, x, z, r, high) { const lump = Array.from({ length: 14 }, () => rnd.of(0.75, 1.2)); kit.put('sand', net(14, 4, (i, j) => { const k = 1 - j / 4, a = -i / 14 * 2 * PI, q = r * k * lump[i]; return [x + cos(a) * q, high * (1 - k * k) ** 1.4 - 0.012, z + sin(a) * q]; }, true), [0, 0, 0], { tint: '#d9b48c' }); }
// The same along z, standing at x
export function ruinZ(kit, rnd, { z0, z1, x, ...o }) { kit.within([x, 0, 0], -PI / 2, () => ruin(kit, rnd, { ...o, x0: z0, x1: z1, z: 0 })); }

// ---- Fronts of the houses around ----
// awning and rug over the door and on the wall are things of others, the map puts them there. crown = 'cap', 'steps' or 'pierced', what is on top
export function houseFront(kit, seed, mat, x0, x1, z, high, { door = null, windows = [], beams = true, crown = null, body = 3.4 } = {}) {
  const rnd = own(seed), deep = 0.3, set = 0.17, trim = mat === 'white' ? '#7fa9b8' : rnd.pick(['white', 'white', '#86aebb']), wide = x1 - x0, mid = (x0 + x1) / 2;
  const holes = windows.map(([at, y, w = 0.7, h = 0.95]) => ({ at, w, y0: y, y1: y + h, arch: rnd() < 0.7 }));
  if (door !== null) holes.push({ at: door, w: 1.2, y0: 0, y1: 2.3, arch: true });
  const top = crown ?? rnd.pick(['cap', 'cap', 'steps', 'pierced']);
  kit.within([0, 0, z], 0, () => {
    const s = outline({ x0, x1, high, holes }), e = 0.03;
    kit.put('mudplaster', new THREE.ExtrudeGeometry(s, { depth: deep - 2 * e, bevelEnabled: true, bevelSize: e, bevelOffset: -e, bevelThickness: e, bevelSegments: 2, curveSegments: 1 }), [0, 0, -deep + e], { tint: WASH[mat], hit: 'clay' });
    kit.solid(wide, high, deep, [mid, 0, -deep / 2], 'clay', { shot: false, cases: true });
    // Behind it: a roof with a low wall around, nobody gets there
    kit.box('mudplaster', wide - 0.04, high - 0.35, body, [mid, 0, -deep - body / 2 + 0.02], { tint: WASH[mat], edge: 0.03, hit: 'clay' });   // stops bullets in the windows too
    for (const u of [x0 + 0.13, x1 - 0.13]) kit.box('mudplaster', 0.26, 0.5, body, [u, high - 0.5, -deep - body / 2 + 0.02], { tint: WASH[mat], edge: 0.04 });
    // What is on top
    if (top === 'steps') { const n = max(2, round(wide / 1.05)), w = wide / n; for (let i = 0; i < n; i++) for (const [k, h, y] of [[0.62, 0.15, 0], [0.32, 0.14, 0.15]]) kit.box('mudplaster', w * k, h, 0.22, [x0 + (i + 0.5) * w, high + y - 0.01, -deep / 2], { tint: WASH[mat], edge: 0.025 }); }
    else if (top === 'pierced') {   // triangles of bricks set on their edges
      const n = max(3, round((wide - 0.3) / 0.36)), w = (wide - 0.3) / n, long = hypot(w / 2, 0.24);
      for (let i = 0; i < n; i++) for (const s of [-1, 1]) kit.put('mudplaster', chamfer(long, 0.05, 0.16, 0.012), [x0 + 0.15 + (i + 0.5 + s * 0.25) * w, high + 0.115, -deep / 2], { turn: [0, 0, -s * Math.atan2(0.24, w / 2)], tint: WASH[mat] });
      kit.box('mudplaster', wide, 0.09, 0.24, [mid, high + 0.235, -deep / 2], { tint: WASH[mat], edge: 0.03 }); for (const u of [x0 + 0.09, x1 - 0.09]) kit.box('mudplaster', 0.18, 0.26, 0.24, [u, high - 0.01, -deep / 2], { tint: WASH[mat], edge: 0.02 });
    } else cap(kit, rnd, { x0, x1, y: high, thick: deep, tint: mat });
    const doors = holes.filter(h => !h.y0), keep = holes.map(h => [h.at - h.w / 2 - 0.28, h.y0 ? h.y0 - 0.2 : -1, h.at + h.w / 2 + 0.28, h.y1 + 0.3]);
    let from = x0;
    for (const h of [...doors, { at: x1 + 0.3, w: 0 }]) { skirt(kit, rnd, { x0: from, x1: h.at - h.w / 2 - 0.3, tint: mat }); from = h.at + h.w / 2 + 0.3; }
    aged(kit, rnd, { x0, x1, high, keep });
    for (const h of holes) {
      kit.put('dark', new THREE.PlaneGeometry(h.w + 0.1, h.y1 - h.y0 + 0.1), [h.at, (h.y0 + h.y1) / 2, -deep + 0.025]);
      if (!h.y0) {
        closedDoor(kit, rnd, h, set);
        if (rnd() < 0.55) archStones(kit, rnd, h, { thick: 0.1, high: 0.21, two: rnd() < 0.4 }); else band(kit, h, { w: 0.2, tint: trim, deep: 0.02 });
        const s = h.at + 1.5 < x1 && !windows.some(([at, y]) => y < 2 && abs(at - h.at - 1.1) < 0.7) ? 1 : -1, x = h.at + s * (h.w / 2 + 0.5);
        if (x > x0 + 0.3 && x < x1 - 0.3) { if (rnd() < 0.55) strungPeppers(kit, rnd, x, 2.0); else if (rnd() < 0.6) mark(kit, 'hands', 0.55, 0.55, [x, 1.5]); }
      } else {
        const kind = h.y0 < 1.5 ? 'bars' : rnd.pick(['lattice', 'lattice', 'bars', 'shutters']);
        if (kind === 'lattice') lattice(kit, rnd, h, set); else curtain(kit, rnd, h, deep - 0.05);
        if (kind === 'bars') ironBars(kit, rnd, h);
        if (kind === 'shutters') shutters(kit, rnd, h);
        lintel(kit, rnd, h, 0.16);
        if (h.arch && kind !== 'shutters') band(kit, h, { w: 0.09, tint: trim });
      }
    }
    if (beams) roofBeams(kit, rnd, x0 + 0.2, x1 - 0.2, -0.12, rnd.of(0.3, 0.38), high - 0.6);
    for (let i = floor(wide / 3.4 + rnd() * 0.6); i--;) { const x = rnd.of(x0 + 0.5, x1 - 0.5); if (holes.some(h => abs(h.at - x) < h.w / 2 + 0.3)) continue; rainSpout(kit, rnd, x, high - 0.3); mark(kit, 'run', 0.55, min(1.9, high - 1), [x, high - 0.35 - min(1.9, high - 1) / 2], { tint: '#e6d8c6' }); }
  });
}
