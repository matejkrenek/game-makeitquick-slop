// The well in the middle of Desert town: a ring of old sandstone with a band of glazed tiles, its rim worn by ropes, a windlass between two posts, a bucket of staves over the water, and what people left there.
//   well(kit, rnd)     around [0, 0, 0] on the ground, posts at both ends of x. 2.7 m across with the paving, people meet a ring 2.24 m across and 0.88 m high
//   wellMaterials()    `wellstone` and `wellglaze`. The rest is from the map: wood, iron, rope, jar, sack, water
// All of one material is one shape before it goes to the kit: the squares of a map meet in its middle and would cut it into four. At most 24 000 triangles, createAfar() makes simpler shapes of the whole thing
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { bend, corners, ring, sweep } from '../../../arena/maps/shapes.js';
import { photo } from '../surfaces/photo.js';

const { PI, sin, cos, abs, max, min, floor, round, hypot, atan2 } = Math, v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const INSIDE = 0.78, OUTSIDE = 1.1, COURSE = 0.172, TILES = 4 * COURSE, CAP = 0.775, TOP = 0.88, WATER = 0.17;   // m
const POST = 0.98, AXLE = 1.62, DRUM = 0.075, BEAM = 2.2;
const SURFACE = { wellstone: 'clay', wellglaze: 'clay', wood: 'wood', iron: 'metal', jar: 'clay', sack: 'cloth' };

export function wellMaterials() {
  const m = { wellstone: photo('rough', { metres: 1.1, tone: [0.76, 0.655, 0.51], close: 0.6 }), wellglaze: new THREE.MeshStandardMaterial({ roughness: 0.24, envMapIntensity: 0.8 }) };
  for (const name in m) { m[name].name = name; m[name].vertexColors = true; }
  return m;
}

export function well(kit, rnd) {
  const q = pile();
  paving(q, rnd); wall(q, rnd); tiles(q, rnd); rim(q, rnd); water(q);
  frame(q, rnd); windlass(q, rnd); bucket(q); left(q, rnd);
  q.finish(kit);
  // People get on the whole ring as on a box, as before. Cases fall on the stones, not on the air between them
  for (const [w, d] of [[1.64, 2.24], [2.24, 1.64]]) kit.solid(w, TOP, d, [0, 0, 0], 'clay', { shot: false });
  for (const [w, d, x, z] of [[1.64, 0.32, 0, 0.94], [1.64, 0.32, 0, -0.94], [0.32, 1.64, 0.94, 0], [0.32, 1.64, -0.94, 0]]) kit.solid(w, TOP, d, [x, 0, z], 'clay', { shot: false, cases: true });
  for (const s of [-1, 1]) kit.solid(0.13, BEAM - TOP + 0.06, 0.13, [s * POST, TOP, 0], 'wood', { shot: false, cases: true });
}

// ---- Tools ----
// Shapes wait here, each with its colours and its place in the picture, until all of one material are one
function pile() {
  const piles = {}, at4 = new THREE.Matrix4(), c = new THREE.Color();
  // paint(color, x, y, z, up) changes the colour of a corner, up = how much it faces the sky. grain = the axis its fibres go along, before it is turned
  const add = (name, geo, at = [0, 0, 0], { turn = [0, 0, 0], tint = '#fff', paint = null, grain = null, hit = true } = {}) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(), own = g.attributes.color;
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k);
    g.clearGroups();
    if (grain !== null) picture(g, grain, piles[name]?.length * 0.377 || 0);
    g.applyMatrix4(at4.makeRotationFromEuler(new THREE.Euler(...(Array.isArray(turn) ? turn : [0, turn, 0]), 'YXZ')).setPosition(...at));
    if (grain === null) picture(g, -1, 0);
    const { position: p, normal: n } = g.attributes, list = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { c.set(tint); if (own) { c.r *= own.getX(i); c.g *= own.getY(i); c.b *= own.getZ(i); } paint?.(c, p.getX(i), p.getY(i), p.getZ(i), n.getY(i)); c.toArray(list, i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(list, 3));
    (piles[name + (hit ? '' : ' ')] ??= []).push(g);
  };
  return { add, finish(kit) { for (const key in piles) { const name = key.trim(); kit.put(name, mergeGeometries(piles[key]), [0, 0, 0], { uv: 'own', hit: key === name && SURFACE[name] || null }); for (const g of piles[key]) g.dispose(); } } };
}
// Metres of the picture by the way a triangle faces, `long` = the axis that goes along u
const a3 = v3(), b3 = v3(), p3 = v3();
function picture(g, long, shift) {
  const p = g.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i += 3) {
    p3.fromBufferAttribute(p, i); a3.fromBufferAttribute(p, i + 1).sub(p3); b3.fromBufferAttribute(p, i + 2).sub(p3); a3.cross(b3);
    const [x, y, z] = a3.toArray().map(abs), side = x > y && x > z ? 0 : y > z ? 1 : 2;
    let u = side === 0 ? 2 : 0, v = side === 1 ? 2 : 1;
    if (v === long) [u, v] = [v, u];
    for (let k = i; k < i + 3; k++) { uv[k * 2] = p.getComponent(k, u) + shift; uv[k * 2 + 1] = p.getComponent(k, v) + shift * 1.7; }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}
const dot = (x, y, z) => { const s = sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - floor(s); }, ease = k => k * k * (3 - 2 * k);
function noise(x, y, z) {   // 0 to 1
  const i = floor(x), j = floor(y), k = floor(z), u = ease(x - i), v = ease(y - j), w = ease(z - k), l = (a, b, t) => a + (b - a) * t, row = (b, c) => l(dot(i, b, c), dot(i + 1, b, c), u);
  return l(l(row(j, k), row(j + 1, k), v), l(row(j, k + 1), row(j + 1, k + 1), v), w);
}
const SAND = new THREE.Color('#d6b98e'), DAMP = new THREE.Color('#4a4a38'), clamp = v => max(0, min(1, v));
const cuts = (n, e) => [0, e, ...Array.from({ length: n - 1 }, (_, i) => e + (1 - 2 * e) * (i + 1) / n), 1 - e, 1];
// A cut stone w x h x d around its middle, its edges broken by e. nx, ny, nz = parts between the edges, or a list of cuts from 0 to 1. bare = sides that nobody sees, of them only what is at the front and at the back is drawn: 'x', 'y+', 'y-', 'z-'...
// move(p) puts a corner elsewhere. A corner is moved once for all sides, so the stone stays closed where it is whole
function stone([w, h, d], [nx, ny, nz], e, bare, move) {
  const size = [w, h, d], lines = [nx, ny, nz].map((n, i) => Array.isArray(n) ? [0, e / size[i], ...n, 1 - e / size[i], 1] : cuts(n, min(0.3, e / size[i]))), pos = [], index = [], known = new Map();
  const corner = (...at) => {
    const key = at.join();
    if (!known.has(key)) {
      const edge = at.map((v, i) => v === 0 || v === lines[i].length - 1), n = edge.filter(Boolean).length, p = v3(...at.map((v, i) => { const k = lines[i][v]; return (k - 0.5) * size[i] - (edge[i] && n > 1 ? Math.sign(k - 0.5) * e * (n > 2 ? 0.55 : 0.36) : 0); }));
      move(p); known.set(key, pos.length / 3); pos.push(p.x, p.y, p.z);
    }
    return known.get(key);
  };
  for (let a = 0; a < 3; a++) for (const s of [0, 1]) {
    const u = (a + 1) % 3, v = (a + 2) % 3, end = s ? lines[a].length - 1 : 0, hidden = bare.some(b => b[0] === 'xyz'[a] && (!b[1] || (b[1] === '+') === !!s)), U = lines[u].length - 1, V = lines[v].length - 1;
    const at = (i, j) => { const p = [0, 0, 0]; p[a] = end; p[u] = i; p[v] = j; return corner(...p); };
    for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) {
      if (hidden && (v === 2 ? j && j < V - 1 : u === 2 ? i && i < U - 1 : i && j && i < U - 1 && j < V - 1)) continue;
      const [A, B, C, D] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
      s ? index.push(A, B, C, A, C, D) : index.push(A, C, B, A, D, C);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals();
  return g;
}
// From a straight stone to one of a ring: x runs around, z out of the middle
const around = (p, a, r) => { const t = a + p.x / r, R = r + p.z; p.x = sin(t) * R; p.z = cos(t) * R; };
const lathe = (profile, seg) => toCreasedNormals(new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p)), seg), 0.7);
// A turned thing whose axis is x
const lying = (profile, seg) => lathe(profile, seg).rotateZ(-PI / 2);
// Rope through points: its strands are only light and dark, in a spiral
function rope(q, points, r = 0.011, { seg = 6, tint = '#fff', hit = false } = {}) {
  const g = sweep(points, ring(r, seg)), n = g.attributes.position.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const j = i % seg, k = floor(i / seg), v = i < points.length * seg ? 0.72 + 0.42 * (0.5 + 0.5 * sin((j / seg - k * 0.31) * 2 * PI)) : 0.8; col.fill(v, i * 3, i * 3 + 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  q.add('rope', g, [0, 0, 0], { tint, hit });
}
// A beam of old wood along y, hewn by hand: never quite straight, its ends grey and split
function beam(q, rnd, w, d, long, at, { turn = 0, tint = '#fff', n = 5, r = 0.014, rough = 0.004 } = {}) {
  const seed = rnd() * 90, section = corners(w, d, r, 1), g = toCreasedNormals(sweep(Array.from({ length: n + 1 }, (_, i) => v3((noise(i * 0.9, seed, 0) - 0.5) * rough * 2.4, long * i / n, (noise(i * 0.9, seed, 5) - 0.5) * rough * 2.4)), section, { up: [0, 0, 1], size: i => 1 + (noise(i * 1.3, seed, 9) - 0.5) * rough * 16 }), 0.6);
  q.add('wood', g, at, { turn, tint, grain: 1, paint: (c, x, y, z, up) => { c.multiplyScalar(0.84 + 0.3 * noise(x * 9 + seed, y * 9, z * 9)); if (up > 0.7) c.lerp(SAND, 0.3); } });
}
const bolt = (q, at, turn, r = 0.013) => q.add('iron', new THREE.CylinderGeometry(r * 0.7, r, r * 0.8, 6), at, { turn, hit: false });

// ---- Stone ----
// Weather of all stones: sand at the foot and on what faces the sky, damp and a green line inside over the water, dark in the joints
const weather = light => (c, x, y, z, up) => {
  const r = hypot(x, z), n = noise(x * 5, y * 5, z * 5), inner = clamp((INSIDE + 0.12 - r) / 0.06);
  c.multiplyScalar(light * (0.82 + 0.34 * n));
  c.lerp(SAND, 0.6 * (1 - inner) * clamp(1 - (y - 0.03) / (0.1 + 0.2 * n)) + 0.3 * clamp((up - 0.6) * 3) * n);
  if (inner) { c.multiplyScalar(1 - inner * 0.62 * clamp((TOP - y) / 0.5)); c.lerp(DAMP, inner * 0.75 * clamp(1 - (y - WATER - 0.05 - 0.12 * n) / 0.16)); }
};
const TONES = ['#fff', '#f0e4d2', '#dfcdb2', '#f8eee0', '#d2bfa2', '#e6d0b4'];

function wall(q, rnd) {
  // What is seen through the joints
  q.add('wellstone', new THREE.CylinderGeometry(OUTSIDE - 0.035, OUTSIDE - 0.035, CAP, 28, 1, true).translate(0, CAP / 2, 0), [0, 0, 0], { tint: '#6d5538' });
  const back = new THREE.CylinderGeometry(INSIDE + 0.03, INSIDE + 0.03, CAP, 24, 1, true); back.index.array.reverse(); back.computeVertexNormals();
  q.add('wellstone', back, [0, CAP / 2, 0], { tint: '#2f271c' });
  const lip = new THREE.CylinderGeometry(INSIDE + 0.012, INSIDE + 0.012, CAP - TILES + 0.012, 30, 1, true); lip.index.array.reverse(); lip.computeVertexNormals();
  q.add('wellstone', lip, [0, (CAP + TILES) / 2, 0], { tint: '#d6bd9a', paint: weather(0.8) });
  // Mortar between the stones of the rim
  q.add('wellstone', new THREE.LatheGeometry([[INSIDE, CAP], [INSIDE, TOP - 0.026], [OUTSIDE - 0.02, TOP - 0.026], [OUTSIDE - 0.02, CAP]].reverse().map(p => new THREE.Vector2(...p)), 30), [0, 0, 0], { tint: '#7d6444' });
  const deep = OUTSIDE - INSIDE, mid = (OUTSIDE + INSIDE) / 2;
  for (let j = 0; j < 4; j++) {
    // Stones of a course are never equally long
    const n = 13 + j % 2, parts = Array.from({ length: n }, () => rnd.of(0.74, 1.26)), all = parts.reduce((a, b) => a + b); let a = rnd() * 2 * PI;
    for (const part of parts) {
      const long = part / all * 2 * PI, seed = rnd() * 99, out = rnd.of(-0.012, 0.016), h = COURSE - 0.007, w = long * mid - 0.009, chip = rnd() < 0.4 ? rnd.of(0.015, 0.04) : 0, corner = [rnd() < 0.5 ? -1 : 1, rnd() < 0.5 ? -1 : 1];
      const g = stone([w, h, deep], [3, 1, 1], 0.022, j ? ['x', 'y'] : ['x', 'y', 'z-'], p => {
        const lump = noise(p.x * 13 + seed, p.y * 13, p.z * 9) - 0.5, off = clamp(1 - hypot(p.x - corner[0] * w / 2, p.y - corner[1] * h / 2) / 0.09);
        p.y += lump * 0.007; p.z += Math.sign(p.z) * (lump * 0.026 - (p.z > 0 ? chip * off : 0)) + (p.z > 0 ? out : 0);
        around(p, a + long / 2, mid);
      });
      q.add('wellstone', g, [0, (j + 0.5) * COURSE, 0], { tint: rnd.pick(TONES), paint: weather(rnd.of(0.82, 1.04)) });
      a += long;
    }
  }
}
// Small glazed tiles under the rim, blue as the doors of the town. Some have fallen off
function tiles(q, rnd) {
  const n = 76, h = CAP - TILES, y = TILES + h / 2, w = 2 * PI * OUTSIDE / n - 0.007, e = 0.007;
  q.add('wellstone', new THREE.CylinderGeometry(OUTSIDE - 0.012, OUTSIDE - 0.012, h, 38, 1, true), [0, y, 0], { tint: '#d8c4a0', paint: (c, x, y, z) => c.multiplyScalar(0.75 + 0.35 * noise(x * 14, y * 14, z * 14)) });
  for (let i = 0; i < n; i++) {
    const a = (i + 0.5) / n * 2 * PI, k = noise(cos(a) * 2.2 + 7, sin(a) * 2.2, 3);
    if (k > 0.74 || rnd() < 0.05) continue;
    const c = i % 4 === 0 ? '#e6d9b8' : i % 4 === 2 ? '#123f78' : '#168086', g = toCreasedNormals(new THREE.CylinderGeometry((w / 2 - e) * Math.SQRT2, w / 2 * Math.SQRT2, 0.012, 4, 1, false).rotateY(PI / 4).scale(1, 1, (h - 0.012) / w).rotateX(PI / 2), 0.2);
    q.add('wellglaze', g, [sin(a) * (OUTSIDE - 0.006), y + rnd.of(-0.002, 0.002), cos(a) * (OUTSIDE - 0.006)], { turn: [rnd.of(-0.05, 0.05), a, rnd.of(-0.03, 0.03)], tint: c, paint: c => c.multiplyScalar(0.8 + 0.4 * dot(i, 3, 1)) });
  }
}
// Large flat stones on the top. Two hundred years of ropes have cut into their inner edge, most at the sides without posts
function rim(q, rnd) {
  const n = 10, r = (INSIDE + OUTSIDE) / 2 - 0.005, deep = OUTSIDE - INSIDE + 0.08, h = TOP - CAP, long = 2 * PI / n, w = long * r - 0.01;
  const grooves = [0.12, -0.14, 0.33, -0.42, PI - 0.1, PI + 0.17, PI - 0.36, 1.05, -1.2].map(a => ({ a, deep: rnd.of(0.022, 0.044), wide: rnd.of(0.015, 0.022) }));
  for (let i = 0; i < n; i++) {
    const a = (i + 0.5) * long - long / 2, seed = rnd() * 99, near = grooves.map(g => ({ ...g, x: (((g.a - a) % (2 * PI) + 3 * PI) % (2 * PI) - PI) * r })).filter(g => abs(g.x) < w / 2 - 0.05);
    const across = [...new Set([0.2, 0.4, 0.6, 0.8, ...near.flatMap(g => [-2, -1, 0, 1, 2].map(k => (g.x + k * g.wide) / w + 0.5))].map(k => round(k * 500) / 500))].filter(k => k > 0.06 && k < 0.94).sort((a, b) => a - b).filter((k, i, l) => !i || k - l[i - 1] > 0.008);
    const chip = { x: rnd.of(-0.4, 0.4) * w, deep: rnd() < 0.6 ? rnd.of(0.015, 0.045) : 0 };
    const g = stone([w, h, deep], [across, 1, [0.2, 0.36, 0.6, 0.8]], 0.02, ['x', 'y-'], p => {
      const lump = noise(p.x * 9 + seed, p.y * 9, p.z * 9) - 0.5, inner = clamp((-p.z - 0.02) / (deep / 2 - 0.02)), top = p.y > 0 ? 1 : 0, x = p.x;
      p.y += lump * 0.01 - top * 0.012 * inner * inner;
      p.z += Math.sign(p.z) * (lump * 0.022 - (p.z > 0 ? chip.deep * clamp(1 - abs(x - chip.x) / 0.08) : 0));
      for (const g of near) { const k = Math.exp(-(((x - g.x) / g.wide) ** 2)) * inner; p.y -= top * g.deep * k; p.z += k * g.deep * 0.8 * (0.4 + 0.6 * top); }
      around(p, a, r);
    });
    const dull = weather(rnd.of(0.92, 1.08));
    q.add('wellstone', g, [0, CAP + h / 2 + rnd.of(-0.003, 0.003), 0], { tint: rnd.pick(TONES), paint: (c, x, y, z, up) => { dull(c, x, y, z, up); if (hypot(x, z) < r - 0.06) c.multiplyScalar(1 - 0.35 * near.reduce((s, g) => max(s, Math.exp(-(((((atan2(x, z) - a + 3 * PI) % (2 * PI) - PI) * r - g.x) / g.wide / 1.4) ** 2))), 0)); } });
  }
}
// Flat stones around its foot, half under the sand
function paving(q, rnd) {
  const n = 17; let a = rnd();
  for (let i = 0; i < n; i++) {
    const long = 2 * PI / n * rnd.of(0.86, 1.02), deep = rnd.of(0.17, 0.27), r = OUTSIDE - 0.01 + deep / 2, high = rnd.of(0.012, 0.03), seed = rnd() * 99, tilt = rnd.of(-0.05, 0.03);
    if (rnd() < 0.88) q.add('wellstone', stone([long * r - 0.018, 0.06, deep], [2, [], 2], 0.016, ['x', 'y-', 'z-'], p => { const lump = noise(p.x * 10 + seed, 1, p.z * 10) - 0.5; p.x *= 1 - 0.3 * clamp(p.z / deep + 0.1) * noise(seed, 1, 1); p.y += lump * 0.012 + p.z * tilt; p.z += p.z > 0 ? lump * 0.06 : 0; around(p, a + long / 2, r); }), [0, high - 0.03, 0], { tint: rnd.pick(TONES), paint: (c, x, y, z) => { const k = noise(x * 6, 0, z * 6); c.multiplyScalar(0.8 + 0.25 * k); c.lerp(SAND, clamp(0.25 + 1.2 * k * clamp((hypot(x, z) - 1.12) / 0.2))); } });
    a += 2 * PI / n;
  }
}
// Rings run over it from under the bucket, a drop has just fallen
function water(q) {
  const rows = 10, seg = 28, pos = [], index = [], [cx, cz] = [0.08, 0.02];
  for (let j = 0; j <= rows; j++) for (let i = 0; i < seg; i++) { const k = j / rows, a = i / seg * 2 * PI, r = k * (INSIDE + 0.03); pos.push(sin(a) * r + cx * (1 - k), 0.0028 * sin(k * 20) * (1 - k) ** 1.5, cos(a) * r + cz * (1 - k)); if (j < rows) { const p = j * seg + i, s = j * seg + (i + 1) % seg; index.push(p, p + seg, s, s, p + seg, s + seg); } }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setIndex(index); o.computeVertexNormals();
  q.add('water', o, [0, WATER, 0]);
}

// ---- Wood ----
function frame(q, rnd) {
  for (const s of [-1, 1]) {
    beam(q, rnd, 0.125, 0.125, BEAM - TOP + 0.03, [s * POST, TOP - 0.02, 0], { n: 6 });
    // Wedges and an iron shoe hold it on the stone
    for (const [w, h, y] of [[0.142, 0.035, 0.03], [0.14, 0.03, 0.5]]) q.add('iron', toCreasedNormals(sweep([v3(0, 0, 0), v3(0, h, 0)], corners(w, w, 0.012, 1), { up: [0, 0, 1] }), 0.5), [s * POST, TOP + y, 0]);
    for (const z of [-1, 1]) { bolt(q, [s * POST, TOP + 0.048, z * 0.073], [z * PI / 2, 0, 0]); q.add('wood', stone([0.1, 0.09, 0.05], [1, 1, 1], 0.006, [], p => { if (p.y > 0) p.z = p.z * 0.3 - 0.016 * z; }), [s * POST, TOP + 0.04, z * 0.09], { tint: '#cdb38c', grain: 0 }); }
    // Braces to the beam
    beam(q, rnd, 0.06, 0.055, 0.56, [s * (POST - 0.03), BEAM - 0.38, 0], { turn: [0, 0, s * 0.82], n: 2, r: 0.008, tint: '#e4cfae' });
    // The axle turns in a block at the side of the post
    q.add('wood', stone([0.05, 0.2, 0.17], [1, 1, 1], 0.01, [], () => {}), [s * (POST - 0.085), AXLE, 0], { tint: '#b99f78', grain: 1 });
    for (const y of [-0.075, 0.075]) bolt(q, [s * (POST - 0.113), AXLE + y, 0.05], [0, 0, s * PI / 2], 0.01);
    // Rope around the place where the beam lies on the post
    for (const [turn, k] of [[0.7, 1], [-0.7, 1.05]]) { const loop = corners(0.15 * k, 0.21 * k, 0.03, 1), all = []; for (let t = 0; t < 3; t++) loop.forEach(([x, y], i) => all.push(v3(x, y, (t + i / loop.length - 1.5) * 0.021).applyAxisAngle(v3(0, 1, 0), PI / 2).applyAxisAngle(v3(1, 0, 0), turn).add(v3(s * POST, BEAM + 0.045, 0)))); rope(q, all, 0.0095, { seg: 5 }); }
  }
  beam(q, rnd, 0.13, 0.12, 2.52, [-1.26, BEAM + 0.07, 0], { turn: [0, 0, -PI / 2], n: 9, tint: '#f2e2c8' });
}
function windlass(q, rnd) {
  // A trunk with its bark off, thinner where the axle begins
  const half = POST - 0.12, seed = rnd() * 50, rows = [[-half, 0.03], [-half, 0.066], [-half + 0.02, 0.076], [-0.35, 0.074], [-0.1, 0.07], [0.12, 0.07], [0.35, 0.075], [half - 0.02, 0.077], [half, 0.066], [half, 0.03]];
  const trunk = lying(rows.map(([y, r]) => [r, y]), 16);
  q.add('wood', trunk, [0, AXLE, 0], { grain: 0, tint: '#d9bf97', paint: (c, x, y, z) => { c.multiplyScalar(0.78 + 0.4 * noise(x * 3, y * 26 + seed, z * 26)); if (abs(x) < 0.24) c.multiplyScalar(0.72); } });
  for (const s of [-1, 1]) q.add('iron', lying([[0.0775, -0.02], [0.081, -0.018], [0.081, 0.018], [0.0775, 0.02]], 18), [s * (half - 0.05), AXLE, 0]);
  q.add('iron', new THREE.CylinderGeometry(0.02, 0.02, 2 * POST + 0.42, 10).rotateZ(PI / 2), [0.02, AXLE, 0]);
  // Turned by the bars of a cross at one end, polished by hands
  for (const [i, t] of [0.42, 0.42 + PI / 2].entries()) {
    const x = POST + 0.125 + i * 0.042, r = lathe([[0, -0.43], [0.013, -0.428], [0.019, -0.4], [0.0165, -0.33], [0.021, -0.08], [0.021, 0.08], [0.0165, 0.33], [0.019, 0.4], [0.013, 0.428], [0, 0.43]], 8);
    q.add('wood', r, [x, AXLE, 0], { turn: [t, 0, 0], grain: 1, tint: '#c79f6b', paint: (c, X, y, z) => c.multiplyScalar(0.72 + 0.4 * clamp(hypot(y - AXLE, z) / 0.35)) });
  }
  q.add('wood', lying([[0, -0.052], [0.042, -0.052], [0.05, -0.04], [0.05, 0.04], [0.042, 0.052], [0, 0.052]], 12), [POST + 0.146, AXLE, 0], { grain: 0, tint: '#b08d60' });
  for (const s of [-1, 1]) q.add('iron', lying([[0.045, -0.006], [0.053, -0.006], [0.053, 0.006], [0.045, 0.006]], 14), [POST + 0.146 + s * 0.044, AXLE, 0]);
  // Rope on it, a few turns lie over the others, then down to the bucket
  const turns = 13, per = 12, r = 0.012, line = []; for (let i = 0; i <= turns * per; i++) { const t = i / per, back = t > 9, x = back ? -0.17 + (9 - (t - 9) * 1.02) * 0.0268 : -0.17 + t * 0.0268, R = 0.073 + r + (back ? 0.019 * min(1, (t - 9) * 3) : 0) + 0.002 * sin(t * 5), a = t * 2 * PI; line.push(v3(x, AXLE + cos(a) * R, sin(a) * R)); }
  // The rope leaves the drum at its front, z = R
  while (line.at(-1).z < 0.09) { const i = line.length, t = i / per, a = t * 2 * PI, R = 0.104; line.push(v3(0.075 - (t - 9) * 0.027, AXLE + cos(a) * R, sin(a) * R)); if (i > (turns + 1) * per) break; }
  const from = line.at(-1); for (let i = 1; i <= 12; i++) { const k = i / 12; line.push(v3(from.x + (HANG[0] - from.x) * k, from.y + (HANG[1] - from.y) * k, from.z + (HANG[2] - from.z) * k)); }
  rope(q, line, r, { seg: 5 });
}

// ---- The bucket ----
const HANG = [-0.03, 1.4, 0.1], LOW = 0.99;   // where its handle hangs, its bottom
function bucket(q) {
  // Staves: one shape around, its corners go in where two of them meet
  const staves = 15, seg = staves * 3, line = [[0, 0.02], [0.098, 0.02], [0.1, 0], [0.108, 0.001], [0.123, 0.13], [0.136, 0.252], [0.135, 0.258], [0.122, 0.258], [0.12, 0.25], [0.112, 0.17]], pos = [], col = [], index = [];
  line.forEach(([r, y], j) => { for (let i = 0; i < seg; i++) { const a = i / seg * 2 * PI, joint = i % 3 === 0, tall = j > 4 ? (dot(floor((i + 1) / 3) % staves, 2, 0) - 0.5) * 0.007 : 0, R = max(0, r - (joint && j > 1 && j < 7 ? 0.0035 : 0)), light = (joint ? 0.45 : 0.82 + 0.34 * dot(floor(i / 3), 5, 1)) * (j < 2 ? 0.5 : j > 8 ? 0.5 : 1); pos.push(sin(a) * R, y + tall, cos(a) * R); col.push(light, light, light); } });
  for (let j = 0; j < line.length - 1; j++) for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + (i + 1) % seg; if (j) index.push(a, b, a + seg); index.push(b, b + seg, a + seg); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(index); g = toCreasedNormals(g, 0.75);
  const at = [HANG[0], LOW, HANG[2]], turn = 0.5;
  q.add('wood', g, at, { turn, grain: 1, tint: '#c2a079', paint: (c, x, y) => c.multiplyScalar(0.7 + 0.3 * clamp((y - LOW) / 0.12)) });   // its lower part is wet
  for (const [y, r] of [[0.045, 0.1125], [0.2, 0.1305]]) q.add('iron', lathe([[r - 0.004, -0.013], [r + 0.0012, -0.012], [r + 0.004, 0.012], [r - 0.001, 0.013]], 28), [at[0], LOW + y, at[2]]);
  q.add('water', new THREE.CircleGeometry(0.114, 20).rotateX(-PI / 2), [at[0], LOW + 0.19, at[2]]);
  // The handle: a bent bar in two ears
  const high = HANG[1] - LOW, side = v3(cos(turn), 0, -sin(turn)), bar = Array.from({ length: 17 }, (_, i) => { const a = i / 16 * PI; return v3(...at).addScaledVector(side, -cos(a) * 0.142).add(v3(0, 0.225 + sin(a) ** 0.8 * (high - 0.225), 0)); });
  q.add('iron', sweep(bar, ring(0.0065, 6), { up: [sin(turn), 0, cos(turn)] }));
  for (const s of [-1, 1]) { const p = v3(...at).addScaledVector(side, s * 0.137); q.add('iron', stone([0.012, 0.085, 0.034], [1, 1, 1], 0.004, [], () => {}), [p.x, LOW + 0.215, p.z], { turn, hit: false }); }
  // The knot
  const knot = Array.from({ length: 34 }, (_, i) => { const a = i / 33 * 4 * 2 * PI; return v3(HANG[0] + cos(a) * 0.017, HANG[1] + 0.022 + i / 33 * 0.07, HANG[2] + sin(a) * 0.017); }); rope(q, knot, 0.0098, { seg: 5 });
  rope(q, bend([[HANG[0], HANG[1] + 0.03, HANG[2]], [HANG[0] + 0.028, HANG[1] + 0.006, HANG[2] + 0.004], [HANG[0] + 0.004, HANG[1] - 0.018, HANG[2] + 0.016], [HANG[0] - 0.026, HANG[1] + 0.01, HANG[2] + 0.012], [HANG[0] - 0.004, HANG[1] + 0.04, HANG[2]]], 0.015, 3), 0.0105, { seg: 5 });
  rope(q, bend([[HANG[0] + 0.012, HANG[1] + 0.08, HANG[2] + 0.012], [HANG[0] + 0.045, HANG[1] + 0.05, HANG[2] + 0.03], [HANG[0] + 0.05, HANG[1] - 0.05, HANG[2] + 0.034]], 0.03, 4), 0.009, { seg: 5 });
}

// ---- What people left there ----
function left(q, rnd) {
  // A jug and two cups for whoever is thirsty
  const y = TOP + 0.002, spot = (a, r = 0.98) => [sin(a) * r, y, cos(a) * r], jug = [[0, 0], [0.05, 0], [0.056, 0.006], [0.083, 0.05], [0.094, 0.1], [0.086, 0.15], [0.056, 0.19], [0.037, 0.215], [0.034, 0.245], [0.044, 0.268], [0.049, 0.272], [0.046, 0.276], [0.038, 0.268], [0.028, 0.24], [0, 0.23]], a = 0.72, [jx, , jz] = spot(a);
  q.add('jar', lathe(jug, 22), [jx, y, jz], { tint: '#f4dcc4', paint: (c, X, Y) => { const h = Y - y; if (abs(h - 0.135) < 0.02 || abs(h - 0.262) < 0.012) c.multiplyScalar(0.55); } });
  q.add('jar', sweep(bend([[0.036, 0.235, 0], [0.085, 0.25, 0], [0.115, 0.2, 0], [0.085, 0.13, 0]], 0.04, 4), corners(0.024, 0.013, 0.005, 1), { up: [0, 0, 1] }), [jx, y, jz], { turn: a + 0.6, tint: '#e6cbb0' });
  for (const [b, c] of [[0.5, '#168086'], [0.94, '#e6d9b8']]) q.add('wellglaze', lathe([[0, 0.004], [0.02, 0.004], [0.022, 0], [0.026, 0.008], [0.038, 0.04], [0.041, 0.062], [0.0375, 0.062], [0.033, 0.036], [0.018, 0.014], [0, 0.012]], 18), spot(b, 0.95 + rnd() * 0.05), { tint: c, paint: (c, X, Y) => { if (Y - y > 0.056) c.set('#6b3b22'); } });
  // A spare rope in rings, its end hangs over the edge
  const coil = []; for (let i = 0; i <= 66; i++) { const t = i / 11, w = t * 2 * PI, r = 0.118 - 0.006 * (t % 2) + 0.004 * sin(i * 1.7), [x, , z] = spot(-2.35, 0.95); coil.push(v3(x + sin(w) * r, y + 0.011 + floor(t / 2) * 0.02 + 0.004 * sin(w * 1.5 + t), z + cos(w) * r)); }
  const out = [sin(-2.35), cos(-2.35)], last = coil.at(-1), end = [[1.03, 0.03], [1.12, 0.016], [1.165, -0.03], [1.16, -0.2], [1.15, -0.33]].map(([r, h], i) => v3(out[0] * r + 0.02 * i, y + h, out[1] * r - 0.012 * i)); rope(q, [...coil, last.clone().lerp(end[0], 0.5), ...end], 0.0115, { seg: 5, tint: '#eadcc0' });
  // A water skin on a nail in the post
  const skin = [[0, 0], [0.024, 0.004], [0.062, 0.05], [0.083, 0.12], [0.076, 0.19], [0.048, 0.25], [0.024, 0.285], [0.018, 0.31], [0.026, 0.325], [0.02, 0.33], [0, 0.33]], g = new THREE.LatheGeometry(skin.map(p => new THREE.Vector2(...p)), 16).scale(1, 1, 0.62), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + 0.03 * sin(p.getY(i) * 7)); g.computeVertexNormals();
  q.add('sack', g, [-POST, 1.2, 0.115], { tint: '#c39a72', paint: (c, X, Y, Z) => c.multiplyScalar((0.62 + 0.6 * noise(X * 22, Y * 13, Z * 22)) * (Y > 1.485 ? 0.45 : 1)) });
  const seam = skin.slice(1, 8).map(([r, y]) => v3(0.03 * sin(y * 7) + 0.002, y, r * 0.62 + 0.001)); rope(q, seam.map(p => p.add(v3(-POST, 1.2, 0.115))), 0.0032, { seg: 4, tint: '#a07c5a' });
  rope(q, bend([[-POST + 0.012, 1.5, 0.115], [-POST + 0.045, 1.6, 0.085], [-POST, 1.72, 0.072], [-POST - 0.04, 1.6, 0.085], [-POST + 0.005, 1.5, 0.12]], 0.03, 3), 0.005, { seg: 5, tint: '#c9a27a' }); bolt(q, [-POST, 1.715, 0.074], [PI / 2, 0, 0], 0.012);
  lantern(q, [0.62, BEAM + 0.01, 0]);
}
// An old lantern under the beam, no light in it by day
function lantern(q, [x, y, z]) {
  const low = y - 0.36, o = { tint: '#c98f4e' };
  rope(q, [v3(x, y, z), v3(x + 0.003, y - 0.05, z), v3(x, y - 0.1, z)], 0.006, { seg: 5 });
  q.add('iron', new THREE.TorusGeometry(0.02, 0.0035, 5, 14), [x, y - 0.115, z], o);
  q.add('iron', lathe([[0.004, 0.245], [0.012, 0.235], [0.016, 0.215], [0.05, 0.19], [0.062, 0.172], [0.062, 0.165], [0, 0.165]].reverse(), 6), [x, low, z], o);
  q.add('iron', lathe([[0, 0], [0.05, 0], [0.058, 0.01], [0.058, 0.02], [0.046, 0.03], [0, 0.03]], 6), [x, low, z], o);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; q.add('iron', new THREE.BoxGeometry(0.006, 0.14, 0.006), [x + sin(a) * 0.052, low + 0.097, z + cos(a) * 0.052], { turn: a, ...o, hit: false }); }
  q.add('wellglaze', new THREE.CylinderGeometry(0.044, 0.044, 0.136, 6, 1, true), [x, low + 0.097, z], { tint: '#7d9a86' });
  q.add('jar', new THREE.CylinderGeometry(0.016, 0.018, 0.05, 8), [x, low + 0.05, z], { tint: '#fff3da', hit: false });
}
