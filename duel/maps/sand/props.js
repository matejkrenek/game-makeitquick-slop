// Small things of the desert town: sandbags, sacks, jars, crates, rugs, shelves, flags and stones. Palms are in palm.js.
// All are drawn with the kit of the large maps around [0, 0, 0] on the ground, whoever places them turns and moves them by kit.within(). What is shot at is what is seen, people meet plain boxes
import * as THREE from 'three';
import { makeSurface, rough, tiled } from 'engine';
import { bend, form, sweep } from '../../../arena/maps/shapes.js';
import { blend, chamfer, soft } from '../large/kit.js';
import { printSheet, printed } from './prints.js';

const { PI, abs, cos, floor, hypot, max, min, round, sign, sin } = Math, V = p => new THREE.Vector3(...p), mix = (a, b, k) => a + (b - a) * k, wave = (v, k) => sign(v) * abs(v) ** k;
const shade = (rnd, k, by = 0.1) => { const v = k * rnd.of(1 - by, 1 + by); return new THREE.Color(v, v * rnd.of(0.97, 1.01), v * rnd.of(0.93, 1)); };
const metres = (g, w, h, shift = 0) => { const { uv } = g.attributes; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w + shift, uv.getY(i) * h + shift * 1.7); return g; };
// form() that goes around and closes: the picture on it closes too, and its light has no seam
function around(at, nu, nv, { shade } = {}) {
  const g = form(at, nu, nv, { shade }), n = g.attributes.normal;
  for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu, v = V([n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)]).normalize(); for (const i of [a, b]) n.setXYZ(i, v.x, v.y, v.z); }
  return g;
}
const CORD = Array.from({ length: 6 }, (_, i) => [cos(i * PI / 3), sin(i * PI / 3)]), cord = (kit, points, r, o = {}) => kit.put('rope', sweep(points, CORD.map(p => p.map(v => v * r))), [0, 0, 0], o);

// Their materials: `sack`, `jar` and `prints`, wood, iron, rope, sand, clay, stone, dark, trunk, leaf and fruit are from the map. worn(material, { sand, spots }) = the dust of the map, see materials.js
export function propMaterials(worn) {
  const cloud = rough('prop-cloud', 3, 3, 4), grit = rough('prop-grit', 60, 60, 3), warp = tiled('prop-warp', 72, 4), weft = tiled('prop-weft', 4, 72);
  const m = {};
  // Jute: threads of uneven thickness go over and under each other, between them one sees in
  m.sack = worn(makeSurface({ metres: 0.3, size: 512, close: 0.4, paint(p, x, y) {
    const u = x * 72, v = y * 72, i = floor(u), j = floor(v), a = cos((u - i - 0.5) * PI), b = cos((v - j - 0.5) * PI), up = (i + j) % 2, h = up ? a * (0.55 + 0.45 * b) : b * (0.55 + 0.45 * a), thread = up ? warp((i + 0.5) / 72, y) : weft(x, (j + 0.5) / 72);
    p.color = blend([0.3, 0.225, 0.135], [0.76, 0.64, 0.46], min(1, h * (0.55 + 0.5 * thread) + 0.12 * cloud(x, y)));
    p.height = h * (0.6 + 0.6 * thread) * 0.0012; p.rough = 0.95;
  } }), { sand: 0.35, spots: 0.3 });
  // Clay turned by hand: rings of the fingers, small stones, paler where salt came out
  m.jar = worn(makeSurface({ metres: 0.8, size: 512, close: 0.7, paint(p, x, y) {
    const c = cloud(x, y), g = grit(x, y), line = 0.5 + 0.5 * sin(y * 34 * 2 * PI + 5 * cloud(0.3, y)), salt = soft(0.55, 0.8, cloud(y, x));
    p.color = blend(blend([0.5, 0.29, 0.19], [0.73, 0.48, 0.34], c * 0.6 + g * 0.25 + line * 0.15), [0.82, 0.71, 0.58], salt * 0.4);
    p.height = line * 0.0009 + g * 0.0007 + c * 0.002 - (g > 0.72 ? 0.0008 : 0); p.rough = 0.72 + g * 0.2;
  } }), { sand: 0.45 });
  const map = printSheet();
  m.prints = worn(new THREE.MeshStandardMaterial({ map, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.95, emissive: '#fff', emissiveMap: map, emissiveIntensity: 0.1 }), { spots: 0.14 });   // a part of the light goes through the flags
  for (const name in m) Object.assign(m[name], { name, vertexColors: true, shadowSide: THREE.DoubleSide });
  return m;
}

// ---- Sacks ----
// A pillow of jute along x, sewn flat at both ends, around its middle: at(u, v) goes around it and along it
const ROWS = [-1.07, -1, -0.93, -0.76, -0.45, 0, 0.45, 0.76, 0.93, 1, 1.07];
function pillow(rnd, long, high, wide, { sag = 0, fine = 16 } = {}) {
  const a = rnd() * 9, n = ROWS.length - 1, lump = [rnd.of(-0.05, 0.05), rnd.of(-0.05, 0.05)];
  const at = (u, v) => {
    const k = v * n, i = min(n - 1, floor(k)), s = mix(ROWS[i], ROWS[i + 1], k - i), e = min(1, abs(s)), t = u * 2 * PI, full = max(0.03, (1 - e ** 5) ** 0.55), w = wide / 2 * (1 - 0.1 * e ** 5 + 0.05 * (1 - e)), crease = 1 + 0.09 * e ** 3 * (1 - e ** 8) * sin(t * 6 + a);
    const y = wave(sin(t), 0.72) * high / 2 * full * crease * (1 + 0.08 * sin(s * 4 + a) + lump[s > 0 ? 1 : 0]);
    return [s * long / 2 * 0.95, y - sag * (1 - s * s) + 0.3 * sag, -wave(cos(t), 0.72) * w * crease + 0.006 * sin(s * 5 + a)];
  };
  // Dark where the cloth is gathered and under it
  return { at, geo: around(at, fine, n, { shade: (u, v) => { const e = min(1, abs(ROWS[round(v * n)])); return (0.8 + 0.2 * soft(-0.8, 0.5, sin(u * 2 * PI))) * (1 - 0.3 * soft(0.7, 0.95, e) * (1 - soft(0.97, 1, e))); } }) };
}
const JUTE = ['#ffffff', '#f3e6cb', '#e4d8bd', '#dbd6c0', '#cdd0b8'];
// Sandbags in rows like bricks, along x, 0.52 m each and 0.165 m a row, every other row ends with half filled ones. Sand has run out of one and lies at their foot
export function sandbags(kit, rnd, { count = 4, rows = 5 } = {}) {
  const w = 0.52, h = 0.165;
  for (let j = 0; j < rows; j++) for (let i = 0; i < count + j % 2; i++) {
    const last = count + j % 2 - 1, end = i === 0 || i === last, half = end && j % 2, side = i ? 1 : -1, tint = shade(rnd, 1, 0.09).multiply(new THREE.Color(rnd.pick(JUTE))), { at, geo } = pillow(rnd, half ? 0.31 : rnd.of(0.55, 0.59), 0.2, rnd.of(0.29, 0.32), { sag: j && !half ? 0.016 : 0 });
    kit.within([half ? side * (count * w / 2 - 0.13) : (i - (count - 1) / 2 - (j % 2) / 2) * w, 0.09 + j * h, rnd.of(-0.022, 0.022)], [rnd.of(-0.05, 0.05), rnd.of(-0.09, 0.09) + (rnd() < 0.5 ? PI : 0), rnd.of(-0.035, 0.035)], () => {
      kit.put('sack', metres(geo, 0.82, 0.62, rnd()), [0, 0, 0], { uv: 'own', tint, hit: 'sand' });
      if (end || j === rows - 1) for (const v of [0.1, 0.9]) cord(kit, [0.03, 0.12, 0.25, 0.38, 0.47].map((u, k) => V(at(u, v)).add(V([0, 0.003 + 0.003 * (k % 2), 0]))), 0.0028, { tint: '#e9d9b4' });   // sewn with twine
    });
  }
  // Filled up behind the corners of the bags, so that nobody sees or shoots through
  kit.box('sack', count * w - 0.16, rows * h - 0.07, 0.09, [0, 0.03, 0], { edge: 0, tint: '#5d5344', hit: 'sand' });
  const long = count * w / 2, from = rnd.of(-0.5, 0.5) * long;
  // Blown against them, higher where a bag is torn
  for (const s of [-1, 1]) kit.put('sand', form((u, v) => { const x = (u - 0.5) * 2 * (long + 0.12), up = (0.035 + 0.02 * sin(x * 7 + s) + (s > 0 ? 0.1 * Math.exp(-(((x - from) / 0.16) ** 2)) : 0)) * soft(0, 0.12, u) * soft(1, 0.88, u); return [s * x, up * (1 - v) ** 1.6 - 0.004 * v + 0.001, s * (0.1 + (0.13 + 2.2 * up) * v)]; }, 14, 3), [0, 0, 0]);
  kit.solid(count * w, rows * h + 0.02, 0.3, [0, 0, 0], 'sand', { shot: false, cases: true });
}

// A sack of goods: 'tied' stands with a string around its neck, 'open' stands and shows what is in it, 'lying' is full and lies along x. No stop of its own
const GOODS = ['#c98f4e', '#d8b98a', '#8f3b1f', '#a9a06a'];
export function grainSack(kit, rnd, { kind = rnd.pick(['tied', 'open', 'lying']), size = 1, stamp = rnd.pick(['dates', 'grain']) } = {}) {
  const tint = shade(rnd, 1, 0.07).multiply(new THREE.Color(rnd.pick(JUTE.slice(0, 3)))), a = rnd() * 9, o = { uv: 'own', tint, hit: 'sand' };
  const print = (at, u0, u1, v0, v1, id, nu = 6, nv = 6) => kit.put('prints', printed(form((u, v) => { const p = V(at(mix(u0, u1, u), mix(v0, v1, v))), q = V(at(mix(u0, u1, u) + 0.01, mix(v0, v1, v))).sub(p), r = V(at(mix(u0, u1, u), mix(v0, v1, v) + 0.01)).sub(p); return p.addScaledVector(q.cross(r).normalize(), 0.0025).toArray(); }, nu, nv), id), [0, 0, 0], { uv: 'own' });
  if (kind === 'lying') {
    const { at, geo } = pillow(rnd, 0.72 * size, 0.27 * size, 0.42 * size, { fine: 16 }), lift = p => [p[0], p[1] + 0.128 * size, p[2]];
    kit.put('sack', metres(geo, 1.1 * size, 0.8 * size, a), [0, 0.128 * size, 0], o);
    print((u, v) => lift(at(0.08 + 0.34 * (1 - v), u)), 0.26, 0.74, 0.05, 0.95, stamp);
    return;
  }
  // Standing: heavy below, folds run up to where it is gathered
  const open = kind === 'open', line = open ? [[0, 0], [0.16, 0], [0.215, 0.03], [0.235, 0.14], [0.225, 0.3], [0.2, 0.42], [0.21, 0.455], [0.226, 0.44], [0.228, 0.405], [0.212, 0.4], [0.196, 0.425], [0.186, 0.4], [0.18, 0.34]] : [[0, 0], [0.16, 0], [0.215, 0.03], [0.24, 0.15], [0.23, 0.32], [0.19, 0.45], [0.11, 0.53], [0.042, 0.565], [0.038, 0.585], [0.075, 0.625], [0.1, 0.665], [0.06, 0.64], [0, 0.6]];
  const n = line.length - 1, at = (u, v) => { const k = v * n, i = min(n - 1, floor(k)), r = mix(line[i][0], line[i + 1][0], k - i), y = mix(line[i][1], line[i + 1][1], k - i), t = u * 2 * PI, f = 1 + (0.02 + (open ? 0.02 : 0.16) * soft(0.36, 0.56, y)) * sin(t * 9 + a) + 0.035 * sin(t * 2 + a) + 0.03 * sin(y * 11 + t); return [sin(t) * r * f * size * 1.06, y * size * (1 + 0.02 * sin(t * 3 + a)), cos(t) * r * f * size * 0.9]; };
  kit.put('sack', metres(around(at, 24, n, { shade: (u, v) => { const [r, y] = line[round(v * n)]; return (0.72 + 0.28 * soft(0, 0.12, y)) * (open ? (v > 0.86 ? 0.6 : 1) : 1 - 0.4 * soft(0.07, 0.04, r) * soft(0.4, 0.5, y)) * (1 + 0.05 * sin(u * 18 * PI + a)); } }), 1.4 * size, 1.0 * size, a), [0, 0, 0], o);
  print(at, -0.13, 0.13, 2.6 / n, 4.7 / n, stamp);
  if (open) kit.put('prints', printed(form((u, v) => { const t = u * 2 * PI, r = 0.186 * (1 - v); return [sin(t) * r * size * 1.06, (0.365 + 0.055 * (1 - (1 - v) ** 2) + 0.006 * sin(t * 3 + a) * (1 - v)) * size, cos(t) * r * size * 0.9]; }, 14, 4), 'seeds'), [0, 0, 0], { uv: 'own', tint: rnd.pick(GOODS) });
  else { cord(kit, Array.from({ length: 19 }, (_, i) => { const t = i / 9 * 2 * PI; return V([sin(t) * 0.05 * size, (0.568 + i * 0.0009) * size, cos(t) * 0.045 * size]); }), 0.0055 * size, { tint: '#d8c49a' }); cord(kit, bend([[0.04 * size, 0.575 * size, 0.03 * size], [0.1 * size, 0.55 * size, 0.07 * size], [0.13 * size, 0.46 * size, 0.1 * size]], 0.05, 3), 0.004 * size, { tint: '#d8c49a' }); }
}

// ---- Jars ----
// [radius, height, brightness] from the middle of the foot over the outside and the rim to the bottom inside
const JARS = {
  tall: { line: [[0, 0], [0.12, 0], [0.135, 0.015, 0.8], [0.13, 0.04, 0.85], [0.19, 0.12, 0.95], [0.245, 0.25], [0.275, 0.4], [0.27, 0.55], [0.225, 0.68], [0.15, 0.78], [0.112, 0.85, 0.92], [0.113, 0.92], [0.13, 0.955], [0.152, 0.972], [0.153, 0.995], [0.135, 1], [0.115, 0.98, 0.8], [0.095, 0.88, 0.55], [0.1, 0.8, 0.3], [0.2, 0.6, 0.14], [0, 0.45, 0.08]], stop: [0.243, 1], band: [0.52, 0.63], handles: [[0.115, 0.915], [0.21, 0.93], [0.265, 0.82], [0.225, 0.67]] },
  wide: { line: [[0, 0], [0.15, 0], [0.168, 0.015, 0.8], [0.17, 0.04, 0.85], [0.26, 0.12, 0.95], [0.325, 0.23], [0.342, 0.32], [0.32, 0.43], [0.265, 0.51], [0.222, 0.555, 0.9], [0.22, 0.59], [0.24, 0.618], [0.253, 0.632], [0.25, 0.65], [0.23, 0.65], [0.205, 0.62, 0.75], [0.2, 0.56, 0.5], [0.29, 0.42, 0.22], [0.27, 0.22, 0.12], [0, 0.14, 0.08]], stop: [0.306, 0.65], band: [0.36, 0.46], handles: [[0.305, 0.47], [0.375, 0.5], [0.4, 0.42], [0.34, 0.35]] },
  small: { line: [[0, 0], [0.075, 0], [0.086, 0.01, 0.8], [0.085, 0.025, 0.85], [0.135, 0.08], [0.16, 0.16], [0.155, 0.225], [0.115, 0.3], [0.078, 0.345, 0.9], [0.079, 0.38], [0.1, 0.405], [0.103, 0.418], [0.09, 0.42], [0.072, 0.4, 0.75], [0.066, 0.34, 0.4], [0.12, 0.22, 0.16], [0, 0.12, 0.08]], stop: [0.144, 0.42], band: [0.2, 0.26], handles: [[0.075, 0.385], [0.15, 0.395], [0.185, 0.31], [0.135, 0.255]] }
};
const CLAY = ['#ffffff', '#f7dcc4', '#e6c3a4', '#fff0d8', '#cfa58a'];
export function jar(kit, rnd, { kind = 'tall', size = 1, solid = true, lid = kind === 'wide' && rnd() < 0.4 } = {}) {
  const { line, stop, band, handles } = JARS[kind], n = line.length - 1, seg = kind === 'small' ? 18 : 24, a = rnd() * 9, chip = rnd() * 2 * PI, deep = !lid && rnd() < 0.6 ? rnd.of(0.012, 0.03) : 0, rim = stop[1], tint = shade(rnd, 1, 0.08).multiply(new THREE.Color(rnd.pick(CLAY)));
  const bent = (t, r, y) => { const k = r * (1 + 0.012 * sin(2 * t + a) + 0.006 * sin(3 * t - a)), far = abs((t - chip + 3 * PI) % (2 * PI) - PI), lost = deep * soft(0.4, 0.16, far) * soft(rim - 0.05, rim, y); return [sin(t) * k * size, (y - lost + 0.006 * sin(t + a) * y) * size, cos(t) * k * size]; };
  kit.within([0, solid ? -0.006 : 0, 0], rnd() * 6, () => {
    kit.put('jar', metres(around((u, v) => { const [r, y] = line[round(v * n)]; return bent(u * 2 * PI, r, y); }, seg, n, { shade: (u, v) => { const [, y, k = 1] = line[round(v * n)]; return k * (1 - 0.18 * soft(0.12, 0, y)); } }), 1.6 * size, 1.9 * size * rim, rnd()), [0, 0, 0], { uv: 'own', tint, hit: 'clay' });
    // A painted band around it
    if (rnd() < 0.75) {
      const [y0, y1] = band, r = y => { let i = 0; while (line[i + 1][1] < y) i++; return mix(line[i][0], line[i + 1][0], (y - line[i][1]) / (line[i + 1][1] - line[i][1])); };
      kit.put('prints', printed(form((u, v) => { const y = mix(y0, y1, v); return bent(u * 2 * PI, r(y) * (1 + 0.018 * (1 - abs(2 * v - 1))) + 0.003, y); }, seg, 2), rnd.pick(['band0', 'band1'])), [0, 0, 0], { uv: 'own' });
    }
    const strap = Array.from({ length: 8 }, (_, i) => [cos(i * PI / 4) * 0.019 * size, sin(i * PI / 4) * 0.011 * size]);
    for (const s of kind === 'small' ? [1] : [-1, 1]) kit.put('jar', sweep(new THREE.CatmullRomCurve3(handles.map(([x, y]) => V([s * x * size, y * size, 0]))).getPoints(9), strap, { up: [s, 0, 0] }), [0, 0, 0], { tint, hit: 'clay' });
    if (kind === 'tall' && rnd() < 0.6) cord(kit, Array.from({ length: 25 }, (_, i) => { const t = i / 12 * 2 * PI; return V([sin(t) * 0.119 * size, (0.838 + i * 0.0011) * size, cos(t) * 0.119 * size]); }), 0.007 * size);
    if (lid) { for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.118, l = 2 * Math.sqrt(0.056 - max(0, abs(x) - 0.03) ** 2); kit.box('wood', 0.114, 0.02, l, [x, 0.65, 0], { edge: 0.004, uv: 'grain', tint: shade(rnd, 1, 0.14), hit: 'wood' }); } kit.box('wood', 0.36, 0.024, 0.045, [0, 0.67, 0], { edge: 0.005, uv: 'grain', tint: shade(rnd, 0.9), hit: 'wood' }); }
  });
  if (solid) kit.solid(2 * stop[0] * size, stop[1] * size, 2 * stop[0] * size, [0, 0, 0], 'clay', { shot: false, cases: true });
}

// ---- Crates ----
const NAIL = new THREE.CircleGeometry(0.0055, 6);
// A cube of `size` m of bleached boards. 'braced' has a board across, 'marked' a stamp
export function crate(kit, rnd, { size: s = 0.8, solid = true, kind = rnd.pick(['braced', 'marked']) } = {}) {
  const n = 5, w = s / n, t = 0.022, h = s / 2, lost = rnd() < 0.5 ? floor(rnd() * 4) * n + floor(rnd.of(1, 4)) : -1, tone = rnd.of(0.92, 1.08), board = (k = 1) => shade(rnd, k * tone, 0.16);
  kit.box('dark', s - 0.05, s - 0.03, s - 0.05, [0, 0.002, 0], { edge: 0 });
  for (let side = 0; side < 4; side++) kit.within([0, 0, 0], side * PI / 2, () => {   // each one is seen from +z
    const long = side % 2 ? s - 2 * t - 0.004 : s - 0.008, put = (l, wide, thick, at, turn = 0, k = 1) => kit.put('wood', chamfer(l, wide, thick, 0.003), at, { uv: 'grain', turn, tint: board(k) });
    const nail = (x, y, z) => kit.put('iron', NAIL, [x, y, z], { tint: rnd.pick(['#ffffff', '#c98a5e']) });
    for (let i = 0; i < n; i++) {
      const y = (i + 0.5) * w, broken = side * n + i === lost, tilt = rnd.of(-0.006, 0.006);
      if (!broken) { put(long + rnd.of(-0.004, 0.003), w - rnd.of(0.007, 0.014), t, [0, y, h - t / 2 - rnd.of(0.001, 0.004)], [0, 0, tilt]); continue; }
      // Broken through: two ends with splinters
      for (const a of [-1, 1]) { const l = long * (a > 0 ? 0.42 : 0.3); put(l, w - 0.011, t, [a * (long - l) / 2, y, h - t / 2 - 0.003], [0, 0, a * 0.02]); for (const v of [-0.3, 0.02, 0.31]) { const g = new THREE.ConeGeometry(w * 0.15, rnd.of(0.04, 0.1), 3).rotateZ(a * PI / 2); kit.put('wood', g, [a * (long / 2 - l - 0.025), y + v * w, h - t / 2 - 0.003], { uv: 'grain', tint: board(1.15) }); } }
    }
    for (const a of [-1, 1]) {   // battens at the corners with a nail in every board
      put(s - 0.004, 0.075, 0.02, [a * (h - (side % 2 ? 0.04 : 0.05)), h, h + 0.004], [0, 0, PI / 2], 0.88);
      for (let i = 0; i < n; i++) nail(a * (h - 0.045) + rnd.of(-0.018, 0.018), (i + 0.5) * w + rnd.of(-0.02, 0.02), h + 0.0148);
    }
    if (kind === 'braced' && side % 2 === 0) { const l = hypot(s - 0.19, s - 0.06); put(l - 0.05, 0.07, 0.016, [0, h, h + 0.005], [0, 0, (side ? 1 : -1) * Math.atan2(s - 0.06, s - 0.19)], 0.94); for (const k of [-0.42, -0.2, 0.2, 0.42]) nail(k * (s - 0.19), (side ? 1 : -1) * k * (s - 0.06) + h, h + 0.0135); }
    if (kind === 'marked' && side % 2 === 0) { const wide = min(0.62, s - 0.24); kit.put('prints', printed(new THREE.PlaneGeometry(wide, wide / 2), 'trade'), [0, h + w * 0.35, h + 0.0012], { uv: 'own', turn: [0, 0, rnd.of(-0.04, 0.04)] }); }
    // A handle of rope
    if (side % 2) { const y = s * 0.7 + 0.01, x = 0.085; cord(kit, bend([[-x, y, h - 0.004], [-x, y - 0.004, h + 0.026], [-x * 0.6, y - 0.065, h + 0.022], [x * 0.6, y - 0.065, h + 0.022], [x, y - 0.004, h + 0.026], [x, y, h - 0.004]], 0.03, 2), 0.0085, { tint: '#e4cfa6' }); }
  });
  for (let i = 0; i < n; i++) { const x = (i + 0.5) * w - h, turn = [rnd.of(-0.004, 0.004), PI / 2, 0]; kit.put('wood', chamfer(s + rnd.of(-0.006, 0.006), t, w - rnd.of(0.007, 0.014), 0.003), [x, s - t / 2 - rnd.of(0, 0.003), 0], { uv: 'grain', turn, tint: board(1.06) }); for (const z of [-1, 1]) kit.put('iron', NAIL, [x + rnd.of(-0.02, 0.02), s + 0.0008, z * (h - rnd.of(0.02, 0.035))], { turn: [-PI / 2, 0, 0] }); }
  if (solid) kit.solid(s, s, s, [0, 0, 0], 'wood', { hollow: t });
}

// ---- Rugs ----
// It lies along z, wavy, with one corner curled up. kind = 0, 1 or 2
export function rug(kit, rnd, { w = 1.7, d = 2.5, kind = floor(rnd() * 3) } = {}) {
  const a = rnd() * 9, sx = rnd() < 0.5 ? -1 : 1, sz = rnd() < 0.5 ? -1 : 1;
  const curl = (w + d) / 2 * Math.SQRT1_2 - rnd.of(0.2, 0.32);
  const at = (u, v) => {
    let x = (u - 0.5) * w, z = (0.5 - v) * d;
    const edge = soft(0, 0.08, min(u, 1 - u)) * soft(0, 0.06, min(v, 1 - v)), ridge = Math.exp(-(((z + 0.25 * x - 0.3 * sx * d * 0.5) / 0.09) ** 2));
    let y = 0.006 + edge * (0.004 + 0.003 * sin(x * 5 + a) * sin(z * 4 + a) + 0.016 * ridge);
    const over = max(0, (sx * x + sz * z) * Math.SQRT1_2 - curl);   // m behind the line from where the corner curls up
    x -= sx * over * over * 0.5; z -= sz * over * over * 0.5; y += over * over * 1.1;
    return [x, y, z];
  };
  kit.put('prints', printed(form(at, 16, 24), 'rug' + kind), [0, 0, 0], { uv: 'own' });
}
// It hangs over a pole on a wall, z = 0 is the wall and y = 0 the ground
export function hungRug(kit, rnd, { w = 1.3, d = 1.95, high = 2.74, kind = floor(rnd() * 3) } = {}) {
  const a = rnd() * 9, r = 0.024, z0 = 0.07;
  const at = (u, v) => { const down = (1 - v) * d, x = (u - 0.5) * w, free = soft(0, 1.2, down); if (down < 0.12) { const t = down / 0.12 * PI * 0.9 - PI * 0.4; return [x, high + cos(t) * r, z0 + sin(t) * r]; } return [x * (1 - 0.015 * free), high - down + 0.1 - 0.012 * free * (2 * u - 1) ** 2, z0 + r - 0.012 * free + 0.014 * free * sin(u * 11 + a) + 0.006 * sin(down * 3 + a)]; };
  kit.put('prints', printed(form(at, 14, 22), 'rug' + kind), [0, 0, 0], { uv: 'own' });
  kit.put('wood', new THREE.CylinderGeometry(0.019, 0.022, w + 0.34, 9).rotateZ(PI / 2), [0, high, z0], { uv: 'grain' });
  for (const s of [-1, 1]) { const x = s * (w / 2 + 0.09); kit.put('iron', sweep(bend([[x, high + 0.03, 0], [x, high - 0.028, 0.02], [x, high - 0.028, z0 + 0.02], [x, high + 0.025, z0 + 0.034]], 0.025, 2), CORD.map(p => p.map(v => v * 0.007))), [0, 0, 0]); kit.box('iron', 0.045, 0.1, 0.008, [x, high - 0.02, 0.004], { edge: 0.002 }); }
}

// A board on two iron brackets with three small jars, z = 0 is the wall and y = 0 the ground
export function shelf(kit, rnd, { w = 1.3, high = 1.55 } = {}) {
  kit.put('wood', chamfer(w, 0.036, 0.25, 0.005), [0, high, 0.13], { uv: 'grain', hit: 'wood' });
  for (const s of [-1, 1]) { const x = s * w * 0.36; kit.box('iron', 0.03, 0.24, 0.007, [x, high - 0.26, 0.004], { edge: 0.002 }); kit.box('iron', 0.03, 0.007, 0.22, [x, high - 0.026, 0.11], { edge: 0.002 }); kit.put('iron', sweep(bend([[x, high - 0.22, 0.008], [x, high - 0.13, 0.05], [x, high - 0.026, 0.19]], 0.06, 3), CORD.map(p => p.map(v => v * 0.007))), [0, 0, 0]); }
  [-0.35, -0.04, 0.29].forEach((x, i) => kit.within([x * w, high + 0.018, 0.13], 0, () => jar(kit, rnd, { kind: 'small', size: 0.7 + i % 2 * 0.15, solid: false })));
}

// ---- Flags on a string between two points [x, y, z] ----
export function pennants(kit, rnd, { from, to, sag = 0.35, r = 0.007 }) {
  const at = k => from.map((v, i) => mix(v, to[i], k) - (i === 1 ? sag * 4 * k * (1 - k) : 0)), dx = to[0] - from[0], dz = to[2] - from[2], long = hypot(dx, dz), n = round(long / 0.42), turn = -Math.atan2(dz, dx), wind = rnd.of(0.25, 0.5);
  cord(kit, Array.from({ length: 13 }, (_, i) => V(at(i / 12))), r);
  for (let i = 1; i < n; i++) {
    if (rnd() < 0.06) continue;   // the wind has it
    const blow = wind * rnd.of(0.6, 1.4), curl = rnd.of(-0.05, 0.05), h = rnd.of(0.27, 0.33), torn = rnd() < 0.2 ? rnd.of(0.6, 0.8) : 1, slope = -Math.atan2(at((i + 0.3) / n)[1] - at((i - 0.3) / n)[1], long * 0.6 / n);
    const g = form((u, v) => { const down = (1 - v) * h * torn, k = 1 - down / h * 0.95, x = (u - 0.5) * 0.27 * k; return [x + curl * down / h, 0.004 - down * cos(blow * down / h * 1.5), 0.006 + down * sin(blow * down / h * 1.5) + 0.012 * sin(u * 5 + down * 14 + i) * down / h]; }, 3, 5);
    kit.put('prints', printed(g, 'flag' + floor(rnd() * 4)), at(i / n), { uv: 'own', turn: [0, turn, -slope] });
  }
}

// ---- Stones ----
// A lump with flat faces: what is left of a ball when planes cut it. half = half of its size
function stone(rnd, half, square = 0.5) {
  const planes = [...[0, 1, 2].flatMap(i => [-1, 1].map(s => { const n = [rnd.of(-0.16, 0.16), rnd.of(-0.16, 0.16), rnd.of(-0.16, 0.16)]; n[i] = s; return [V(n).normalize(), rnd.of(0.66, 0.8)]; })), ...Array.from({ length: 7 }, () => [V([rnd.of(-1, 1), rnd.of(-1, 1), rnd.of(-1, 1)]).normalize(), rnd.of(0.82, 1.1) + square * 0.12])];
  const g = new THREE.IcosahedronGeometry(1, half[0] > 0.1 ? 4 : 2), p = g.attributes.position, d = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { d.fromBufferAttribute(p, i).normalize(); let r = 1.3; for (const [n, k] of planes) { const c = d.dot(n); if (c > 0.01) r = min(r, k / c); } p.setXYZ(i, d.x * r * half[0], d.y * r * half[1], d.z * r * half[2]); }
  g.computeVertexNormals();
  return g;
}
// Stones and pieces of clay at the foot of a broken wall, within r = [x, z] of the middle, largest near it. Nothing stops there
export function rubble(kit, rnd, { r = [0.8, 0.75], count = 14, tint = '#ffffff' } = {}) {
  for (let i = 0; i < count; i++) {
    const s = 0.035 + 0.1 * (1 - i / count) ** 1.4 * rnd.of(0.7, 1.15), brick = rnd() < 0.3, far = rnd.of(0.15, 1) * (0.55 + 0.45 * i / count), a = rnd() * 2 * PI, half = brick ? [0.1, 0.045, 0.06].map(v => v * (0.6 + 4 * s)) : [s * 1.35, s * rnd.of(0.6, 0.85), s];
    kit.put(rnd() < 0.62 ? 'clay' : 'stone', stone(rnd, half, brick ? 1 : 0), [cos(a) * r[0] * far, half[1] * 0.5, sin(a) * r[1] * far], { turn: [rnd.of(-0.25, 0.25), rnd() * 6, rnd.of(-0.25, 0.25)], tint: shade(rnd, brick ? 0.86 : 0.97, 0.1).multiply(new THREE.Color(tint)), hit: 'clay' });
  }
}
export { palm } from './palm.js';
