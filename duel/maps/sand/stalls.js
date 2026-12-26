// Stalls of the desert market and all cloth that makes shade there. Everything is drawn around [0, 0, 0] on the ground, the map places it with kit.within():
//   stall(kit, rnd, { kind, cloth });                      kind = one of STALLS, the counter is 2.4 m along x, its front looks to +z. The roof stays within x of 1.45 and z of -0.75 to 0.95
//   awning(kit, rnd, { w, deep, high, low, cloth });        over a door: z = 0 is the wall, x = 0 the middle of the door, it comes out to +z
//   sail(kit, rnd, { corners, sag, cloth, ropes });         a large cloth between four places in the air [x, y, z], one after another around it. ropes = where each corner is tied, null = it is not
//   tentPole(kit, rnd, { high });                           a pole for it, wedged with stones
// cloth = one of CLOTHS. Without a kind or a cloth the dice say which. From the map it needs the materials wood, iron, rope and stone, its own are stallMaterials(sun)
// One stall has at most 15 000 triangles, an awning 2 000, and all of them three materials more than the map has already, afar.js makes the simpler shapes from it
import * as THREE from 'three';
import { bend, form, ring, sweep } from '../../../arena/maps/shapes.js';
import { canvasTexture, chamfer, clamp, dice, soft } from '../large/kit.js';

const { PI, abs, ceil, cos, floor, hypot, max, min, pow, round, sin, sqrt } = Math, mix = (a, b, k) => a + (b - a) * k, V = p => new THREE.Vector3(...p);
const BANDS = ['red', 'blue', 'saffron', 'green', 'plain', 'kilim', 'zigzag', 'print'], WIDE = 0.64, LONG = 2.56, HEM = 3 / 256;   // m of cloth that one band of the picture covers
export const CLOTHS = BANDS.slice(0, 5), STALLS = ['spices', 'fruit', 'brass', 'textiles'];
const SHADED = 8;   // whole pictures further down: no sun comes through this piece
const worn = (rnd, color, k = 0.1, light = 1) => new THREE.Color(color).multiplyScalar(light * (1 + rnd.of(-k, k)));

// ---- Cloth ----
// Sewn of lengths as wide as the loom makes them. at(u, v) = its place for u and v of 0 to 1, wide and long in m, light(u, v) = how bright, lit = the sun shines through, bullets = they hit it as it is drawn
function cloth(kit, rnd, band, at, { wide, long, nu, nv, light = () => 1, lit = true, from = rnd(), bullets = true, tint }) {
  const pieces = max(1, round(wide / WIDE)), n = max(1, ceil(nu / pieces)), id = BANDS.indexOf(band), pos = [], nor = [], uv = [], col = [], index = [], a = new THREE.Vector3(), b = new THREE.Vector3(), e = 0.004;
  for (let k = 0; k < pieces; k++) for (let j = 0; j <= nv; j++) for (let i = 0; i <= n; i++) {
    const u = (k + i / n) / pieces, v = j / nv, c = light(u, v), u0 = max(0, u - e), u1 = min(1, u + e), v0 = max(0, v - e), v1 = min(1, v + e);
    a.set(...at(u1, v)).sub(b.set(...at(u0, v))); const d = V(at(u, v1)).sub(b.set(...at(u, v0))); d.cross(a).normalize();
    pos.push(...at(u, v)); nor.push(d.x, d.y, d.z); col.push(c, c, c); uv.push((id + HEM + (1 - 2 * HEM) * i / n) / BANDS.length, from + v * long / LONG + (lit ? 0 : SHADED));
    if (i < n && j < nv) { const q = (k * (nv + 1) + j) * (n + 1) + i; index.push(q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2); }
  }
  const g = new THREE.BufferGeometry();
  for (const [name, list, size] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
  g.setIndex(index);
  kit.put('stallCloth', g, [0, 0, 0], { uv: 'own', tint });
  if (bullets) kit.shape(closed(pos, index), [0, 0, 0], 'cloth');
}
// The same with another side 5 mm behind, bullets want something closed
function closed(pos, index) {
  const g = new THREE.BufferGeometry(), n = pos.length / 3;
  g.setAttribute('position', new THREE.Float32BufferAttribute([...pos, ...pos.map((v, i) => i % 3 === 1 ? v - 0.005 : v)], 3));
  const under = []; for (let i = 0; i < index.length; i += 3) under.push(index[i] + n, index[i + 2] + n, index[i + 1] + n);
  g.setIndex([...index, ...under]);
  return g;
}
// The front edge hangs down in round lobes and moves a little in and out. y and z of the edge are those of at(u)
function lobes(kit, rnd, band, at, { wide, from, drop = 0.21 }) {
  const n = max(3, round(wide / 0.32)), phase = rnd() * 9;
  cloth(kit, rnd, band, (u, v) => {
    const f = u * n % 1, [x, y, z] = at(u), low = drop * (0.62 + 0.38 * sqrt(max(0, 1 - (2 * f - 1) ** 2)));
    return [x, y - low * v, z + 0.012 * sin(PI * min(1, v * 2)) + v * (0.022 * sin(u * wide * 9 + phase) + 0.012 * sin(u * wide * 21 + phase * 2))];
  }, { wide, long: drop, nu: n * 6, nv: 3, from, light: (u, v) => mix(0.98, 0.74, v * v) });
}

// ---- Wood and rope ----
const SUNNED = 1.45;   // how much lighter it is than the wood of the houses
// A pole as it grew: a little bent, thinner at its end, with bark gone. Bullets meet what is seen
function pole(kit, rnd, a, b, r = 0.036, { thin = 0.8, seg = 8, bent = 0.012, tint = '#e6d8c2' } = {}) {
  const p = V(a), q = V(b), long = p.distanceTo(q), n = max(2, ceil(long / 0.5)), side = q.clone().sub(p).cross(V([0.3, 0.8, 0.52])).normalize(), at = rnd() * 6, points = Array.from({ length: n + 1 }, (_, i) => p.clone().lerp(q, i / n).addScaledVector(side, bent * sin(at + i * 1.7) * sin(PI * i / n)));
  kit.put('wood', sweep(points, ring(r, seg), { size: (i, m) => mix(1, thin, i / (m - 1)) * (1 + 0.07 * sin(at * 3 + i * 2.6)) }), [0, 0, 0], { uv: 'grain', tint: worn(rnd, tint, 0.14, SUNNED), hit: 'wood' });
}
const cord = (kit, points, r = 0.006, { seg = 5, turn = 0.03, n = 2, tint = '#e8dcc2' } = {}) => kit.put('rope', sweep(turn ? bend(points, turn, n) : points.map(V), ring(r, seg)), [0, 0, 0], { tint });
// Rope wound around where two poles cross, `turn` as in kit.put(), one end hangs
function lashing(kit, rnd, at, turn, r = 0.045) {
  const line = []; for (let i = 0; i < 5; i++) line.push([r, (i - 2) * 0.016 - 0.007], [r + 0.009, (i - 2) * 0.016]);
  kit.put('rope', new THREE.LatheGeometry([[r - 0.012, -0.046], ...line, [r - 0.012, 0.042]].map(p => new THREE.Vector2(...p)), 8), at, { turn, tint: worn(rnd, '#dccdb0') });
  const [x, y, z] = at, s = rnd() < 0.5 ? -1 : 1, long = rnd.of(0.07, 0.16);
  cord(kit, [[x + s * r * 0.8, y, z + r * 0.7], [x + s * (r + 0.012), y - 0.03, z + r], [x + s * (r + rnd.of(0, 0.02)), y - long, z + r * 0.9]], 0.0045, { seg: 4 });
}
const board = (kit, rnd, w, h, d, at, o = {}) => kit.put('wood', o.edge === 0 ? new THREE.BoxGeometry(w, h, d) : chamfer(w, h, d, o.edge ?? 0.005), at, { uv: 'grain', tint: worn(rnd, o.tint ?? '#efe5d4', 0.16, SUNNED), turn: o.turn ?? 0 });
const nail = (kit, at, turn = 0) => kit.put('iron', new THREE.CircleGeometry(0.0075, 5), at, { turn });

// ---- The stall ----
export function stall(kit, rnd, { kind = rnd.pick(STALLS), cloth: band = rnd.pick(CLOTHS) } = {}) {
  const X = 1.2, back = -0.55, front = 0.6, R = 1.14, wide = 2.8, slope = z => mix(2.66, 2.13, (z + 0.72) / 1.6);
  // The frame: four uprights, two bars across them, three rafters under the cloth
  for (const s of [-1, 1]) for (const z of [back, front]) {
    const high = slope(z) - 0.07;
    pole(kit, rnd, [s * X, -0.05, z], [s * X + rnd.of(-0.015, 0.015), high, z], 0.041);
    kit.solid(0.1, high - 0.02, 0.1, [s * X, 0, z], 'wood', { shot: false });
  }
  for (const z of [back, front]) pole(kit, rnd, [-X - 0.1, slope(z) - 0.12, z + 0.055], [X + 0.1, slope(z) - 0.12, z + 0.055], 0.031, { bent: 0.005 });
  for (const x of [-R, 0, R]) pole(kit, rnd, [x, slope(-0.7) - 0.046, -0.7], [x, slope(0.84) - 0.046, 0.84], 0.024, { bent: 0.003 });
  for (const s of [-1, 1]) for (const z of [back, front]) lashing(kit, rnd, [s * X, slope(z) - 0.135, z + 0.02], [0, 0, 0.3 * s], 0.052);
  roof(kit, rnd, band, { wide, slope, R });

  // The counter: boards that are not equally long, on a box of narrower ones with gaps
  for (let i = 0; i < 4; i++) { const long = 2.44 + rnd.of(-0.05, 0.05); board(kit, rnd, long, 0.036, 0.2, [rnd.of(-0.015, 0.015), 0.922 + rnd.of(-0.002, 0.002), -0.32 + i * 0.208], { turn: [0, rnd.of(-0.004, 0.004), 0], edge: 0.007 }); }
  kit.put('stallGoods', fit(new THREE.BoxGeometry(2.3, 0.86, 0.68), 'plain'), [0, 0.44, 0], { uv: 'own', tint: '#17110c' });
  for (let i = 0; i < 4; i++) {
    board(kit, rnd, 2.36, 0.19, 0.024, [rnd.of(-0.01, 0.01), 0.125 + i * 0.215, 0.36], { turn: [0, 0, rnd.of(-0.006, 0.006)] });
    board(kit, rnd, 2.36, 0.19, 0.024, [0, 0.125 + i * 0.215, -0.36], { edge: 0 });
    for (const s of [-1, 1]) { board(kit, rnd, 0.024, 0.19, 0.7, [s * 1.165, 0.125 + i * 0.215, 0], { edge: 0.004 }); }
    for (const x of [-1.11, -0.02, 0.02, 1.11]) nail(kit, [x + rnd.of(-0.006, 0.006), 0.125 + i * 0.215 + rnd.of(-0.05, 0.05), abs(x) < 0.1 ? 0.3935 : 0.3925]);
  }
  for (const x of [-1.11, 0, 1.11]) board(kit, rnd, 0.075, 0.88, 0.02, [x, 0.45, 0.382], { tint: '#cbb99d' });
  kit.solid(2.4, 0.94, 0.8, [0, 0, -0.01], 'wood');
  runner(kit, rnd, rnd.of(-0.35, 0.35), { spices: 'kilim', fruit: 'zigzag', brass: 'print', textiles: 'kilim' }[kind]);
  kit.within([0, 0.941, 0], 0, () => GOODS[kind](kit, rnd));
}
// The cloth of the roof lies on three rafters, sags between them and hangs over the front bar
function roof(kit, rnd, band, { wide, slope, R }) {
  const phase = rnd() * 9, belly = [rnd.of(0.06, 0.1), rnd.of(0.06, 0.1)], lift = rnd.of(-0.02, 0.03), from = rnd();
  const deep = (x, v) => {
    const f = (x + R) / R, out = max(0, abs(x) - R), sag = f > 0 && f < 2 ? belly[floor(f)] * sin(PI * (f % 1)) * (0.2 + 0.8 * pow(sin(PI * clamp((v - 0.1) / 0.78)), 0.8)) : 0;
    return -sag - out * 0.35 + 0.007 * sin(x * 17 + phase + 2.2 * sin(v * 3 + phase)) * (0.4 + v) + 0.004 * sin(x * 41 + v * 6) + lift * (x > 0 ? 1 : -1) * soft(0.9, 1.4, abs(x)) * v;
  };
  const at = (u, v) => { const x = (u - 0.5) * wide, z = mix(-0.72, 0.88, v); return [x, slope(z) + 0.005 + deep(x, v), z + 0.02 * sin(x * 3 + phase) * v]; };
  cloth(kit, rnd, band, at, { wide, long: 1.7, nu: 40, nv: 12, from, light: (u, v) => { const x = (u - 0.5) * wide; return clamp(1.02 + 5 * (deep(x, v) - (deep(x - 0.08, v) + deep(x + 0.08, v)) / 2)) * (1 - 0.16 * soft(0.12, 0, v)) * (1 - 0.1 * soft(0.05, 0, min(u, 1 - u))); } });
  lobes(kit, rnd, band, u => at(u, 1), { wide, from: from + 1.7 / LONG });
  // Mended with a piece of another cloth
  if (rnd() < 0.75) { const s = rnd() < 0.5 ? -1 : 1, cu = 0.5 + s * rnd.of(0.12, 0.33), cv = rnd.of(0.25, 0.7), w = rnd.of(0.22, 0.34), h = rnd.of(0.2, 0.3), t = rnd.of(-0.25, 0.25); cloth(kit, rnd, rnd.pick(CLOTHS.filter(c => c !== band)), (u, v) => { const a = (u - 0.5) * w, b = (v - 0.5) * h, p = at(cu + (a * cos(t) - b * sin(t)) / wide, cv + (a * sin(t) + b * cos(t)) / 1.7); return [p[0], p[1] + 0.005, p[2]]; }, { wide: w, long: h, nu: 5, nv: 4, bullets: false, light: (u, v) => 0.92 - 0.2 * soft(0.1, 0, min(u, 1 - u, v, 1 - v)) }); }
  // Tied to the bars
  for (const x of [-1.31, -0.62, 0.58, 1.31]) for (const v of [0.02, 0.985]) { const [, y, z] = at(x / wide + 0.5, v), bar = v < 0.5 ? -0.495 : 0.655, h = slope(v < 0.5 ? -0.55 : 0.6) - 0.1; cord(kit, [[x, y + 0.004, z], [x + 0.01, (y + h) / 2 - 0.03, mix(z, bar, 0.6)], [x, h - 0.036, bar], [x - 0.012, h, bar + (v < 0.5 ? 0.036 : -0.036)], [x - 0.008, h + 0.035, bar]], 0.004, { seg: 4, n: 1 }); }
}
// A narrow carpet over the front of the counter, with a fringe
function runner(kit, rnd, x, band) {
  const w = 0.6, top = 0.3, hang = rnd.of(0.5, 0.64), long = top + hang, phase = rnd() * 9, turn = rnd.of(-0.03, 0.03);
  const at = (u, v) => { const s = v * long, a = (u - 0.5) * w, d = max(0, s - top), k = soft(0, 0.3, d); return [x + a * (1 - 0.05 * k) + turn * d, s < top ? 0.948 + 0.0015 * sin(a * 30) : 0.949 - d, s < top ? 0.13 + s : 0.43 + 0.012 * soft(0, 0.05, d) + k * (0.014 * sin(a * 15 + phase) + 0.006 * sin(a * 31 + d * 5))]; };
  cloth(kit, rnd, band, at, { wide: w, long, nu: 14, nv: 12, lit: false, light: (u, v) => 1 - 0.22 * soft(0.6, 1, v) });
  const pos = [], n = 30; for (let i = 0; i < n; i++) { const [a, y, z] = at((i + 0.15) / n, 1), [b] = at((i + 0.85) / n, 1), c = (a + b) / 2 + rnd.of(-0.006, 0.006); pos.push(a, y + 0.004, z, c, y - rnd.of(0.045, 0.06), z + 0.004, b, y + 0.004, z); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); kit.put('stallCloth', plainCloth(g), [0, 0, 0], { uv: 'own', tint: '#d9cdb4' });
}
const plainCloth = g => { const n = g.attributes.position.count, uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) { uv[i * 2] = (4.5 + (i % 3) * 0.02) / BANDS.length; uv[i * 2 + 1] = SHADED + 0.3 + (i % 2) * 0.02; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; };

// ---- What is sold: each draws around the middle of the counter, on y 0. It has 2.3 x 0.75 m, a runner lies in the front of it ----
const lathe = (profile, seg = 18) => new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p)), seg);
const goods = (kit, g, id, at, o = {}) => kit.put('stallGoods', fit(g, id), at, { uv: 'own', ...o });
const brass = (kit, g, at, o = {}) => kit.put('stallBrass', fit(g, o.id ?? 'plain'), at, { uv: 'own', tint: '#d9a24a', ...o });

// A heap in something round, r = its radius. what: 'basket', 'clay', 'painted' or 'brass'
function bowl(kit, rnd, x, z, r, what, color, { grain = 'grain', high = 0.6, card = false, scoop = false } = {}) {
  const h = what === 'basket' ? r * 0.62 : r * 0.5, shell = [[0, 0.001], [r * 0.6, 0.001], [r * 0.72, h * 0.18], [r * 0.93, h * 0.66], [r, h], [r * 0.985, h + 0.008], [r * 0.94, h + 0.006], [r * 0.9, h * 0.72]], turn = rnd() * 6;
  if (what === 'brass') brass(kit, lathe(shell), [x, 0, z], { turn, id: 'engraved', hit: 'metal' });
  else goods(kit, lathe(shell), { basket: 'weave', clay: 'plain', painted: 'painted' }[what], [x, 0, z], { turn, hit: what === 'basket' ? 'wood' : 'clay', tint: { basket: worn(rnd, '#c79a5c'), clay: worn(rnd, '#a8613c'), painted: '#ffffff' }[what] });
  const top = r * high, lean = rnd.of(-0.1, 0.1) * r, wave = rnd() * 6, at = (u, v) => { const a = u * 2 * PI, k = r * 0.92 * (1 - v), edge = 1 + 0.05 * sin(a * 3 + wave) * v * 2; return [cos(a) * k * edge + lean * v, h * 0.78 + top * (1 - pow(1 - v, 1.25)) * (v > 0.95 ? 0.95 : 1) + 0.004 * sin(a * 5 + wave + v * 9), -sin(a) * k * edge]; };
  goods(kit, form(at, 16, 5, { shade: (u, v) => mix(0.62, 1.04, soft(0, 0.35, v)) }), grain, [x, 0, z], { tint: color, hit: 'sand' });
  if (scoop) { const a = rnd.of(-0.9, 0.3), y = h * 0.78 + top * 0.62; kit.within([x + 0.3 * r, y, z + 0.2 * r], [0.45, a, 0], () => { kit.put('wood', new THREE.SphereGeometry(0.034, 8, 4, 0, 2 * PI, PI / 2, PI / 2), [0, 0.02, 0], { uv: 'metres', tint: '#c9a878' }); kit.put('wood', sweep([[0, 0.012, 0.03], [0, 0.024, 0.08], [0, 0.026, 0.15]].map(V), ring(0.007, 5)), [0, 0, 0], { uv: 'grain', tint: '#c9a878' }); }); }
  if (card) price(kit, rnd, x - 0.2 * r, h * 0.78 + top * 0.55, z + 0.1 * r);
}
// A price on a stick
function price(kit, rnd, x, y, z) {
  kit.within([x, y, z], [rnd.of(-0.18, -0.05), rnd.of(-0.35, 0.35), rnd.of(-0.1, 0.1)], () => {
    board(kit, rnd, 0.005, 0.15, 0.004, [0, 0.045, 0], { edge: 0 });
    const g = new THREE.PlaneGeometry(0.085, 0.06), uv = g.attributes.uv, i = floor(rnd() * 4); for (let k = 0; k < 4; k++) uv.setXY(k, (uv.getX(k) + i % 2) / 2, (uv.getY(k) + floor(i / 2)) / 2);
    goods(kit, g, 'cards', [0, 0.125, 0.004]); goods(kit, new THREE.PlaneGeometry(0.085, 0.06), 'plain', [0, 0.125, 0.002], { turn: PI, tint: '#b9a27a' });
  });
}
// A box of slats leaning to whoever buys, full of round fruit
function fruitBox(kit, rnd, x, z, w, d, fruit) {
  const { r, color, id = 'peel', tall = 1 } = FRUIT[fruit];
  kit.within([x, 0.05, z], [0.2, rnd.of(-0.03, 0.03), 0], () => {
    for (const y of [0.03, 0.095]) { for (const s of [-1, 1]) { board(kit, rnd, w, 0.052, 0.012, [0, y, s * d / 2], { edge: 0, tint: '#eadcc0' }); board(kit, rnd, 0.012, 0.052, d, [s * w / 2, y, 0], { edge: 0, tint: '#eadcc0' }); } }
    for (const a of [-1, 1]) for (const b of [-1, 1]) board(kit, rnd, 0.024, 0.13, 0.024, [a * (w / 2 - 0.016), 0.062, b * (d / 2 - 0.016)], { edge: 0 });
    goods(kit, new THREE.PlaneGeometry(w - 0.01, d - 0.01).rotateX(-PI / 2), 'plain', [0, 0.05, 0], { tint: '#3a2416' });
    // In rows that lie between each other, a second layer in the middle
    const one = new THREE.SphereGeometry(r, 8, 3, 0, 2 * PI, 0, PI * 0.56).scale(1, tall, 1), under = new THREE.SphereGeometry(r, 6, 2, 0, 2 * PI, 0, PI * 0.5).scale(1, tall, 1), across = r * 1.97, down = across * 0.87;
    for (const [y, less] of [[0.078, 0], [0.078 + r * 1.45, 1]]) {
      const rows = floor((d - 2 * r - 0.02) / down) + 1 - less;
      for (let j = 0; j < rows; j++) { const odd = (j + less) % 2, n = floor((w - 2 * r - 0.02 - odd * across / 2) / across) + 1 - less; for (let i = 0; i < n; i++) { if (less && rnd() < 0.12) continue; goods(kit, less || !j || !i || i === n - 1 || j === rows - 1 ? one : under, id, [(i - (n - 1) / 2) * across + (odd - 0.5) * 0.004 + rnd.of(-0.004, 0.004), y + rnd.of(-0.004, 0.005), (j - (rows - 1) / 2) * down], { turn: [rnd.of(-0.5, 0.5), rnd() * 6, rnd.of(-0.5, 0.5)], tint: worn(rnd, rnd.pick(color), 0.12), hit: 'wood' }); } }
    }
  });
  price(kit, rnd, x + rnd.of(-0.1, 0.1), 0.2, z - d / 2 + 0.04);
}
const FRUIT = { oranges: { r: 0.041, color: ['#e8801f', '#e58a2a', '#dd7318'] }, lemons: { r: 0.034, color: ['#e9c22f', '#e3b926', '#d9c447'], tall: 1.2 }, pomegranates: { r: 0.046, color: ['#a8262a', '#b6392f', '#8f1f28'] }, figs: { r: 0.032, color: ['#4a2a45', '#5a3450', '#3f2a3c'], tall: 1.15 }, limes: { r: 0.033, color: ['#6f9a2c', '#7fa53a', '#5f8826'] } };

// Hangs from the front bar: garlic, dried peppers. y 0 = the bar
function strand(kit, rnd, x, what) {
  const long = rnd.of(0.24, 0.34), pepper = what === 'pepper', n = pepper ? 26 : 13, g = pepper ? new THREE.ConeGeometry(0.0105, 0.07, 5, 2).rotateX(PI).translate(0, -0.035, 0) : new THREE.LatheGeometry([[0, -0.019], [0.013, -0.017], [0.022, -0.004], [0.017, 0.01], [0.005, 0.02], [0.003, 0.036]].map(q => new THREE.Vector2(...q)), 7);
  kit.within([x, 1.12, 0.655], 0, () => {
    cord(kit, [[0, 0.04, 0], [0, -long * 0.5, 0.004], [0, -long, 0]], 0.004, { seg: 4, turn: 0 });
    for (let i = 0; i < n; i++) { const a = i * 2.4, y = -0.04 - (long - 0.04) * i / n, q = pepper ? 0.008 : 0.02; goods(kit, g, 'peel', [cos(a) * q, y, sin(a) * q], { turn: pepper ? [sin(a) * -0.55, 0, cos(a) * 0.55] : [0, a, 0.3], tint: worn(rnd, pepper ? rnd.pick(['#a51d16', '#8c1712', '#b8341c']) : '#d9cbb2', 0.1) }); }
  });
}
// Of brass, with panes of coloured glass. y = its ring
function lantern(kit, rnd, x, y, z, size = 1) {
  const s = v => v * size, glass = rnd.pick(['#d8472a', '#2f8fa8', '#e0a02c', '#4b9a52']);
  kit.within([x, y, z], rnd() * 3, () => {
    cord(kit, [[0, s(0.0), 0], [0, 0.05, 0]], 0.003, { seg: 3, turn: 0 });
    brass(kit, new THREE.TorusGeometry(s(0.018), s(0.0035), 4, 10), [0, -s(0.018), 0]);
    const cap = lathe([[s(0.082), -s(0.115)], [s(0.078), -s(0.1)], [s(0.06), -s(0.078)], [s(0.03), -s(0.055)], [s(0.012), -s(0.045)], [0, -s(0.034)]], 8);
    brass(kit, cap, [0, 0, 0], { id: 'engraved' });
    goods(kit, new THREE.CylinderGeometry(s(0.07), s(0.058), s(0.135), 6, 1, true), 'panes', [0, -s(0.18), 0], { tint: glass });
    for (let i = 0; i < 6; i++) { const a = i * PI / 3, g = sweep([[sin(a) * s(0.071), -s(0.112), cos(a) * s(0.071)], [sin(a) * s(0.059), -s(0.248), cos(a) * s(0.059)]].map(V), ring(s(0.0045), 4)); brass(kit, withUv(g), [0, 0, 0]); }
    brass(kit, lathe([[0, -s(0.275)], [s(0.03), -s(0.268)], [s(0.066), -s(0.255)], [s(0.066), -s(0.246)], [0, -s(0.244)]], 8), [0, 0, 0]);
  });
}
const withUv = g => { g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2).fill(0.5), 2)); return g; };
function teapot(kit, rnd, x, z, size, tint) {
  const s = v => v * size, o = { tint, hit: 'metal' };
  kit.within([x, 0, z], rnd.of(-0.9, 0.9), () => {
    brass(kit, lathe([[0, 0], [0.045, 0], [0.05, 0.006], [0.04, 0.014], [0.062, 0.04], [0.078, 0.075], [0.074, 0.11], [0.052, 0.14], [0.036, 0.158], [0.04, 0.166], [0.042, 0.17], [0.034, 0.186], [0.018, 0.204], [0.007, 0.212], [0.011, 0.224], [0.006, 0.236], [0, 0.238]].map(([r, y]) => [s(r), s(y)]), 16), [0, 0, 0], { ...o, id: 'engraved' });
    brass(kit, withUv(sweep(bend([[s(0.06), s(0.055), 0], [s(0.12), s(0.07), 0], [s(0.125), s(0.14), 0], [s(0.165), s(0.175), 0]], s(0.04), 3), ring(s(0.0135), 7), { size: (i, n) => mix(1.25, 0.55, i / (n - 1)) })), [0, 0, 0], o);
    brass(kit, withUv(sweep(bend([[-s(0.045), s(0.145), 0], [-s(0.11), s(0.165), 0], [-s(0.125), s(0.07), 0], [-s(0.068), s(0.05), 0]], s(0.04), 3), ring(s(0.0065), 5))), [0, 0, 0], o);
  });
}
// A tray that leans on what is behind it
function tray(kit, rnd, x, z, r) { kit.within([x, 0.004, z], [-0.24, rnd.of(-0.25, 0.25), 0], () => { const g = lathe([[r * 0.98, 0.02], [r, 0.022], [r * 1.01, 0.016], [r * 0.9, 0.002], [r * 0.86, 0.004], [r * 0.45, 0.004], [0, 0.0045]].reverse().map(([a, y]) => [a, y]), 28), uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / r * 0.49, 0.5 + p.getZ(i) / r * 0.49); brass(kit, g, [0, r * 1.01, 0], { id: 'tray', turn: [PI / 2, 0, 0], tint: rnd.pick(['#dcaa52', '#c98a55', '#d9d4c4']) }); brass(kit, new THREE.CircleGeometry(r * 0.99, 28), [0, r * 1.01, -0.001], { turn: PI, tint: '#8a6a38' }); }); }
// Folded cloth: round where it is folded, layers are seen from its sides
function folded(kit, rnd, x, y, z, w, h, d, band, turn) {
  const e = h / 2, line = [[d / 2 - e, -e], [d / 2 - e * 0.3, -e * 0.7], [d / 2, 0], [d / 2 - e * 0.3, e * 0.7], [d / 2 - e, e], [0, e * 1.06], [-d / 2, e * 0.96], [-d / 2, -e]], id = BANDS.indexOf(band), from = rnd(), long = 0.28;
  kit.within([x, y + e, z], turn, () => {
    const g = form((u, v) => { const i = v * 7, a = line[floor(i)], b = line[min(7, floor(i) + 1)], k = i % 1; return [(u - 0.5) * w * (1 + 0.012 * sin(v * 9 + from * 20)), mix(a[1], b[1], k), mix(a[0], b[0], k)]; }, 3, 7), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (id + 0.03 + uv.getX(i) * 0.94) / BANDS.length, SHADED + from + uv.getY(i) * long);
    kit.put('stallCloth', g, [0, 0, 0], { uv: 'own', hit: 'cloth' });
    for (const s of [-1, 1]) { const shape = new THREE.Shape(line.map(([a, b]) => new THREE.Vector2(-s * a, b))), cap = new THREE.ShapeGeometry(shape), q = cap.attributes.uv, p = cap.attributes.position; for (let i = 0; i < q.count; i++) q.setXY(i, p.getX(i) / d + 0.5, clamp(p.getY(i) / h + 0.5)); goods(kit, cap, 'folds', [s * w / 2, 0, 0], { turn: s * PI / 2, tint: TONES[band] }); }
  });
}
const TONES = { red: '#a8392c', blue: '#36546f', saffron: '#cf9330', green: '#5c7a4a', plain: '#d6c6a4', kilim: '#8a3328', zigzag: '#b9652c', print: '#2f6a70' };
function roll(kit, rnd, x, y, z, r, long, band) {
  kit.within([x, y + r, z], [0, rnd.of(-0.05, 0.05), 0], () => {
    const g = new THREE.CylinderGeometry(r, r, long, 14, 1, true).rotateX(PI / 2), uv = g.attributes.uv, id = BANDS.indexOf(band), from = rnd(); for (let i = 0; i < uv.count; i++) uv.setXY(i, (id + 0.03 + uv.getY(i) * 0.94) / BANDS.length, SHADED + from + uv.getX(i) * 2 * PI * r / LONG);
    kit.put('stallCloth', g, [0, 0, 0], { uv: 'own', hit: 'cloth' });
    for (const s of [0, 1]) goods(kit, new THREE.CircleGeometry(r, 14), 'spiral', [0, 0, (s - 0.5) * -long], { turn: s * PI, tint: TONES[band] });
  });
}
// A scarf over the front bar, short enough to see under it
function scarf(kit, rnd, x, band, w = 0.26) {
  const long = rnd.of(0.36, 0.46), phase = rnd() * 9, bar = 2.13 + 0.53 * 0.175 - 0.1 - 0.941;
  const at = (u, v) => { const s = (v - 0.32) * long * 1.5, a = (u - 0.5) * w, fold = 0.016 * sin(a * 48 + phase) + 0.006 * sin(a * 90), d = max(0, abs(s) - 0.05), over = clamp(s / 0.05, -1, 1); return [x + a * (1 - 0.25 * soft(0, 0.1, d) * (1 - d)), bar + 0.036 * cos(max(-1, min(1, s / 0.05)) * PI / 2) - d, 0.655 + 0.037 * sin(max(-1, min(1, s / 0.05)) * PI / 2) + fold * soft(0, 0.08, d) * over]; };
  cloth(kit, rnd, band, at, { wide: w, long: long * 1.5, nu: 10, nv: 9, lit: false, light: (u, v) => 0.95 + 0.12 * sin((u - 0.5) * w * 48 + phase) });
}

const GOODS = {
  spices(kit, rnd) {
    const colors = ['#c9751c', '#9c2f16', '#d9a01f', '#7a5a2c', '#a94a1d', '#6d7a35', '#c9a25c', '#5a2f1c', '#b8431c', '#3f4f78'], from = floor(rnd() * 10), next = i => colors[(from + i * 3) % 10], what = i => ['basket', 'brass', 'clay', 'painted'][(i + from) % 4];
    for (let i = 0; i < 6; i++) bowl(kit, rnd, -0.96 + i * 0.365 + rnd.of(-0.01, 0.01), 0.18 + rnd.of(-0.012, 0.012), 0.165, what(i), next(i), { card: i % 2 === 0, scoop: i % 3 === 1, high: rnd.of(0.62, 0.95) });
    for (let i = 0; i < 4; i++) bowl(kit, rnd, -0.92 + i * 0.42, -0.2 + rnd.of(-0.02, 0.02), 0.19, i % 2 ? 'basket' : 'clay', next(i + 6), { card: i % 2 === 1, scoop: i === 2, high: rnd.of(0.6, 0.85), grain: i % 2 ? 'leaves' : 'grain' });
    kit.within([0.86, 0, -0.1], 0.2, () => scales(kit, rnd));
    for (const x of [-0.86, -0.72, 0.8]) strand(kit, rnd, x + rnd.of(-0.03, 0.03), rnd() < 0.6 ? 'pepper' : 'garlic');
  },
  fruit(kit, rnd) {
    const kinds = Object.keys(FRUIT).map(k => [rnd(), k]).sort((a, b) => a[0] - b[0]).map(k => k[1]);
    [-0.86, -0.3, 0.26].forEach((x, i) => fruitBox(kit, rnd, x, 0.13, 0.52, 0.4, kinds[i]));
    bowl(kit, rnd, 0.8, 0.17, 0.17, 'basket', '#5a3018', { grain: 'dates', card: true, high: 0.7 });
    bowl(kit, rnd, 0.92, -0.2, 0.15, 'clay', '#c4b07a', { grain: 'dates', high: 0.55 });
    const melon = new THREE.SphereGeometry(0.105, 12, 7);
    for (const [x, y] of [[-0.95, 0], [-0.72, 0], [-0.49, 0], [-0.835, 0.17], [-0.2, 0]]) goods(kit, melon, 'melon', [x, y + 0.1, -0.24 + rnd.of(-0.01, 0.01)], { turn: [rnd.of(0.8, 1.6), rnd() * 6, 0], tint: rnd.pick(['#d8c25a', '#7f9a44', '#c9b552']), scale: rnd.of(0.94, 1.08), hit: 'wood' });
    for (const x of [-0.9, 0.7, 0.84]) strand(kit, rnd, x + rnd.of(-0.04, 0.04), rnd() < 0.5 ? 'garlic' : 'pepper');
    kit.within([0.36, 0, -0.24], -0.15, () => scales(kit, rnd));
  },
  brass(kit, rnd) {
    const tones = ['#dba64c', '#c9834e', '#d6d2c6', '#cf9a3f'];
    // A rail at the back, the trays lean on it
    board(kit, rnd, 2.2, 0.05, 0.022, [0, 0.2, -0.375]); for (const x of [-1.02, 0, 1.02]) board(kit, rnd, 0.05, 0.24, 0.022, [x, 0.12, -0.395]);
    [-0.95, -0.52, 0.02, 0.5].forEach((x, i) => tray(kit, rnd, x + rnd.of(-0.02, 0.02), -0.28, [0.17, 0.2, 0.23, 0.18][i]));
    [[-0.98, 0.06, 1], [-0.66, 0.0, 1.25], [-0.36, 0.1, 0.85], [0.42, 0.04, 1.15]].forEach(([x, z, k], i) => teapot(kit, rnd, x, z, k, tones[i]));
    for (let i = 0; i < 4; i++) bowl(kit, rnd, 0.62 + i % 2 * 0.24 + rnd.of(-0.01, 0.01), 0.24 - floor(i / 2) * 0.25, 0.1, i % 3 ? 'painted' : 'brass', ['#d9a01f', '#9c2f16', '#6d7a35', '#c9a25c'][i], { high: 0.4, card: i === 1 });
    // Small cups on their own tray
    brass(kit, lathe([[0, 0.002], [0.13, 0.002], [0.15, 0.012], [0.153, 0.012]], 24), [0.05, 0, 0.16], { id: 'engraved' });
    for (let i = 0; i < 5; i++) { const a = i * 1.257; goods(kit, lathe([[0, 0], [0.016, 0], [0.021, 0.02], [0.026, 0.05], [0.023, 0.05], [0.015, 0.012], [0, 0.01]], 10), 'painted', [0.05 + cos(a) * 0.085, 0.004, 0.16 + sin(a) * 0.085], { turn: a }); }
    for (const [x, k] of [[-0.98, 0.95], [-0.6, 1.1], [0.52, 1.05], [0.9, 0.9]]) lantern(kit, rnd, x, 1.075, 0.655, k);
  },
  textiles(kit, rnd) {
    for (const [x, z, n] of [[-0.92, 0.08, 6], [-0.47, 0.06, 4], [0.45, 0.08, 5], [0.0, -0.16, 7]]) { let y = 0; for (let i = 0; i < n; i++) { const h = rnd.of(0.036, 0.056); folded(kit, rnd, x + rnd.of(-0.012, 0.012), y, z + rnd.of(-0.012, 0.012), rnd.of(0.36, 0.4), h, 0.3, BANDS[(i * 3 + round(x * 9) + 40) % 8], rnd.of(-0.05, 0.05)); y += h * 0.99; } }
    [[0, 0], [1, 0], [2, 0], [0.5, 1], [1.5, 1]].forEach(([i, j], k) => roll(kit, rnd, 0.76 + i * 0.128, j * 0.111, -0.02 + rnd.of(-0.02, 0.02), 0.063, 0.56, BANDS[(k * 5 + 2) % 8]));
    for (const [i, x] of [-0.98, -0.66, 0.66, 0.97].entries()) scarf(kit, rnd, x, ['print', 'saffron', 'zigzag', 'green', 'blue'][(i + floor(rnd() * 5)) % 5]);
    // A carpet over the side of the frame
    const s = rnd() < 0.5 ? -1 : 1, phase = rnd() * 9;
    pole(kit, rnd, [s * 1.2, 0.5, -0.5], [s * 1.2, 0.5, 0.56], 0.02);
    cloth(kit, rnd, 'kilim', (u, v) => { const d = (v - 0.5) * 1.1, a = (u - 0.5) * 0.62, k = clamp(d / 0.04, -1, 1); return [s * 1.2 + 0.03 * sin(k * PI / 2) + k * (0.006 + 0.008 * sin(a * 14 + phase)) * soft(0.05, 0.4, abs(d)), 0.5 + 0.03 * cos(k * PI / 2) - max(0, abs(d) - 0.04), 0.02 + a]; }, { wide: 0.62, long: 1.1, nu: 10, nv: 16, lit: false });
    kit.hide(0.08, 0.5, 0.6, [s * 1.2, 0.02, 0.02]);
  }
};
// Two pans on a beam
function scales(kit, rnd) {
  const tip = rnd.of(-0.06, 0.06);
  brass(kit, lathe([[0, 0], [0.07, 0], [0.072, 0.008], [0.03, 0.02], [0.011, 0.035], [0.009, 0.3], [0.014, 0.31], [0.006, 0.33], [0, 0.335]], 12), [0, 0, 0], { hit: 'metal' });
  kit.within([0, 0.295, 0.012], [0, 0, tip], () => brass(kit, new THREE.BoxGeometry(0.36, 0.012, 0.006), [0, 0, 0]));
  for (const s of [-1, 1]) {
    const x = s * 0.17, y = 0.295 + s * 0.17 * tip, low = y - 0.19;
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; brass(kit, withUv(sweep([[x, y, 0.012], [x + cos(a) * 0.066, low + 0.012, 0.012 + sin(a) * 0.066]].map(V), ring(0.0016, 3))), [0, 0, 0]); }
    brass(kit, lathe([[0, low], [0.04, low + 0.002], [0.062, low + 0.009], [0.07, low + 0.017], [0.067, low + 0.017], [0.038, low + 0.006], [0, low + 0.004]], 14), [x, 0, 0.012]);
  }
}

// ---- Over a door ----
// `high` is under the ends of the beams of the house, they would come out through the cloth
export function awning(kit, rnd, { w = 2.3, deep = 1.2, high = 2.66, low = 2.3, cloth: band = rnd.pick(CLOTHS) } = {}) {
  const phase = rnd() * 9, sag = rnd.of(0.05, 0.09), from = rnd(), s = w / 2, long = hypot(deep, high - low), n = max(2, round(w / 1.15));
  const deepAt = (x, v) => { const f = (x + s) / w * n % 1; return -sag * sin(PI * f) * pow(sin(PI * clamp(v)), 0.7) + 0.006 * sin(x * 19 + phase + 2 * sin(v * 3)) * (0.3 + v) + 0.004 * sin(x * 43 + 5 * v); };
  const at = (u, v) => { const x = (u - 0.5) * w; return [x, mix(high, low, v) + 0.043 + deepAt(x, v), mix(0.03, deep, v) + 0.012 * sin(x * 4 + phase) * v]; };
  cloth(kit, rnd, band, at, { wide: w, long, nu: ceil(w * 13), nv: 10, from, light: (u, v) => { const x = (u - 0.5) * w; return clamp(1.02 + 5 * (deepAt(x, v) - (deepAt(max(-s, x - 0.08), v) + deepAt(min(s, x + 0.08), v)) / 2)) * (1 - 0.22 * soft(0.15, 0, v)); } });
  lobes(kit, rnd, band, u => at(u, 1), { wide: w, from: from + long / LONG });
  // A batten nailed to the wall holds it, poles go through the front edge
  board(kit, rnd, w + 0.06, 0.06, 0.035, [0, high + 0.035, 0.018]);
  for (let i = 0; i < 6; i++) nail(kit, [(i / 5 - 0.5) * (w - 0.1), high + 0.035 + rnd.of(-0.01, 0.01), 0.0362]);
  pole(kit, rnd, [-s - 0.07, low, deep - 0.05], [s + 0.07, low, deep - 0.05], 0.026, { thin: 0.9, bent: 0.004 });
  for (let i = 0; i <= n; i++) { const x = clamp(i / n) * (w - 0.1) - s + 0.05; pole(kit, rnd, [x, high - 0.02, 0.02], [x, low + 0.004, deep - 0.06], 0.018, { bent: 0.004 }); }
  for (const q of [-1, 1]) {
    const x = q * (s - 0.02), foot = low - deep * 0.55;
    pole(kit, rnd, [x, foot, 0.03], [x, low - 0.012, deep - 0.08], 0.023, { thin: 0.9 });
    board(kit, rnd, 0.09, 0.2, 0.03, [x, foot, 0.015], { tint: '#cbb99d' });
    for (const y of [-0.07, 0.07]) nail(kit, [x + 0.02 * q, foot + y, 0.0312]);
    lashing(kit, rnd, [x, low - 0.004, deep - 0.06], [0, 0, PI / 2], 0.033);
    const [, y, z] = at(q < 0 ? 0.02 : 0.98, 1); cord(kit, [[x, y, z], [x + 0.01 * q, low + 0.01, deep + 0.03], [x, low - 0.032, deep - 0.02], [x, low - rnd.of(0.12, 0.2), deep - 0.015]], 0.0045, { seg: 4, n: 1 });
  }
}

// ---- The sail ----
export const sail = (kit, rnd, o) => kit.within([0, 0, 0], 0, () => shade(kit, rnd, o), 'sail');   // too large to be found as one thing without a name
function shade(kit, rnd, { corners, sag = 0.5, cloth: band = 'plain', ropes = [] }) {
  const [a, b, c, d] = corners.map(V), wide = (a.distanceTo(b) + d.distanceTo(c)) / 2, long = (a.distanceTo(d) + b.distanceTo(c)) / 2, phase = rnd() * 9, middle = a.clone().add(b).add(c).add(d).multiplyScalar(0.25), p = new THREE.Vector3(), q = new THREE.Vector3(), size = min(wide, long);
  // Its edges are cut hollow, the wind and its weight make a belly, folds run from the corners where it is pulled
  const at = (u, v) => {
    p.copy(a).lerp(b, u).lerp(q.copy(d).lerp(c, u), v);
    const eu = 4 * u * (1 - u), ev = 4 * v * (1 - v), hollow = 0.055, side = (1 - ev) * eu, end = (1 - eu) * ev;
    p.x += (middle.x - p.x) * hollow * 2 * (side + end) * 0.75; p.z += (middle.z - p.z) * hollow * 2 * (side + end) * 0.75;
    let y = p.y - sag * (eu + ev) / 2;
    for (let i = 0; i < 4; i++) { const x = (i === 0 || i === 3 ? u : 1 - u) * wide, z = (i < 2 ? v : 1 - v) * long, r = hypot(x, z) / size, t = Math.atan2(z, x); y += 0.05 * sin(t * 14 + phase + i) * r * pow(max(0, 1 - r * 1.35), 1.6) * 2.2; }
    y += 0.012 * sin(u * wide * 4.1 + phase + sin(v * 5)) * (eu + ev) / 2;
    return [p.x, y, p.z];
  };
  const pieces = max(1, round(wide / WIDE)), from = rnd();
  cloth(kit, rnd, band, at, { wide, long, nu: pieces * 3, nv: ceil(long / 0.3), from, light: (u, v) => 1 - 0.12 * soft(0.03, 0, min(u, 1 - u, v, 1 - v)) - 0.07 * (0.5 + 0.5 * sin(u * 9 + phase) * sin(v * 7)) });
  // A rope is sewn into the edges
  for (const way of [t => [t, 0], t => [1, t], t => [1 - t, 1], t => [0, 1 - t]]) { const n = 16; kit.put('stallCloth', plainCloth(sweep(Array.from({ length: n + 1 }, (_, i) => V(at(...way(i / n)))), ring(0.013, 5))), [0, 0, 0], { uv: 'own', tint: '#c9b48c' }); }
  corners.forEach((corner, i) => {
    const [u, v] = [[0, 0], [1, 0], [1, 1], [0, 1]][i], here = V(at(u, v)), inside = V(at(mix(u, 0.5, 0.12), mix(v, 0.5, 0.12))), out = here.clone().sub(inside).normalize(), eye = here.clone().addScaledVector(out, 0.045);
    // Three layers in the corner, a ring
    const su = u ? -1 : 1, sv = v ? -1 : 1, wu = 0.5 / wide, wv = 0.5 / long;
    cloth(kit, rnd, band, (m, n) => { const x = at(u + su * wu * m * (1 - n * 0.5), v + sv * wv * n * (1 - m * 0.5)); return [x[0], x[1] + 0.006, x[2]]; }, { wide: 0.5, long: 0.5, nu: 5, nv: 5, bullets: false, light: () => 0.82 });
    const ringed = new THREE.TorusGeometry(0.045, 0.008, 6, 16); ringed.lookAt(V([0, 1, 0]).addScaledVector(out, -out.y)); kit.put('iron', ringed, eye.toArray(), { tint: '#cfc6b8' });
    const tie = ropes[i]; if (!tie) return;
    const start = eye.clone().addScaledVector(out, 0.04), to = V(tie), far = start.distanceTo(to), half = start.clone().lerp(to, 0.5); half.y -= far * 0.015;
    cord(kit, [start.toArray(), half.toArray(), tie], 0.011, { turn: far * 0.2, n: 3, seg: 6 });
    // Its end goes back through the ring and is wound around itself
    const dir = to.clone().sub(start).normalize(), turn = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V([0, 1, 0]), dir), 'YXZ');
    for (const k of [0.1, 0.17]) kit.put('rope', new THREE.CylinderGeometry(0.021, 0.021, 0.05, 7), start.clone().addScaledVector(dir, min(k, far * 0.4)).toArray(), { turn: [turn.x, turn.y, turn.z], tint: '#d5c5a5' });
    const knot = start.clone().addScaledVector(dir, min(0.2, far * 0.5)); cord(kit, [knot.toArray(), [knot.x + 0.02, knot.y - 0.08, knot.z + 0.01], [knot.x + 0.01, knot.y - rnd.of(0.2, 0.34), knot.z]], 0.009, { turn: 0.03 });
  });
}
export function tentPole(kit, rnd, { high = 3.75 } = {}) {
  pole(kit, rnd, [0, -0.1, 0], [0, high, 0], 0.062, { thin: 0.78, seg: 10, bent: 0.02 });
  kit.solid(0.13, high - 0.05, 0.13, [0, 0, 0], 'wood', { shot: false });
  lashing(kit, rnd, [0, high - 0.12, 0], 0, 0.056); lashing(kit, rnd, [0, high - 0.22, 0], 0, 0.056);
  for (let i = 0, n = 6; i < n; i++) { const a = (i + rnd.of(-0.2, 0.2)) / n * 2 * PI, s = rnd.of(0.09, 0.15); kit.put('stone', chamfer(s * 1.4, s, s, s * 0.24), [cos(a) * 0.145, s * 0.3, sin(a) * 0.145], { turn: [rnd.of(-0.3, 0.3), -a + rnd.of(-0.5, 0.5), rnd.of(-0.3, 0.3)], tint: worn(rnd, '#e6dccb', 0.15) }); }
}

// ---- What they are made of ----
// Places in the picture of the goods, [x, y, w, h] from its top
const PLACES = { grain: [0, 0, 512, 512], peel: [512, 0, 256, 256], dates: [768, 0, 256, 256], leaves: [512, 256, 256, 256], melon: [768, 256, 256, 256], weave: [1024, 0, 512, 256], painted: [1024, 256, 512, 256], engraved: [1536, 0, 512, 256], cards: [1536, 256, 256, 256], panes: [1792, 256, 256, 256], tray: [0, 512, 512, 512], folds: [512, 512, 512, 256], spiral: [512, 768, 256, 256], plain: [768, 768, 256, 256] };
const GW = 2048, GH = 1024;
function fit(geo, id) {
  const g = geo.clone(), [x, y, w, h] = PLACES[id], uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + 3 + clamp(uv.getX(i)) * (w - 6)) / GW, 1 - (y + 3 + (1 - clamp(uv.getY(i))) * (h - 6)) / GH);
  return g;
}
function paintGoods(g) {
  const rnd = dice(911), inside = (id, fn) => { const [x, y, w, h] = PLACES[id]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); fn(w, h); g.restore(); }, gray = (v, a = 1) => `rgba(${v},${v},${v},${a})`;
  const fill = (w, h, c) => { g.fillStyle = c; g.fillRect(0, 0, w, h); }, dot = (x, y, r, c, squash = 1, turn = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, r * squash, turn, 0, 7); g.fill(); };
  fill(GW, GH, '#e8e8e8');
  inside('grain', (w, h) => { fill(w, h, gray(222)); for (let i = 0; i < 26; i++) { const x = rnd() * w, y = rnd() * h, r = rnd.of(30, 90), s = g.createRadialGradient(x, y, 0, x, y, r), v = rnd() < 0.5 ? 150 : 255; s.addColorStop(0, gray(v, 0.22)); s.addColorStop(1, gray(v, 0)); g.fillStyle = s; g.fillRect(0, 0, w, h); } for (let i = 0; i < 15000; i++) { g.fillStyle = gray(rnd() < 0.5 ? floor(rnd.of(110, 190)) : 255, rnd.of(0.2, 0.6)); const s = rnd.of(0.8, 2.6); g.fillRect(rnd() * w, rnd() * h, s, s); } });
  inside('peel', (w, h) => { fill(w, h, gray(238)); for (let i = 0; i < 1900; i++) dot(rnd() * w, rnd() * h, rnd.of(0.7, 1.6), gray(190, 0.5)); g.fillStyle = 'rgba(96,110,40,0.8)'; g.fillRect(0, 0, w, 9); g.fillStyle = 'rgba(60,40,20,0.8)'; g.fillRect(0, 0, w, 5); });
  inside('dates', (w, h) => { fill(w, h, gray(70)); for (let i = 0; i < 330; i++) { const x = rnd() * w, y = rnd() * h, t = rnd() * 3, v = floor(rnd.of(150, 235)); dot(x, y + 2, 13, gray(40, 0.55), 0.5, t); dot(x, y, 12, gray(v), 0.45, t); dot(x - 2, y - 2, 6, gray(255, 0.35), 0.25, t); } });
  inside('leaves', (w, h) => { fill(w, h, gray(120)); for (let i = 0; i < 1500; i++) { const t = rnd() * 3; dot(rnd() * w, rnd() * h, rnd.of(4, 9), gray(floor(rnd.of(120, 255)), 0.9), 0.3, t); } });
  inside('melon', (w, h) => { fill(w, h, gray(225)); for (let i = 0; i < 10; i++) { g.strokeStyle = gray(150, 0.55); g.lineWidth = 5; g.beginPath(); for (let y = 0; y <= h; y += 8) g.lineTo((i + 0.5) * w / 10 + 2.5 * sin(y * 0.11 + i), y); g.stroke(); } g.strokeStyle = gray(255, 0.4); g.lineWidth = 0.9; for (let i = 0; i < 420; i++) { const x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd.of(-9, 9), y + rnd.of(-9, 9)); g.stroke(); } });
  inside('weave', (w, h) => { fill(w, h, gray(60)); const nx = 40, ny = 14; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = i * w / nx, y = j * h / ny, s = g.createLinearGradient(x, 0, x + w / nx, 0), up = (i + j) % 2; const v = floor(rnd.of(195, 250)); if (up) { s.addColorStop(0, gray(110)); s.addColorStop(0.5, gray(v)); s.addColorStop(1, gray(110)); g.fillStyle = s; g.fillRect(x - 1, y + 1, w / nx + 2, h / ny - 2); } else { g.fillStyle = gray(v - 60); g.fillRect(x + 3, y - 1, w / nx - 6, h / ny + 2); } } for (const y of [h * 0.62, h * 0.66]) { g.fillStyle = 'rgba(120,40,24,0.55)'; g.fillRect(0, y, w, h / ny / 2); } });
  // Glazed by hand: white with blue and a line of rust
  inside('painted', (w, h) => { fill(w, h, '#ece6d6'); g.fillStyle = '#28507f'; g.fillRect(0, h * 0.3, w, 7); g.fillRect(0, h * 0.72, w, 9); g.fillStyle = '#a4542c'; g.fillRect(0, h * 0.77, w, 4); g.fillRect(0, h * 0.27, w, 4); for (let i = 0; i < 12; i++) { const x = (i + 0.5) * w / 12, y = h * 0.5; g.fillStyle = i % 2 ? '#28507f' : '#3f7f86'; g.beginPath(); g.moveTo(x, y - 40); g.lineTo(x + 17, y); g.lineTo(x, y + 40); g.lineTo(x - 17, y); g.fill(); dot(x, y, 7, '#ece6d6'); dot(x + w / 24, y, 5, '#a4542c'); } for (let i = 0; i < 160; i++) dot(rnd() * w, rnd() * h, rnd.of(0.5, 1.6), 'rgba(80,60,40,0.35)'); });
  inside('engraved', (w, h) => { fill(w, h, gray(228)); g.strokeStyle = gray(105, 0.85); g.lineWidth = 2; for (const y of [0.2, 0.26, 0.58, 0.64]) { g.beginPath(); g.moveTo(0, y * h); g.lineTo(w, y * h); g.stroke(); } for (let i = 0; i < 16; i++) { const x = (i + 0.5) * w / 16; g.beginPath(); g.ellipse(x, h * 0.42, 12, 34, 0, 0, 7); g.stroke(); g.beginPath(); g.ellipse(x + w / 32, h * 0.42, 5, 14, 0, 0, 7); g.stroke(); g.beginPath(); g.arc(x, h * 0.74, 14, 0, PI); g.stroke(); } for (let i = 0; i < 60; i++) dot(rnd() * w, rnd() * h, rnd.of(4, 18), gray(90, 0.07)); });
  inside('tray', (w, h) => { fill(w, h, gray(226)); g.translate(w / 2, h / 2); g.strokeStyle = gray(95, 0.85); g.lineWidth = 2; for (const r of [30, 60, 66, 128, 134, 196, 202, 236]) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); } for (let i = 0; i < 24; i++) { g.save(); g.rotate(i * PI / 12); g.beginPath(); g.ellipse(0, -97, 9, 28, 0, 0, 7); g.stroke(); g.beginPath(); g.ellipse(0, -165, 14, 27, 0, 0, 7); g.stroke(); if (i % 3 === 0) { g.beginPath(); g.ellipse(0, -45, 6, 14, 0, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(0, -204); g.lineTo(12, -232); g.lineTo(-12, -232); g.closePath(); g.stroke(); g.restore(); } for (let i = 0; i < 40; i++) dot(rnd.of(-250, 250), rnd.of(-250, 250), rnd.of(6, 30), gray(80, 0.06)); });
  // Prices written with a brush
  inside('cards', (w, h) => { ['5', '12', '8', '20'].forEach((text, i) => { const x = i % 2 * w / 2, y = floor(i / 2) * h / 2; g.fillStyle = ['#e9dcb8', '#e2d2a6', '#ece3c8', '#dccb9c'][i]; g.fillRect(x, y, w / 2, h / 2); g.strokeStyle = 'rgba(120,80,40,0.35)'; g.lineWidth = 3; g.strokeRect(x + 5, y + 5, w / 2 - 10, h / 2 - 10); g.save(); g.translate(x + w / 4, y + h / 4 + 4); g.rotate(rnd.of(-0.08, 0.08)); g.fillStyle = i % 2 ? '#7c1f16' : '#2a2320'; g.font = 'italic 900 84px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 0, 0); g.restore(); }); });
  inside('panes', (w, h) => { fill(w, h, gray(215)); for (let i = 0; i < 6; i++) { const x = (i + 0.5) * w / 6; g.strokeStyle = gray(50); g.lineWidth = 3; g.beginPath(); g.ellipse(x, h / 2, 15, 78, 0, 0, 7); g.stroke(); g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.moveTo(x - w / 12, h / 2); g.lineTo(x + w / 12, h / 2); g.stroke(); const s = g.createRadialGradient(x, h / 2, 2, x, h / 2, 60); s.addColorStop(0, gray(255, 0.8)); s.addColorStop(1, gray(255, 0)); g.fillStyle = s; g.fillRect(x - w / 12, 0, w / 6, h); } });
  inside('folds', (w, h) => { fill(w, h, gray(205)); for (let y = 0; y < h; y += 256 / 7) { g.fillStyle = gray(70, 0.85); g.fillRect(0, y, w, 7); g.fillStyle = gray(255, 0.4); g.fillRect(0, y + 14, w, 9); } for (let i = 0; i < 900; i++) { g.fillStyle = gray(rnd() < 0.5 ? 90 : 255, 0.14); g.fillRect(rnd() * w, rnd() * h, rnd.of(1, 3), rnd.of(4, 20)); } });
  inside('spiral', (w, h) => { fill(w, h, gray(215)); g.strokeStyle = gray(70, 0.9); g.lineWidth = 5; g.beginPath(); for (let t = 0; t < 7.4 * 2 * PI; t += 0.12) { const r = 6 + t * 2.6; g.lineTo(w / 2 + cos(t) * r, h / 2 + sin(t) * r); } g.stroke(); dot(w / 2, h / 2, 9, gray(40)); });
  inside('plain', (w, h) => { fill(w, h, gray(236)); for (let i = 0; i < 90; i++) dot(rnd() * w, rnd() * h, rnd.of(3, 26), gray(rnd() < 0.5 ? 120 : 255, 0.07)); for (let i = 0; i < 500; i++) dot(rnd() * w, rnd() * h, rnd.of(0.5, 1.4), gray(110, 0.3)); });
}
// Bumps from how bright a picture is, half as large as it
function bumped(g, w, h, much, paint, scale) {
  g.save(); g.scale(scale, scale); paint(g); g.restore();
  const from = g.getImageData(0, 0, w, h).data, out = g.createImageData(w, h), d = out.data, at = (x, y) => { const i = (((y + h) % h) * w + (x + w) % w) * 4; return (from[i] + from[i + 1] + from[i + 2]) / 765; };
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const a = (at(x - 1, y) - at(x + 1, y)) * much, b = (at(x, y + 1) - at(x, y - 1)) * much, k = 127 / hypot(a, b, 1); d[i] = 128 + a * k; d[i + 1] = 128 + b * k; d[i + 2] = 128 + k; d[i + 3] = 255; }
  g.putImageData(out, 0, 0);
}

// Eight cloths beside each other, each as wide as one length of it, cream at both edges where it is sewn
function paintCloth(g, W, H) {
  const B = W / BANDS.length, rnd = dice(2027), cream = '#e6d9ba';
  const stripes = list => (x0) => { for (const [from, to, color] of list) { g.fillStyle = color; g.fillRect(x0 + from * B, 0, (to - from) * B, H); } };
  const rhomb = (x, y, w, h, color) => { g.fillStyle = color; g.beginPath(); g.moveTo(x, y - h); g.lineTo(x + w, y); g.lineTo(x, y + h); g.lineTo(x - w, y); g.fill(); };
  const paint = {
    red: stripes([[0.09, 0.4, '#a92f22'], [0.44, 0.46, '#7d2219'], [0.54, 0.56, '#7d2219'], [0.6, 0.91, '#a92f22']]),
    blue: stripes([[0.08, 0.24, '#2f5377'], [0.33, 0.49, '#2f5377'], [0.51, 0.67, '#2f5377'], [0.76, 0.92, '#2f5377'], [0.28, 0.29, '#6f8da0'], [0.71, 0.72, '#6f8da0']]),
    saffron: stripes([[0.06, 0.94, '#d99a35'], [0.2, 0.24, '#a44a20'], [0.27, 0.285, '#f0d48c'], [0.48, 0.52, '#a44a20'], [0.715, 0.73, '#f0d48c'], [0.76, 0.8, '#a44a20']]),
    green: stripes([[0.09, 0.3, '#58764a'], [0.36, 0.38, '#3f5838'], [0.42, 0.58, '#58764a'], [0.62, 0.64, '#3f5838'], [0.7, 0.91, '#58764a']]),
    plain: stripes([[0.07, 0.085, '#b79a68'], [0.1, 0.105, '#b79a68'], [0.915, 0.93, '#b79a68']]),
    kilim(x) {
      g.fillStyle = '#7c241c'; g.fillRect(x + 6, 0, B - 12, H); g.fillStyle = '#1f2f4a'; g.fillRect(x + 14, 0, 26, H); g.fillRect(x + B - 40, 0, 26, H);
      for (let y = 0; y < H; y += 32) for (const s of [27, B - 27]) rhomb(x + s, y + 16, 10, 13, y / 32 % 2 ? '#d2b583' : '#c0762c');
      for (let i = 0; i < 6; i++) { const y = (i + 0.5) * H / 6; [[78, 80, '#1f2f4a'], [66, 67, '#d2b583'], [56, 56, '#8f2c20'], [38, 38, '#c0762c'], [20, 20, '#1f2f4a'], [8, 8, '#e2cfa2']].forEach(([w, h, c]) => rhomb(x + B / 2, y, w, h, c)); for (const s of [52, B - 52]) { rhomb(x + s, y - H / 12, 9, 24, '#d2b583'); rhomb(x + s, y - H / 12, 5, 14, '#3e6b62'); } }
    },
    zigzag(x) { const c = ['#b9552a', '#e0b65c', '#6b2b22', '#d9cba6', '#3c6a6c', '#d08a35']; g.save(); g.beginPath(); g.rect(x + 7, 0, B - 14, H); g.clip(); const n = H / (128 / 3); for (let i = -2; i < n + 2; i++) { g.fillStyle = c[((i % 6) + 6) % 6]; g.beginPath(); const y = i * 128 / 3, k = 8; for (let j = 0; j <= k; j++) g.lineTo(x + j * B / k, y + (j % 2) * 30); for (let j = k; j >= 0; j--) g.lineTo(x + j * B / k, y + 44 + (j % 2) * 30); g.fill(); } g.restore(); },
    print(x) { g.fillStyle = '#25646b'; g.fillRect(x + 8, 0, B - 16, H); for (let j = 0; j < 32; j++) for (let i = 0; i < 7; i++) { const cx = x + 32 + i * 32 + (j % 2) * 16 - 8, cy = j * 32 + 16; if (cx > x + B - 20) continue; g.fillStyle = '#e4d3a4'; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(cx + cos(k * 1.257) * 6, cy + sin(k * 1.257) * 6, 4, 2.6, k * 1.257, 0, 7); g.fill(); } g.fillStyle = '#c9632c'; g.beginPath(); g.arc(cx, cy, 2.4, 0, 7); g.fill(); } }
  };
  g.fillStyle = cream; g.fillRect(0, 0, W, H);
  BANDS.forEach((name, i) => paint[name](i * B));
  g.fillStyle = 'rgba(222,196,150,0.17)'; g.fillRect(0, 0, W, H);   // years in the sun
  // Faded in spots, dust, threads of the weave, the seam
  for (let i = 0; i < 150; i++) { const x = rnd() * W, y = rnd() * H, r = rnd.of(20, 120), light = rnd() < 0.6, k = rnd.of(0.05, 0.16); for (const q of [0, H, -H]) { const s = g.createRadialGradient(x, y + q, 0, x, y + q, r); s.addColorStop(0, light ? `rgba(240,222,184,${k})` : `rgba(74,52,30,${k})`); s.addColorStop(1, light ? 'rgba(240,222,184,0)' : 'rgba(74,52,30,0)'); g.fillStyle = s; g.fillRect(x - r, y + q - r, 2 * r, 2 * r); } }
  for (let i = 0; i < 9000; i++) { const v = rnd() < 0.5 ? '40,28,18' : '255,246,224'; g.fillStyle = `rgba(${v},${rnd.of(0.03, 0.08)})`; if (rnd() < 0.5) g.fillRect(rnd() * W, rnd() * H, 1, rnd.of(6, 34)); else g.fillRect(rnd() * W, rnd() * H, rnd.of(6, 34), 1); }
  for (let i = 0; i < BANDS.length; i++) for (let y = 0; y < H; y += 8) { g.fillStyle = 'rgba(84,58,36,0.75)'; g.fillRect(i * B + 8, y, 1.5, 5); g.fillRect((i + 1) * B - 9, y + 3, 1.5, 5); }
}
// The threads, and folds that never got out of it
function weaveBumps(g, n) {
  const out = g.createImageData(n, n), d = out.data, r = dice(5), cells = Float32Array.from({ length: 64 }, r), at = (x, y) => { const i = floor(x), j = floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), w = b * b * (3 - 2 * b), c = (p, q) => cells[(q % 8) * 8 + p % 8]; return mix(mix(c(i, j), c(i + 1, j), u), mix(c(i, j + 1), c(i + 1, j + 1), u), w); };
  const h = Float32Array.from({ length: n * n }, (_, k) => { const x = k % n, y = floor(k / n), over = (floor(x / 4) + floor(y / 4)) % 2; return 1.1 * at(x / n * 8, y / n * 8) * 8 + (over ? sin((x % 4 + 0.5) / 4 * PI) : sin((y % 4 + 0.5) / 4 * PI)) * 0.55; });
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i += 4) { const a = (h[y * n + (x + n - 1) % n] - h[y * n + (x + 1) % n]) * 0.8, b = (h[(y + 1) % n * n + x] - h[(y + n - 1) % n * n + x]) * 0.8, k = 127 / hypot(a, b, 1); d[i] = 128 + a * k; d[i + 1] = 128 + b * k; d[i + 2] = 128 + k; d[i + 3] = 255; }
  g.putImageData(out, 0, 0);
}
// sun = the way to it. Cloth lets its light through: the lower side glows with its own colour, more where it lies across the light, so folds are seen from below
export function stallMaterials(sun) {
  const over = (t, u = 1, v = 1) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(u, v); return t; }, m = {};
  const map = over(canvasTexture(2048, 1024, paintCloth)), threads = over(canvasTexture(256, 256, weaveBumps, { srgb: false }), 32, 16);
  m.stallCloth = new THREE.MeshStandardMaterial({ map, normalMap: threads, normalScale: new THREE.Vector2(0.4, 0.4), roughness: 0.93, side: THREE.DoubleSide, vertexColors: true });
  const way = [...sun].map(v => v.toFixed(4)).join();
  m.stallCloth.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
if (vMapUv.y < ${(SHADED - 1).toFixed(1)}) { float through = max(0.0, -dot(inverseTransformDirection(normal, viewMatrix), vec3(${way}))); totalEmissiveRadiance += diffuseColor.rgb * mix(vec3(1.0, 0.86, 0.66), diffuseColor.rgb, 0.35) * through * 1.15; }`);
  };
  m.stallCloth.customProgramCacheKey = () => 'cloth of stalls ' + way;
  const goodsMap = canvasTexture(GW, GH, paintGoods), relief = canvasTexture(GW / 2, GH / 2, (g, w, h) => bumped(g, w, h, 1.5, paintGoods, 0.5), { srgb: false });
  m.stallGoods = new THREE.MeshStandardMaterial({ map: goodsMap, normalMap: relief, normalScale: new THREE.Vector2(0.8, 0.8), roughness: 0.68, side: THREE.DoubleSide, vertexColors: true });
  m.stallBrass = new THREE.MeshStandardMaterial({ map: goodsMap, normalMap: relief, normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.34, metalness: 0.95, side: THREE.DoubleSide, vertexColors: true });
  return m;
}
