// Houses of the city outside of the hospital. The shader draws windows on their walls and what is behind the glass, here is everything that stands out of the walls, only on those that the hospital sees from near, and what stands on roofs.
//   house(pile, glows, { x, z, w, d, h, style, id, tower, far }, rnd)   facades(pile, { x, z, w, d, h, style, id }, tint, rnd) = only what is on its walls
import * as THREE from 'three';
import { columns } from './pile.js';

const { PI, abs, min, max, floor, round, hypot } = Math;
// By style: 0 panels, 1 bricks, 2 offices, 3 and 4 the hospital. wide = about how many m a window takes with the wall around it, high = m of a storey, hole = [left, right, bottom, top] shares of that, deep = m the glass lies in the wall. The shader has the same numbers
export const STYLES = [
  { wide: 2.9, high: 3, hole: [0.2, 0.8, 0.3, 0.8], deep: 0.16 }, { wide: 2.1, high: 3.3, hole: [0.24, 0.76, 0.22, 0.8], deep: 0.26 },
  { wide: 1.5, high: 3.5, hole: [0.05, 0.95, 0.28, 0.94], deep: 0.07 }, { wide: 3.3, high: 3.6, hole: [0.22, 0.78, 0.27, 0.72], deep: 0.2 },
  { wide: 3.3, high: 3.6, hole: [0.22, 0.78, 0.27, 0.72], deep: 0.03 }   // the same with windows of outside/hospital.js: this is only their glass
];
export const SHOP = { hole: [0.05, 0.95, 0.14, 0.84], deep: 0.3 }, EDGE = 0.6;   // the ground floor of houses with shops, m of the wall over the last storey
export const heightWith = (h, style) => max(2, round((h - EDGE) / STYLES[style].high)) * STYLES[style].high + EDGE;
const SKIN = [['#8f8c84', '#7d8286', '#948a78', '#6f7674'], ['#6b4436', '#5a3a30', '#7a5a48', '#544a44'], ['#5a6168', '#4a5258', '#6c6f70', '#3f484c']];
const STONE = ['#a19c90', '#8d877b', '#77756f'], IRON = '#23262a', METAL = '#7c8184', ROOF = '#4c4d50', NEAR = 104;   // m from the hospital

const lighter = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
// Stairs for fires: landings under the windows with rails, steps between them, the last ladder hangs over the street
export function stairs(p, x, floors, H, one) {
  const w = one * 1.7, deep = 1.05;
  for (let i = 1; i < floors; i++) {
    const y = i * H + 0.16;
    for (let k = 0; k < 5; k++) p.box(w, 0.04, 0.13, [x, y, 0.16 + k * 0.2], IRON);
    for (const v of [0.5, 0.95]) { p.box(w, 0.04, 0.04, [x, y + v, deep], IRON); for (const s of [-1, 1]) p.box(0.04, 0.04, deep, [x + s * w / 2, y + v, deep / 2], IRON); }
    for (let k = 0; k <= 8; k++) p.box(0.025, 0.95, 0.025, [x - w / 2 + k / 8 * w, y, deep], IRON);
    for (const s of [-1, 1]) p.within([x + s * w * 0.42, y - 0.5, 0.42], [0.75, 0, 0], () => p.box(0.05, 0.05, 1.05, [0, 0, 0], IRON));
    if (i + 1 === floors) continue;
    const way = i % 2 ? 1 : -1, run = w * 0.7, long = hypot(run, H);
    for (const v of [0.3, 0.85]) p.within([x, y + H / 2, v], [0, 0, way * Math.atan2(H, run)], () => p.box(long, 0.14, 0.035, [0, -0.07, 0], IRON));
    for (let k = 1; k < 13; k++) p.box(0.2, 0.025, 0.55, [x + way * (k / 13 - 0.5) * run, y + k / 13 * H, 0.575], IRON);
  }
  for (const s of [-1, 1]) p.box(0.04, 2.6, 0.04, [x + s * 0.22, H - 2.2, deep - 0.1], IRON);
  for (let k = 0; k < 8; k++) p.box(0.44, 0.03, 0.03, [x, H - 2.1 + k * 0.32, deep - 0.1], IRON);
}
function balcony(p, x, y, w, tone, rnd) {
  const deep = 1.15, h = 1.02, full = rnd() < 0.6;
  p.box(w, 0.14, deep, [x, y - 0.14, deep / 2], '#85837c');
  if (full) { p.box(w - 0.06, h * 0.82, 0.05, [x, y + 0.08, deep - 0.05], tone); for (const s of [-1, 1]) p.box(0.05, h * 0.82, deep - 0.12, [x + s * (w / 2 - 0.05), y + 0.08, deep / 2], tone); }
  else { for (let k = 0, n = round(w / 0.16); k <= n; k++) p.box(0.022, h, 0.022, [x - w / 2 + 0.05 + k / n * (w - 0.1), y, deep - 0.05], IRON); for (const s of [-1, 1]) for (let k = 1; k < 6; k++) p.box(0.022, h, 0.022, [x + s * (w / 2 - 0.05), y, k * 0.18], IRON); }
  p.box(w, 0.05, 0.07, [x, y + h, deep - 0.05], IRON); for (const s of [-1, 1]) p.box(0.06, 0.05, deep, [x + s * (w / 2 - 0.05), y + h, deep / 2], IRON);
  // What people left there
  const k = rnd();
  if (k < 0.2) p.box(0.8, 0.6, 0.35, [x - w * 0.25, y, 0.3], METAL, { data: [0.3] });
  else if (k < 0.42) { p.box(w * 0.8, 0.02, 0.02, [x, y + 1.75, 0.8], IRON); for (let i = 0; i < 4; i++) if (rnd() < 0.8) p.box(0.42, rnd.of(0.45, 0.85), 0.02, [x - w * 0.3 + i * w * 0.2, y + rnd.of(0.95, 1.2), 0.8], rnd.pick(['#a9a79c', '#6d7f92', '#8a4a42', '#5c6a55'])); }
  else if (k < 0.55) { p.round(0.17, 0.35, [x + w * 0.3, y, 0.8], '#6a4434', { top: 0.22 }); p.put('', new THREE.IcosahedronGeometry(0.32, 1), [x + w * 0.3, y + 0.55, 0.8], { tint: '#2c3423' }); }
}
export const cooler = (p, x, y, z) => { p.box(0.82, 0.56, 0.36, [x, y, z + 0.18], '#8e9290', { data: [0.3] }); p.put('', new THREE.CylinderGeometry(0.21, 0.21, 0.02, 12), [x - 0.13, y + 0.28, z + 0.37], { tint: '#191b1d', turn: [PI / 2, 0, 0] }); p.box(0.7, 0.05, 0.3, [x, y - 0.05, z + 0.16], IRON); };

// One wall, seen from outside: x to the right from its middle, z out of it
function facade(p, long, h, { style, id }, tint, rnd) {
  const { wide, high: H, hole: [a, b, c, d] } = STYLES[style], n = columns(long, wide), one = long / n, floors = round((h - EDGE) / H), stone = style === 1 ? rnd.pick(STONE) : lighter(tint, 1.12), at = i => (i + 0.5) * one - long / 2, w = (b - a) * one, shops = style === 1 || style === 2;
  if (style === 2) {
    // Ribs between the windows, a band under each storey
    for (let i = 0; i <= n; i++) p.box(0.1, h - H, i % 4 ? 0.12 : 0.3, [i * one - long / 2, H, 0.08], lighter(tint, i % 4 ? 0.8 : 1.15), { data: [0.25] });
    for (let f = 1; f <= floors; f++) p.box(long, 0.12, 0.16, [0, f * H - 0.06, 0.06], lighter(tint, 1.1), { data: [0.2] });
  } else for (let f = shops ? 1 : 0; f < floors; f++) for (let i = 0; i < n; i++) {
    const y = f * H, x = at(i);
    p.box(w + 0.22, 0.09, 0.2, [x, y + c * H - 0.09, 0.08], stone);
    if (style === 1) { p.box(w + 0.3, 0.24, 0.07, [x, y + d * H, 0.03], stone); p.box(0.2, 0.32, 0.13, [x, y + d * H, 0.05], stone); }
    if (style < 2 && f && rnd() < 0.09) cooler(p, x + 0.1, y + c * H - 0.75, 0);
  }
  if (style === 1) {
    // A cornice on brackets, bands, pillars at the corners
    [[0.32, 0.18, 0.14], [0.18, 0.34, 0.32], [0.16, 0.5, 0.5]].reduce((y, [high, out]) => { p.box(long, high, out, [0, y, out / 2], stone); return y + high; }, h - 0.62);
    for (let i = 0, m = round(long / 0.7); i < m; i++) p.box(0.16, 0.34, 0.3, [(i + 0.5) / m * long - long / 2, h - 0.64, 0.15], lighter(stone, 0.85));
    for (const y of [H - 0.12, H * (floors - 1) - 0.05]) p.box(long, 0.22, 0.13, [0, y, 0.06], stone);
    for (const s of [-1, 1]) p.box(0.5, h - H - 0.6, 0.12, [s * (long / 2 - 0.25), H, 0.05], lighter(tint, 1.12));
    if (floors > 2 && long > 9 && rnd() < 0.6) stairs(p, at(floor(n / 2)), floors, H, one);
  }
  if (style === 0) {
    p.box(long, 0.3, 0.2, [0, h - 0.3, 0.1], lighter(tint, 0.85));
    const tone = rnd.pick(['#7a4a3a', '#5d6f7c', '#8a8157', '#6c6f6b']), step = rnd() < 0.5 ? 2 : 3;
    for (let i = floor(rnd() * step); i < n; i += step) for (let f = 1; f < floors; f++) balcony(p, at(i), f * H + 0.12, min(one * 0.98, 3.1), tone, rnd);
    p.box(2.6, 0.16, 1.5, [at(floor(n / 2)), 2.5, 0.75], '#6f6d66'); for (const s of [-1, 1]) p.box(0.1, 2.5, 0.1, [at(floor(n / 2)) + s * 1.15, 0, 1.35], IRON);
  }
  if (style === 3) { p.box(long, 0.35, 0.3, [0, h - 0.35, 0.15], stone); for (let i = 0; i <= n; i += 2) p.box(0.42, h - 0.4, 0.16, [max(-long / 2 + 0.21, min(long / 2 - 0.21, i * one - long / 2)), 0, 0.07], stone); }
  // Shops: pillars between them, a band for signs, steps
  if (shops) { for (let i = 0; i <= n; i += style === 1 ? 1 : 3) p.box(0.26, H * 0.86, 0.16, [max(-long / 2 + 0.13, min(long / 2 - 0.13, i * one - long / 2)), 0, 0.07], stone); p.box(long, H * 0.13, 0.2, [0, H * 0.845, 0.08], lighter(stone, 0.7)); }
  p.box(long, 0.32, 0.12, [0, 0, 0.05], '#3e3f3e');
  if (style < 2) { const x = (rnd() < 0.5 ? -1 : 1) * (long / 2 - 0.7); p.round(0.055, h - 0.6, [x, 0.2, 0.12], IRON, { seg: 6 }); p.box(0.26, 0.26, 0.2, [x, h - 0.62, 0.12], IRON); }
}
export function facades(p, o, tint, rnd, which = [0, 1, 2, 3]) {   // which = sides: to +z, +x, -z, -x
  const { x, z, w, d } = o;
  [[0, 1, w, d], [1, 0, d, w], [0, -1, w, d], [-1, 0, d, w]].forEach(([u, v, long, deep], i) => {
    const cx = x + u * deep / 2, cz = z + v * deep / 2;
    if (which.includes(i) && hypot(cx, cz) < NEAR && u * cx + v * cz < 14) p.within([cx, 0, cz], i * PI / 2, () => { p.flat = true; facade(p, long, o.h, o, tint, rnd); p.flat = false; });
  });
}
const pipe = (p, x, y, z, h) => { p.round(0.11, h, [x, y, z], METAL, { shine: 0.3 }); p.round(0.2, 0.14, [x, y + h, z], METAL, { top: 0.06, shine: 0.3 }); };

export function house(p, glows, o, rnd) {
  const { x, z, w, d, h, style, id } = o, tint = rnd.pick(SKIN[style]), { wide, high: H } = STYLES[style], near = hypot(x, z) < NEAR + 8;
  // A tower gets narrower on its way up
  const blocks = !o.tower ? [[1, 0, h]] : [[1, 0, heightWith(h * 0.62, style) - EDGE], [0.8, 0, heightWith(h * 0.88, style) - EDGE], [0.56, 0, h]];
  let under = 0;
  for (const [k, , top] of blocks) { p.box(w * k, top - under, d * k, [x, under, z], tint, { walls: [id, style, wide], base: under, top: ROOF }); if (o.tower) p.box(w * k + 0.5, 0.5, d * k + 0.5, [x, top - 0.1, z], lighter(tint, 1.1), { top: ROOF }); under = top; }
  if (o.far) { if (h > 56) { p.round(0.3, 12, [x, h, z], '#33363a', { top: 0.08, seg: 5 }); glows.add(0, [x, h + 12, z], 2.6, '#ff2a1a', { power: 1.6, blinks: 1, phase: id }); } return; }
  if (o.tower) {
    p.round(0.14, 11, [x + 1, h, z], '#2c2f33', { top: 0.04, seg: 6 }); for (const k of [0.4, 0.6, 0.8]) p.round(0.5, 0.1, [x + 1, h + 11 * k, z], '#2c2f33', { seg: 8 });
    for (const [a, b, c] of [[0.8, 0.34, 0.62], [1, -0.44, 0.62], [0.8, -0.35, -0.2]]) p.box(2, 1.4, 1.6, [x + a * w * 0.44 * (b < 0 ? -1 : 1), blocks[a === 1 ? 0 : 1][2] + 0.4, z + d * b * c], METAL, { data: [0.3] });
    glows.add(0, [x + w * 0.27, h + 0.8, z + d * 0.27], 2.2, '#ff2a1a', { power: 1.5, blinks: 1, phase: id }); glows.add(0, [x + 1, h + 11, z], 1.8, '#ff2a1a', { power: 1.3, blinks: 1, phase: id + 2 });
    return;
  }
  // The edge of the roof with a cap, a small house over the stairs with a door, and what stands around it
  for (const s of [-1, 1]) for (const [out, y, high, c] of [[0.3, h - 0.05, 0.75, tint], [0.42, h + 0.7, 0.1, '#8a887f']]) { p.box(w + out, high, out + 0.05, [x, y, z + s * (d / 2 - 0.05)], c); p.box(out + 0.05, high, d + out, [x + s * (w / 2 - 0.05), y, z], c); }
  const a = x + rnd.of(-0.25, 0.25) * w, b = z + rnd.of(-0.2, 0.2) * d, on = (u, v) => [x + rnd.of(-u, u) * w, z + rnd.of(-v, v) * d];
  p.box(3, 2.5, 3.4, [a, h, b], tint, { top: ROOF }); p.box(3.3, 0.14, 3.7, [a, h + 2.5, b], '#6d6b64'); for (const s of [-1, 1]) p.box(0.95, 2, 0.06, [a - 0.5, h, b + s * 1.72], '#2f3436'); p.box(0.06, 0.6, 1, [a + 1.52, h + 1.3, b], '#0c0e11', { data: [1] });
  for (let i = 0, n = 1 + floor(rnd() * 4); i < n; i++) {
    const s = rnd.of(0.9, 1.9), t = rnd.of(0.7, 1.3), [u, v] = on(0.4, 0.36);
    p.box(s, t, s * 0.8, [u, h + 0.12, v], '#84898b', { data: [0.3] });
    if (!near) continue;
    p.round(s * 0.3, 0.1, [u, h + t + 0.12, v], '#2a2d30', { seg: 12 }); for (const k of [-0.4, 0.4]) p.box(0.08, 0.12, s * 0.8, [u + k * s, h, v], IRON); for (let k = 0; k < 5; k++) p.box(s + 0.02, 0.03, s * 0.8 + 0.02, [u, h + 0.3 + k * t * 0.14, v], '#4b4f51');
  }
  if (near) {
    for (let i = 0; i < 4; i++) { const [u, v] = on(0.42, 0.4); pipe(p, u, h, v, rnd.of(0.5, 1.4)); }
    if (rnd() < 0.6) { const [u, v] = on(0.3, 0.3); p.box(1.8, 0.35, 1.2, [u, h, v], '#6a6d6e'); p.box(1.6, 0.25, 1, [u, h + 0.35, v], '#0c1014', { data: [1], small: 0.8 }); }
  }
  if (rnd() < 0.5) for (let i = 0; i < 2; i++) { const [u, v] = on(0.42, 0.42), t = rnd.of(1.2, 2); p.box(0.75, t, 0.6, [u, h, v], '#5d4238'); p.box(0.9, 0.12, 0.75, [u, h + t, v], '#77756f'); for (const k of [-0.18, 0.18]) p.round(0.11, 0.35, [u + k, h + t + 0.12, v], '#7a4a38', { top: 0.09 }); }
  if (rnd() < 0.28) {
    const [u, v] = on(0.25, 0.25), wood = '#59483c';
    for (const s of [-1, 1]) for (const k of [-1, 1]) p.round(0.09, 2.4, [u + s * 0.9, h, v + k * 0.9], '#3a3d40', { seg: 6 });
    for (const s of [-1, 1]) for (const k of [0, 1]) p.within([u + (k ? s * 0.9 : 0), h + 1.2, v + (k ? 0 : s * 0.9)], [0, k * PI / 2, 0.92 * s], () => p.box(2.7, 0.06, 0.06, [0, 0, 0], '#3a3d40'));
    p.box(2.6, 0.14, 2.6, [u, h + 2.3, v], '#3a3d40'); p.round(1.4, 2.4, [u, h + 2.44, v], wood, { top: 1.34, seg: 20 }); for (const k of [0.25, 0.9, 1.55, 2.2]) p.round(1.42, 0.05, [u, h + 2.44 + k, v], IRON, { seg: 20 }); p.round(1.6, 0.95, [u, h + 4.84, v], '#3f4246', { top: 0.06, seg: 20 });
  }
  if (rnd() < 0.5) { const [u, v] = on(0.3, 0.3), long = rnd.of(2.5, 4.5); p.round(0.05, long, [u, h, v], '#2c2f33', { top: 0.03, seg: 5 }); for (const k of [0.6, 0.7, 0.8, 0.9]) p.box(1.3 * (1.3 - k), 0.03, 0.03, [u, h + long * k, v], '#2c2f33'); }
  if (hypot(x, z) < NEAR + 8) facades(p, o, tint, rnd);
  // A shop in the ground floor: an awning, a sign that may still be lit
  if (rnd() < 0.5 && style < 2) {
    const s = rnd.pick([-1, 1]), along = rnd() < 0.5, tone = rnd.pick(['#ff3a2a', '#35d0ff', '#ffb14a', '#7dff9a']), lit = rnd() < 0.3, cloth = rnd.pick(['#57352c', '#2c4a3f', '#4a4f57']);
    p.within([x + (along ? 0 : s * w / 2), 0, z + (along ? s * d / 2 : 0)], along ? s > 0 ? 0 : PI : s * PI / 2, () => {
      for (let i = 0; i < 8; i++) { const u = (i - 3.5) * 0.7, c = i % 2 ? cloth : '#8d897c'; p.quad([[u - 0.35, 2.3, 1.45], [u + 0.35, 2.3, 1.45], [u + 0.35, 2.95, 0.15], [u - 0.35, 2.95, 0.15]], c); p.box(0.7, 0.24, 0.02, [u, 2.07, 1.45], c); }
      p.box(3.2, 0.6, 0.16, [0, 3.05, 0.2], lit ? tone : '#6a6d6e', lit ? { kind: 3, data: [1.3, rnd() < 0.5 ? 3 : 0, id] } : {}); for (const y of [3, 3.65]) p.box(3.4, 0.06, 0.26, [0, y, 0.2], IRON);
    });
    if (lit) glows.add(0, [x + (along ? 0 : s * (w / 2 + 0.6)), 3.3, z + (along ? s * (d / 2 + 0.6) : 0)], 4, tone, { power: 0.35, blinks: 0 });
  }
}
