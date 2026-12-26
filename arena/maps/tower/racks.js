// The stands that hold the tubes of `pipes` in things.js: stands(kit, rnd) draws both, in one of three makes (MAKES): welded steel with stakes in sockets, tubes of a scaffold in clamps, timber nailed together on the site.
// The tubes rest on y TOP over x -AT and AT, between z -INNER and INNER. What stops people is in PIECES of plan.js, bullets meet what is drawn, so they fly between the legs
import * as THREE from 'three';
import { canvasTexture, dice } from '../../../duel/maps/large/kit.js';
import { tub } from '../shapes.js';
import { bar, pipe, slab } from '../things.js';
import { cyl, shade } from './site.js';

const { PI, sin, cos, atan2, hypot } = Math;
export const TOP = 1.2, AT = 1.75, INNER = 0.445, HIGH = 1.8;   // m
const STEEL = '#9aa2a4', DARK = '#33383a', WOOD = '#b0925f';
const CLEAN = [[0, 0, 1], [0, 1, 1]], GRIMY = [[0, 0, 0.42], [0, 0.07, 0.6], [0, 0.32, 1], [0, 1, 1]];   // how bright a post is on its way up, where feet and puddles reach it

export function stands(kit, rnd) {
  const make = rnd.pick(MAKES), paint = rnd.pick(['#c9a227', '#c9a227', '#96482b', '#2f5f86']);
  for (const s of [-1, 1]) kit.within([s * AT, 0, 0], s < 0 ? PI : 0, () => { make(kit, rnd, paint); chocks(kit, rnd); });   // x of a stand looks away from the other one
}

// ---- Parts ----
// A post w x d from y0 to y1, its corners round
function post(kit, name, w, d, y0, y1, [x, z], { r = 0.008, dirt = false, ...o } = {}) {
  const levels = (dirt ? GRIMY : CLEAN).map(([e, y, k]) => [e, y === 1 ? y1 - y0 : y, k]);
  kit.put(name, tub(w, d, r, levels, { n: 2 }), [x, y0, z], o);
}
// A flat bar or a board in the plane of a stand, from [z, y] to [z, y], its middle at x
function strut(kit, name, x, [z0, y0], [z1, y1], wide, thick, o = {}) { const long = hypot(z1 - z0, y1 - y0); kit.put(name, new THREE.BoxGeometry(thick, wide, long), [x, (y0 + y1) / 2, (z0 + z1) / 2], { turn: [-atan2(y1 - y0, z1 - z0), 0, 0], ...o }); }
// The head of a bolt with its washer, on a side that looks along `lie`: 'x', 'z' or up
function bolt(kit, at, { lie = '', side = 1, r = 0.011, tint = STEEL } = {}) {
  const [x, y, z] = at, out = k => lie === 'x' ? [x + side * k, y, z] : lie === 'z' ? [x, y, z + side * k] : [x, y + k, z];
  cyl(kit, 'iron', r * 1.7, 0.003, out(0.0015), { lie, seg: 10, tint }); cyl(kit, 'iron', r, r * 0.9, out(0.003 + r * 0.45), { lie, seg: 6, tint });
}
// A seam of a weld all around a post w x d
function weld(kit, w, d, [x, y, z]) { const o = { tint: '#6d6156', seg: 5 }, a = w / 2, b = d / 2; for (const s of [-1, 1]) { bar(kit, 'iron', [x - a, y, z + s * b], [x + a, y, z + s * b], 0.006, o); bar(kit, 'iron', [x + s * a, y, z - b], [x + s * a, y, z + b], 0.006, o); } }
// Paint that came off a side looking along x or z: rust, and in it bare steel. wide = how wide the side is
function chip(kit, rnd, [x, y, z], turn, wide) {
  const w = rnd.of(0.25, 0.42) * wide, h = w * rnd.of(0.8, 2.6), blot = k => { const s = new THREE.Shape(); for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI, q = k * rnd.of(0.6, 1); s[i ? 'lineTo' : 'moveTo'](cos(a) * w * q, sin(a) * h * q); } return new THREE.ShapeGeometry(s); };
  kit.within([x, y, z], turn, () => { kit.put('rust', blot(1), [0, 0, 0.0008], { tint: '#c79a80' }); if (rnd() < 0.6) kit.put('iron', blot(0.6), [0, 0, 0.0014], { tint: '#7d8385' }); });
}
const worn = (kit, rnd, n, [w, d], [y0, y1], [x, z]) => { for (let i = 0; i < n; i++) { const q = Math.floor(rnd() * 4), turn = q * PI / 2, out = (q % 2 ? w : d) / 2; chip(kit, rnd, [x + sin(turn) * out, y0 + (y1 - y0) * rnd() ** 1.5, z + cos(turn) * out], turn, q % 2 ? d : w); } };
// Wedges that keep the outer tubes from rolling, nailed down
function chocks(kit, rnd) {
  const g = slab([[INNER - 0.1, 0], [INNER - 0.003, 0], [INNER - 0.003, 0.05]], 0.085, 0);
  for (const s of [-1, 1]) kit.within([0, TOP, 0], s > 0 ? -PI / 2 : PI / 2, () => kit.put('ply', g, [0, 0, rnd.of(-0.012, 0.012)], { tint: shade(rnd, '#c9a878'), uv: 'grain' }));
}
// A piece of the sheet of plates: [x, y, w, h] in shares, y from its top
function printed(w, h, [u, v, a, b]) { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let k = 0; k < 4; k++) uv.setXY(k, u + uv.getX(k) * a, 1 - v - b + uv.getY(k) * b); return g; }
const PLATE = [0, 0, 1, 0.375], TAG = [0, 0.375, 0.375, 0.625];
// A tag of who checked it, on a cable tie around a post w wide
function tag(kit, rnd, [x, y, z]) {
  kit.put('rubber', pipe([[x - 0.004, y + 0.03, z - 0.012], [x + 0.012, y + 0.022, z], [x + 0.013, y - 0.004, z + 0.002]], 0.0018, 4, 8), [0, 0, 0], { tint: '#d8d8d0' });
  kit.within([x + 0.012, y - 0.055, z], [0, PI / 2 + rnd.of(-0.2, 0.2), rnd.of(-0.15, 0.15)], () => { kit.box('plastic', 0.066, 0.11, 0.002, [0, -0.055, 0], { tint: '#cfd2cc', edge: 0 }); for (const t of [0, PI]) kit.put('racks', printed(0.066, 0.11, TAG), [0, 0, t ? -0.0015 : 0.0015], { uv: 'own', turn: t }); });
}

// ---- Makes ----
// Welded: a beam of steel on two legs, sockets at its ends with stakes that can be pulled out
function welded(kit, rnd, paint) {
  const o = { tint: shade(rnd, paint, 0.06), hit: 'metal' }, dim = { ...o, tint: shade(rnd, paint, 0.1) }, beam = 2 * INNER;
  // Beam: two flanges, a web with ribs over the legs, rubber on top
  kit.box('rubber', 0.1, 0.008, beam - 0.02, [0, TOP - 0.008, 0], { tint: '#1d1e1f', edge: 0 });
  for (const y of [TOP - 0.02, TOP - 0.15]) kit.box('painted', 0.12, 0.012, beam, [0, y, 0], { ...o, edge: 0.003 });
  kit.box('painted', 0.01, 0.12, beam, [0, TOP - 0.14, 0], { ...dim, edge: 0 });
  for (const z of [-0.36, 0, 0.36]) for (const s of [-1, 1]) kit.box('painted', 0.05, 0.118, 0.008, [s * 0.03, TOP - 0.139, z], { tint: o.tint, edge: 0 });
  for (const s of [-1, 1]) {
    const z = s * 0.36, end = s * (INNER + 0.03);
    // Leg with its plates, seams and bolts
    post(kit, 'painted', 0.08, 0.08, 0.014, TOP - 0.16, [0, z], { ...o, dirt: true, r: 0.01 });
    kit.box('painted', 0.2, 0.014, 0.18, [0, 0, z], { tint: shade(rnd, '#6f6248', 0.1), edge: 0.003 }); weld(kit, 0.08, 0.08, [0, 0.016, z]);
    kit.box('painted', 0.13, 0.01, 0.13, [0, TOP - 0.16, z], { ...dim, edge: 0.002 }); weld(kit, 0.08, 0.08, [0, TOP - 0.162, z]);
    for (const a of [-1, 1]) { for (const b of [-1, 1]) bolt(kit, [a * 0.08, 0.014, z + b * 0.068], { tint: shade(rnd, '#8a7a6a', 0.2) }); kit.within([a * 0.04, 0.014, z], a > 0 ? 0 : PI, () => kit.put('painted', slab([[0, 0], [0.05, 0], [0.05, 0.012], [0.012, 0.1], [0, 0.1]], 0.008, 0), [0, 0, 0], dim)); }
    // Socket and stake
    post(kit, 'painted', 0.09, 0.06, TOP - 0.19, TOP + 0.05, [0, end], { ...o, r: 0.008 }); weld(kit, 0.09, 0.06, [0, TOP - 0.02, end]);
    post(kit, 'painted', 0.062, 0.036, TOP - 0.23, HIGH - 0.012, [0, end], { ...dim, r: 0.006 });
    post(kit, 'plastic', 0.068, 0.042, HIGH - 0.022, HIGH, [0, end], { tint: '#1b1d1e', r: 0.01 });
    for (const a of [-1, 1]) for (let i = 0; i < 5; i++) kit.put('dark', new THREE.CircleGeometry(0.0085, 10), [a * 0.0315, TOP + 0.13 + i * 0.1, end], { turn: a * PI / 2 });
    // The pin through both, on a wire so that nobody loses it
    cyl(kit, 'iron', 0.0075, 0.14, [0.008, TOP - 0.06, end], { lie: 'x', seg: 8, tint: STEEL }); kit.put('iron', new THREE.TorusGeometry(0.017, 0.0028, 5, 14), [0.078, TOP - 0.076, end], { tint: STEEL, turn: rnd.of(-0.5, 0.5) });
    kit.put('iron', pipe([[0.078, TOP - 0.093, end], [0.085, TOP - 0.17, end - s * 0.03], [0.07, TOP - 0.2, end - s * 0.08], [0.05, TOP - 0.15, end - s * 0.1]], 0.0016, 4, 12), [0, 0, 0], { tint: DARK });
    worn(kit, rnd, 9, [0.08, 0.08], [0.06, 0.95], [0, z]); worn(kit, rnd, 4, [0.062, 0.036], [TOP + 0.08, HIGH - 0.05], [0, end]);
  }
  // A cross of flat bars, bolted to plates in the corners and where they meet
  for (const s of [-1, 1]) { strut(kit, 'painted', s * 0.006, [-s * 0.33, 0.2], [s * 0.33, 0.9], 0.045, 0.008, dim); for (const [z, y] of [[-s * 0.315, 0.216], [s * 0.315, 0.884]]) { kit.box('painted', 0.008, 0.1, 0.07, [s * 0.014, y - 0.05, z * 0.93], { ...o, edge: 0 }); bolt(kit, [s * 0.018, y, z * 0.92], { lie: 'x', side: s }); } bolt(kit, [s * 0.01, 0.55, 0], { lie: 'x', side: s, r: 0.013 }); }
  kit.box('painted', 0.05, 0.05, 0.64, [0, 0.1, 0], { ...dim, edge: 0.006 }); for (const s of [-1, 1]) for (const y of [0.1, 0.15]) bar(kit, 'iron', [-0.025, y, s * 0.32], [0.025, y, s * 0.32], 0.005, { tint: '#6d6156', seg: 5 });
  // What it carries, on the side one comes to
  kit.within([0.0055, TOP - 0.08, -0.18], PI / 2, () => { kit.put('racks', printed(0.27, 0.101, PLATE), [0, 0, 0.002], { uv: 'own' }); for (const a of [-1, 1]) for (const b of [-1, 1]) cyl(kit, 'iron', 0.004, 0.003, [a * 0.128, b * 0.043, 0.003], { lie: 'z', seg: 8, tint: STEEL }); });
  if (rnd() < 0.7) tag(kit, rnd, [0.04, 0.99, 0.36]);
}
// Put together from tubes of the scaffolding, with a timber on top
function clamped(kit, rnd) {
  const r = 0.0242, zinc = () => ({ tint: shade(rnd, '#a9b0b2', 0.08), seg: 14, hit: 'metal' }), end = INNER + r + 0.002, near = 2 * r + 0.002, mark = rnd.pick(['#2c5f9a', '#b5381f', '#c9a227']);
  const open = (at, lie, side) => cyl(kit, 'dark', r - 0.004, 0.002, at.map((v, i) => i === 'xyz'.indexOf(lie) ? v + side * 0.0005 : v), { lie: lie === 'y' ? '' : lie, seg: 12 });
  // Two halves around each tube, a block between them, a bolt with its nut. a, b = how the tubes lie
  const clamp = ([x0, y0, z0], a, [x1, y1, z1], b) => {
    const o = { tint: shade(rnd, '#7d7466', 0.15), seg: 12 }, lie = k => k === 'y' ? '' : k;
    cyl(kit, 'iron', r + 0.007, 0.052, [x0, y0, z0], { ...o, lie: lie(a) }); cyl(kit, 'iron', r + 0.007, 0.052, [x1, y1, z1], { ...o, lie: lie(b) });
    kit.box('iron', 0.05, 0.05, 0.05, [(x0 + x1) / 2, (y0 + y1) / 2 - 0.025, (z0 + z1) / 2], { ...o, edge: 0.006 });
    for (const [x, y, z, k] of [[x0, y0, z0, a], [x1, y1, z1, b]]) { const side = x === x0 && x0 < x1 || x === x1 && x1 < x0 ? -1 : 1, at = k === 'y' ? [x + side * 0.012, y, z + Math.sign(-z || 1) * 0.036] : [x + side * 0.012, y + 0.036, z]; cyl(kit, 'iron', 0.0065, 0.075, at, { lie: 'x', seg: 6, tint: STEEL }); cyl(kit, 'iron', 0.012, 0.012, [at[0] + side * 0.03, at[1], at[2]], { lie: 'x', seg: 6, tint: '#c2c6c4' }); }
  };
  for (const s of [-1, 1]) {
    // A board under the foot, a foot on a thread with a nut to set how high it stands
    kit.box('ply', 0.3, 0.038, 0.2, [rnd.of(-0.015, 0.015), 0, s * 0.45], { tint: shade(rnd, '#97794e'), edge: 0.004, uv: 'grain' });
    kit.box('iron', 0.14, 0.006, 0.14, [0, 0.038, s * end], { tint: '#8a9092', edge: 0 }); for (const a of [-1, 1]) cyl(kit, 'iron', 0.006, 0.004, [a * 0.055, 0.046, s * (end - 0.055)], { seg: 8, tint: '#4d4a44' });
    cyl(kit, 'iron', 0.017, 0.15, [0, 0.115, s * end], { tint: '#777d7f', seg: 10 }); for (let i = 0; i < 7; i++) cyl(kit, 'iron', 0.0195, 0.005, [0, 0.055 + i * 0.012, s * end], { tint: '#8f9698', seg: 10 });
    const turn = rnd() * PI; cyl(kit, 'iron', 0.032, 0.024, [0, 0.152, s * end], { tint: '#6d6156', seg: 12 }); for (const q of [0, PI]) kit.within([0, 0.152, s * end], turn + q, () => bar(kit, 'iron', [0.025, 0, 0], [0.075, 0.012, 0], 0.008, { tint: '#6d6156', seg: 6 }));
    // The upright, its mark, a cap
    cyl(kit, 'iron', r, HIGH - 0.17, [0, (HIGH + 0.16) / 2, s * end], zinc()); cyl(kit, 'painted', r + 0.0008, 0.09, [0, 1.62, s * end], { tint: mark }); cyl(kit, 'plastic', r + 0.003, 0.03, [0, HIGH - 0.012, s * end], { tint: '#c0561b' });
    cyl(kit, 'stripes', r + 0.0009, 0.24, [0, 0.62, s * end], { seg: 14 });
    // What carries the timber, tied to the uprights
    const y = TOP - 0.1 - r; cyl(kit, 'iron', r, 1.12, [s * near, y, s * 0.02], { ...zinc(), lie: 'z' }); for (const e of [-1, 1]) { open([s * near, y, s * 0.02 + e * 0.561], 'z', e); clamp([0, y, e * end], 'y', [s * near, y, e * end], 'z'); }
  }
  cyl(kit, 'iron', r, 1.08, [near, 0.27, 0], { ...zinc(), lie: 'z' }); for (const e of [-1, 1]) { open([near, 0.27, e * 0.541], 'z', e); clamp([0, 0.27, e * end], 'y', [near, 0.27, e * end], 'z'); }
  bar(kit, 'iron', [-near, 0.3, -end - 0.03], [-near, 0.98, end + 0.03], r, zinc()); for (const [e, y] of [[-1, 0.322], [1, 0.958]]) clamp([0, y, e * end], 'y', [-near, y, e * end], 'z');
  // The timber, dented by what lay on it, kept in place with wire
  kit.box('ply', 0.11, 0.1, 2 * INNER - 0.01, [0, TOP - 0.1, 0], { tint: shade(rnd, WOOD), edge: 0.006, uv: 'grain', hit: 'wood' });
  for (const z of [-0.3, 0.3]) for (let i = 0; i < 3; i++) { const v = z + i * 0.006; kit.put('iron', pipe([[-0.057, TOP + 0.001, v], [0.057, TOP + 0.001, v], [0.076, TOP - 0.12, v], [0.05, TOP - 0.152, v], [-0.05, TOP - 0.152, v], [-0.076, TOP - 0.12, v], [-0.057, TOP + 0.001, v]], 0.0014, 4, 18), [0, 0, 0], { tint: '#6b5a4a' }); }
  if (rnd() < 0.7) tag(kit, rnd, [r, 1.02, end]);
}
// Nailed together from what was left of the formwork
function nailed(kit, rnd) {
  const wood = (dark = 1) => ({ tint: shade(rnd, dark < 1 ? '#8c7146' : WOOD, 0.14), edge: 0.004, uv: 'grain', hit: 'wood' }), nail = (x, y, z, lie, side) => cyl(kit, 'iron', 0.0048, 0.0024, [lie === 'x' ? x + side * 0.0008 : x, y, lie === 'z' ? z + side * 0.0008 : z], { lie, seg: 7, tint: '#4f4a45' });
  kit.box('ply', 0.12, 0.05, 1, [0, 0, 0], wood(0.5));
  kit.box('ply', 0.12, 0.12, 2 * INNER, [0, TOP - 0.12, 0], wood()); for (const s of [-1, 1]) kit.box('card', 0.119, 0.118, 0.0015, [0, TOP - 0.119, s * INNER], { tint: '#d3b98c', edge: 0 });
  for (const s of [-1, 1]) {
    const z = s * 0.397, plank = INNER + 0.025;
    kit.box('ply', 0.1, TOP - 0.17, 0.1, [0, 0.05, z], wood());
    // The plank outside of it goes on up and holds the tubes, with bolts through the leg
    kit.box('ply', 0.11, HIGH - 0.42, 0.045, [0, 0.42, s * plank], wood()); for (const y of [0.52, 0.86, 1.13]) bolt(kit, [rnd.of(-0.02, 0.02), y, s * (plank + 0.0225)], { lie: 'z', side: s, r: 0.01, tint: '#7f7668' });
    kit.box('stripes', 0.112, 0.1, 0.047, [0, 1.62, s * plank], { edge: 0 });
    // Plates of plywood over the joints, knees under the beam
    for (const a of [-1, 1]) {
      kit.box('ply', 0.012, 0.26, 0.19, [a * (0.056 + 0.006), TOP - 0.29, s * 0.345], { tint: shade(rnd, '#c4a572'), edge: 0, uv: 'grain' });
      for (const y of [-0.26, -0.18, -0.05]) for (const v of [0.275, 0.345, 0.415]) if (y > -0.2 || v > 0.3) nail(a * 0.068, TOP + y + rnd.of(-0.012, 0.012), s * (v + rnd.of(-0.008, 0.008)), 'x', a);
      kit.within([0, 0.05, z - s * 0.05], s > 0 ? PI / 2 : -PI / 2, () => kit.put('ply', slab([[0, 0], [0.09, 0], [0, 0.11]], 0.03, 0), [0, 0, a * 0.03], { tint: shade(rnd, '#a08659'), uv: 'grain' }));
    }
  }
  const lean = rnd.pick([-1, 1]); strut(kit, 'ply', 0.062, [-lean * 0.4, 0.14], [lean * 0.4, 0.86], 0.095, 0.022, wood(0.5)); for (const e of [-1, 1]) for (const [u, v] of [[-0.03, 0.02], [0.02, -0.02], [0.025, 0.028]]) nail(0.073, 0.5 + e * 0.335 + v, e * lean * 0.375 + u, 'x', 1);
  // The same way back on the other side
  strut(kit, 'ply', -0.062, [lean * 0.4, 0.14], [-lean * 0.4, 0.86], 0.095, 0.022, wood()); for (const e of [-1, 1]) for (const [u, v] of [[-0.02, 0.025], [0.022, 0]]) nail(-0.073, 0.5 + e * 0.335 + v, -e * lean * 0.375 + u, 'x', -1);
  kit.within([0.0605, TOP - 0.06, 0], PI / 2, () => kit.put('racks', printed(0.24, 0.09, PLATE), [0, 0, 0.001], { uv: 'own', turn: [0, 0, rnd.of(-0.06, 0.06)] }));
}
const MAKES = [welded, clamped, nailed];

// What is written on them: a plate with what they carry, a tag of the one who checked them
export const rackSheet = () => canvasTexture(512, 512, g => {
  const rnd = dice(61), text = (t, x, y, px, color, wide, align = 'center') => { g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color; g.font = `700 ${px}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.fillText(t, x, y, wide); };
  g.fillStyle = '#d9a514'; g.fillRect(0, 0, 512, 192); g.strokeStyle = '#15140f'; g.lineWidth = 6; g.strokeRect(12, 12, 488, 168); g.fillStyle = '#15140f'; g.fillRect(12, 12, 488, 50);
  text('PIPE RACK', 256, 39, 44, '#d9a514', 440); text('MAX 1500 KG', 256, 104, 76, '#15140f', 440); text('DO NOT CLIMB. THEY DO.', 256, 157, 32, '#15140f', 440);
  g.fillStyle = '#2f7a46'; g.fillRect(0, 192, 192, 320); g.fillStyle = '#e4e6de'; g.fillRect(12, 268, 168, 232); g.fillStyle = '#10130f'; g.beginPath(); g.arc(96, 212, 9, 0, 7); g.fill();
  text('CHECKED', 96, 245, 40, '#e4e6de', 168); for (const [i, [a, b]] of [['DATE', '3 OCT'], ['BY', 'M. K.'], ['NEXT', '']].entries()) { const y = 306 + i * 58; text(a, 20, y, 26, '#10130f', 60, 'left'); text(b, 172, y - 2, 36, '#1d3f8a', 96, 'right'); g.fillStyle = '#7b7f78'; g.fillRect(20, y + 20, 152, 2); }
  text('SAFE', 96, 474, 40, '#2f7a46', 150);
  for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(60,44,24,${rnd.of(0.03, 0.14)})`; g.beginPath(); g.ellipse(rnd() * 512, rnd() * 512, rnd.of(3, 50), rnd.of(2, 18), rnd() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 30; i++) { const x = rnd() * 512, y = rnd() * 180, a = rnd() * 7, l = rnd.of(8, 60); g.strokeStyle = rnd() < 0.5 ? 'rgba(200,200,190,0.5)' : 'rgba(40,30,20,0.35)'; g.lineWidth = rnd.of(0.8, 2.5); g.beginPath(); g.moveTo(x, y); g.lineTo(x + cos(a) * l, y + sin(a) * l); g.stroke(); }
});
