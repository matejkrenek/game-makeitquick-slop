// What the houses of Desert town are made of: clay over mud bricks, painted boards, cane, and what years left on them. buildings.js puts whole houses together of it, another thing of clay does it with the same parts
// Every part is drawn on a face: x along it, y up, z = 0 is the face and +z comes out of it
//   wall(kit, { x0, x1, high, holes, tint })     a wall with doors, windows and arches in it
//   mark(kit, 'bricks', 1.4, 1.4, [0, 1, 0])     one mark on it, MARKS has their names
import * as THREE from 'three';
import { outlineForm } from 'engine';
import { photo } from '../surfaces/photo.js';
import { chamfer, clamp } from '../large/kit.js';

const { PI, abs, ceil, cos, floor, hypot, max, min, round, sin, sqrt } = Math;
export const THICK = 0.34;
// Colours the clay is washed with, on top of the light photograph
export const WASH = { clay: '#cdb594', ochre: '#cda67a', white: '#f6ecdb', rose: '#c99478' };
export const PAINT = ['#ffffff', '#9fd0d8', '#8fc7a4', '#c9b08c', '#c98f78'];   // of doors and shutters: blue as in the photograph, turquoise, green, almost bare, red
const tintOf = name => WASH[name] ?? name;

// worn = what the wind and the sand do to everything outside, see materials.js
export function clayMaterials(worn) {
  const marks = photo('mudmarks', { vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, roughness: 0.92 });
  marks.alphaMap = marks.roughnessMap; marks.roughnessMap = null;   // the third part of that picture is how much of a mark there is
  const own = (name, tone, wear, o) => worn(photo(name, { vertexColors: true, tone, ...o }), wear);
  const all = {
    mudplaster: own('mudplaster', [0.9, 0.84, 0.74], { sand: 0.7 }, { sharp: 12, close: 0.6 }),
    mudbrick: own('mudbrick', [0.72, 0.56, 0.4], { sand: 0.5 }, { close: 0.6 }),
    paintedwood: own('paintedwood', [0.4, 0.56, 0.62], { sand: 0.3, spots: 0.3 }, { close: 0.4, along: [0.12, 1] }),
    cane: own('cane', [0.6, 0.47, 0.3], { sand: 0.2, spots: 0.3 }),
    mudmarks: worn(marks, { sand: 0.45 })
  };
  for (const m of Object.values(all)) m.shadowSide = THREE.DoubleSide;   // otherwise light gets in under the walls
  return all;
}

// ---- Shapes ----
export function shapeOf(pos, uv = null, nor = null) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv ?? new Float32Array(pos.length / 3 * 2), 2));
  if (nor) g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); else g.computeVertexNormals();
  return g;
}
// A net of points with soft normals: at(i, j) = [x, y, z], i to nu goes around or along, j to nv
export function net(nu, nv, at, round = false) {
  const pos = [], index = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { pos.push(...at(round ? i % nu : i, j)); if (i < nu && j < nv) { const k = j * (nu + 1) + i; index.push(k, k + 1, k + nu + 1, k + 1, k + nu + 2, k + nu + 1); } }
  const g = shapeOf(pos); g.setIndex(index); g.computeVertexNormals();
  if (round) { const { normal: n } = g.attributes; for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu, v = [0, 1, 2].map(k => n.getComponent(a, k) + n.getComponent(b, k)), l = hypot(...v) || 1; for (const i of [a, b]) n.setXYZ(i, ...v.map(q => q / l)); } }
  return g;
}
// A trunk without its bark, along x from its middle, never quite straight or round
export function log(rnd, r, long, { seg = 8, rings = 5, bend = 0.012, thin = 0.86 } = {}) {
  const lean = rnd() * 6.28, lump = Array.from({ length: seg }, () => rnd.of(0.9, 1.08)), knots = Array.from({ length: rings + 1 }, () => rnd.of(0.95, 1.06)), way = rnd() < 0.5 ? 1 : -1;
  return net(seg, rings + 2, (i, j) => {
    const k = clamp((j - 1) / rings), a = -way * i / seg * 2 * PI, end = j === 0 || j === rings + 2 ? 0 : 1, q = end * r * lump[i] * knots[max(0, min(rings, j - 1))] * (1 + (thin - 1) * k), b = bend * long * sin(k * PI);
    return [way * (k - 0.5) * long, sin(a) * q + b * sin(lean), cos(a) * q + b * cos(lean)];
  }, true);
}
// Another shape out of this one: every corner goes where move([x, y, z]) says
export function moved(g, move) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...move([p.getX(i), p.getY(i), p.getZ(i)])); if (!g.index) g.computeVertexNormals(); return g; }
// A stone of an arch: between two angles and two radii, `deep` through the wall
export function wedge(a0, a1, r0, r1, deep, e = 0.012) {
  const mid = (a0 + a1) / 2, half = (a1 - a0) / 2;
  return moved(chamfer(2, r1 - r0, deep, e), ([x, y, z]) => { const a = mid + x * half * (1 - 0.012 / half / r1), r = (r0 + r1) / 2 + y; return [cos(a) * r, sin(a) * r, -z]; });
}
// One board from the photograph of painted ones: it has six, each board shows one of them. Upright, its middle at 0. topped(x) = how much higher its upper end is there
const ROWS = [[0.118, 0.268], [0.29, 0.436], [0.456, 0.602], [0.622, 0.768], [0.788, 0.93]];
export function board(rnd, w, h, t, { topped = null, e = 0.005 } = {}) {
  const g = chamfer(w, h, t, e), { position: p, normal: n } = g.attributes, uv = new Float32Array(p.count * 2), [v0, v1] = rnd.pick(ROWS), shift = rnd() * 5;
  for (let i = 0; i < p.count; i++) { const k = abs(n.getX(i)) > 0.8 ? 0.5 + p.getZ(i) / w : 0.5 + p.getX(i) / w; uv[i * 2] = p.getY(i) + shift; uv[i * 2 + 1] = 1 - (v0 + (v1 - v0) * clamp(k)); }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (topped) for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, p.getY(i) + topped(p.getX(i)));
  return g;
}

// ---- Marks ----
// Where each one is in the picture of tools/adobe.py: column and row of its cell from the top on the left, how many cells
export const MARKS = { bricks: [0, 0, 2, 2], bricksWide: [2, 0, 2, 1], bricksSmall: [2, 1, 1, 1], crack: [3, 1, 1, 1], run: [0, 2, 1, 1], soot: [1, 2, 1, 1], crack2: [2, 2, 1, 1], patch: [3, 2, 1, 1], foot: [0, 3, 2, 1], hands: [2, 3, 1, 1], tally: [3, 3, 1, 1] };
// torn = it lies on something that breaks, so it is cut into small pieces that go with it
export function mark(kit, name, w, h, [x, y, z = 0], { tint = '#fff', roll = 0, torn = false, flip = false, lift = 0.003 } = {}) {
  const [i, j, a, b] = MARKS[name], cut = torn ? 0.2 : 9, g = new THREE.PlaneGeometry(w, h, ceil(w / cut), ceil(h / cut)), { uv } = g.attributes;
  for (let k = 0; k < uv.count; k++) uv.setXY(k, (i + (flip ? 1 - uv.getX(k) : uv.getX(k)) * a) / 4, 1 - (j + (1 - uv.getY(k)) * b) / 4);
  kit.put('mudmarks', g, [x, y, z + lift], { uv: 'own', tint, turn: [0, 0, roll], breaks: torn ? { shred: true } : null });
}
// What years did to a face from x0 to x1. keep = [[x0, y0, x1, y1]] where nothing may be. inside = nobody sees rain there
export function aged(kit, rnd, { x0, x1, high, keep = [], torn = false, inside = false, much = 1, tint = '#fff' }) {
  const wide = x1 - x0, full = [...keep], many = n => floor(n * much + rnd());
  const lay = (name, w, h, y0, y1, o = {}) => {
    if (w > wide - 0.1) return;
    for (let i = 0; i < 8; i++) {
      const x = rnd.of(x0 + w / 2 + 0.03, x1 - w / 2 - 0.03), y = rnd.of(y0, max(y0, y1));
      if ((o.over ? keep : full).some(([a, b, c, d]) => x + w * 0.42 > a && x - w * 0.42 < c && y + h * 0.42 > b && y - h * 0.42 < d)) continue;
      if (!o.over) full.push([x - w * 0.4, y - h * 0.4, x + w * 0.4, y + h * 0.4]);
      mark(kit, name, w, h, [x, y], { torn, tint, flip: rnd() < 0.5, ...o });
      return true;
    }
  };
  // The ground is wet after the winter, there the plaster goes first
  for (let i = many(wide * (inside ? 0.12 : 0.3)); i--;) { const w = rnd.of(1.3, 2.5), h = w * rnd.of(0.28, 0.42); lay('foot', w, h, h / 2 - 0.05, h / 2 - 0.02); }
  for (let i = many(wide * (inside ? 0.05 : 0.16)); i--;) { const s = rnd.of(1.0, 1.9); if (rnd() < 0.5) lay('bricks', s, s, s * 0.3, max(s * 0.3, high - s / 2 - 0.1), { roll: 0 }); else lay('bricksWide', s * 1.2, s * 0.6, s * 0.2, max(s * 0.2, high - s * 0.3 - 0.1)); }
  for (let i = many(wide * 0.17); i--;) { const s = rnd.of(0.35, 0.8); lay('bricksSmall', s, s, s * 0.3, high - s / 2 - 0.1, { roll: floor(rnd() * 2) * PI }); }
  for (let i = many(wide * 0.2); i--;) { const s = rnd.of(0.8, 1.7); lay(rnd() < 0.5 ? 'crack' : 'crack2', s, s, 0.5, high - s / 2 - 0.05, { roll: rnd.of(-0.5, 0.5) + (rnd() < 0.4 ? PI : 0) }); }
  for (let i = many(wide * 0.1); i--;) { const s = rnd.of(0.5, 1.0); lay('patch', s, s * 0.9, 0.5, high - s / 2 - 0.1, { roll: rnd.of(-0.4, 0.4) }); }
  if (!inside) for (let i = many(wide * 0.3); i--;) { const w = rnd.of(0.6, 1.4), h = rnd.of(0.8, 1.7); lay('run', w, h, high - h / 2 - 0.02, high - h / 2 - 0.02, { over: true }); }
}

// ---- Walls ----
// The upper side of a hole from the left to the right
function over(path, h, back) {
  const list = [], r = h.w / 2;
  if (h.arch) for (let i = 0; i <= 16; i++) list.push([h.at - cos(i / 16 * PI) * r, h.y1 - r + sin(i / 16 * PI) * r]); else list.push([h.at - r, h.y1], [h.at + r, h.y1]);
  for (const [x, y] of back ? list.reverse() : list) path.lineTo(x, y);
}
export function outline({ x0, x1, high, holes = [], top = null, low = -0.1 }) {
  const s = new THREE.Shape();
  s.moveTo(x0, low);
  for (const h of holes.filter(h => !h.y0).sort((a, b) => a.at - b.at)) { s.lineTo(h.at - h.w / 2, low); over(s, h); s.lineTo(h.at + h.w / 2, low); }
  s.lineTo(x1, low);
  for (const [x, y] of [...(top ?? [[x0, high], [x1, high]])].reverse()) s.lineTo(x, y);
  s.closePath();
  for (const h of holes) if (h.y0) { const hole = new THREE.Path(); hole.moveTo(h.at - h.w / 2, h.y0); over(hole, h); hole.lineTo(h.at + h.w / 2, h.y0); hole.closePath(); s.holes.push(hole); }
  return s;
}
const heightAt = (top, x) => { for (let i = 1; i < top.length; i++) if (x <= top[i][0]) return top[i - 1][1] + (top[i][1] - top[i - 1][1]) * (x - top[i - 1][0]) / (top[i][0] - top[i - 1][0] || 1); return top.at(-1)[1]; };
// Something flat pulled into the wall from z = 0 back, with round edges. It breaks where it is shot, walls = boxes that stop people and shrink with it
export function slab(kit, name, shape, deep, { z = 0, edge = 0.03, tint, walls = [], core = true, colour = null } = {}) {
  const points = l => l.map(p => [p.x, p.y]), { shape: outer, holes } = shape.extractPoints(1), form = outlineForm([outer, ...holes].map(points), deep);
  const g = new THREE.ExtrudeGeometry(shape, edge ? { depth: deep - 2 * edge, bevelEnabled: true, bevelSize: edge, bevelOffset: -edge, bevelThickness: edge, bevelSegments: 2, curveSegments: 1 } : { depth: deep, bevelEnabled: false, curveSegments: 1 });
  if (colour) { const { position: p } = g.attributes, c = new THREE.Color(), col = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.set(colour(p.getZ(i) / (deep - 2 * edge))).toArray(col, i * 3); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
  const at = [0, 0, z - deep + edge], target = kit.shape(g, at, 'clay');
  kit.put(name, g, at, { tint, breaks: { form, surface: 'clay', core, target, walls } });
  kit.breaking(target);
}
// holes = [{ at, w, y0, y1, arch }], y0 = 0 is a door. top = [[x, y], ...] of a broken one. tint = outside, inner = the other side. Its face is at z = 0
export function wall(kit, { x0, x1, high, thick = THICK, holes = [], top = null, name = 'mudplaster', tint = 'clay', inner = tint, edge = 0.03, steps = 0.6 }) {
  const walls = [], stop = (a, b, y0, y1) => { if (b - a > 0.01 && y1 - y0 > 0.01) walls.push(...kit.solid(b - a, y1 - y0, thick, [(a + b) / 2, y0, -thick / 2], 'clay', { shot: false, cases: true }).walls); };
  const piece = (a, b, y0 = 0) => { const n = top ? ceil((b - a) / steps) : 1; for (let i = 0; i < n; i++) { const u = a + (b - a) * i / n, v = a + (b - a) * (i + 1) / n; stop(u, v, y0, top ? heightAt(top, (u + v) / 2) : high); } };
  let x = x0;
  for (const h of [...holes].sort((a, b) => a.at - b.at)) { piece(x, h.at - h.w / 2); if (h.y0) stop(h.at - h.w / 2, h.at + h.w / 2, 0, h.y0); piece(h.at - h.w / 2, h.at + h.w / 2, h.y1); x = h.at + h.w / 2; }
  piece(x, x1);
  slab(kit, name, outline({ x0, x1, high, holes, top }), thick, { edge, walls, colour: k => tintOf(k > 0.5 ? tint : inner) });
}
// The upper edge of a wall, rounded by hands and rain. y = where the wall ends
export function cap(kit, rnd, { x0, x1, y, thick = THICK, tint = 'clay', high = 0.07 }) {
  const n = max(3, round((x1 - x0) / 0.34)), wave = Array.from({ length: n + 1 }, () => [rnd.of(0.5, 1.25), rnd.of(-0.02, 0.025), rnd.of(-0.02, 0.025)]);
  kit.put('mudplaster', net(8, n + 2, (i, j) => {
    const k = max(0, min(n, j - 1)), end = j === 0 || j === n + 2, [h, a, b] = wave[k], c = (1 - i / 8) * PI, w = thick / 2 + 0.022;
    return [x0 + (x1 - x0) * k / n, y - 0.05 + (end ? 0 : sin(c) ** 0.7 * (high * h + 0.05)), -thick / 2 + cos(c) * (w + (cos(c) > 0 ? a : b)) * (end ? 0.8 : 1)];
  }), [0, 0, 0], { tint: tintOf(tint) });
}
// Clay thrown against the foot of a wall every spring
export function skirt(kit, rnd, { x0, x1, tint = 'clay', high = 0.34, deep = 0.1 }) {
  if (x1 - x0 < 0.25) return;
  const n = max(2, round((x1 - x0) / 0.3)), wave = Array.from({ length: n + 1 }, (_, i) => (i % n ? 1 : 0.3) * rnd.of(0.55, 1.2)), P = [[0, 1], [0.12, 0.8], [0.5, 0.42], [1, 0]];
  kit.put('mudplaster', net(n, 3, (i, j) => [x0 + (x1 - x0) * i / n, P[3 - j][1] * high * (0.5 + 0.5 * wave[i]) - 0.02, P[3 - j][0] * deep * wave[i] - 0.004]), [0, 0, 0], { tint: tintOf(tint) });
}
// A band around a hole, painted or of another clay
export function band(kit, h, { w = 0.13, deep = 0.014, tint = 'white', name = 'mudplaster' } = {}) {
  const s = new THREE.Shape(), low = h.y0 ? h.y0 - w : -0.02, big = { ...h, w: h.w + 2 * w, y1: h.y1 + w }, { x: l } = { x: h.at - h.w / 2 };
  if (h.y0) { s.moveTo(big.at - big.w / 2, low); over(s, big); s.lineTo(big.at + big.w / 2, low); s.closePath(); const p = new THREE.Path(); p.moveTo(l, h.y0); over(p, h); p.lineTo(l + h.w, h.y0); p.closePath(); s.holes.push(p); }
  else { s.moveTo(l - w, low); over(s, big); s.lineTo(l + h.w + w, low); s.lineTo(l + h.w, low); over(s, h, true); s.lineTo(l, low); s.closePath(); }
  kit.put(name, new THREE.ExtrudeGeometry(s, { depth: deep + 0.004, bevelEnabled: false, curveSegments: 1 }), [0, 0, -0.004], { tint: tintOf(tint), breaks: { shred: true } });
}
// Dressed stones around an arch or a door, through the whole wall. two = every other one is darker
export function archStones(kit, rnd, h, { thick, high = 0.26, out = 0.025, two = false }) {
  const r = h.w / 2, y = h.y1 - r, n = 2 * round((r + high) * PI / 0.27 / 2) + 1, deep = thick + 2 * out, shade = i => two && i % 2 ? '#b98d68' : rnd.pick(['#fff', '#efe6d8', '#e2d5c0', '#f7ead4']);
  for (let i = 0; i < n; i++) { const key = i === (n - 1) / 2; kit.put('stone', wedge(i / n * PI, (i + 1) / n * PI, r - 0.012, r + high * (key ? 1.22 : rnd.of(0.95, 1.05)), deep + (key ? 0.03 : 0)), [h.at, y, -thick / 2], { tint: shade(i), hit: 'clay' }); }
  for (const s of [-1, 1]) {
    kit.put('stone', chamfer(high + 0.09, 0.1, deep + 0.05, 0.015), [h.at + s * (r + high / 2 + 0.005), y - 0.05, -thick / 2], { tint: '#efe6d8', hit: 'clay' });
    const rows = max(1, round((y - 0.1) / 0.31)), t = (y - 0.1 + 0.06) / rows;
    for (let j = 0; j < rows; j++) { const w = high + (j % 2 ? 0.1 : -0.02) + rnd.of(-0.015, 0.015); kit.put('stone', chamfer(w, t - 0.006, deep - rnd() * 0.012, 0.014), [h.at + s * (r - 0.012 + w / 2), -0.06 + (j + 0.5) * t, -thick / 2], { tint: shade(j + 1), hit: 'clay' }); }
  }
}
