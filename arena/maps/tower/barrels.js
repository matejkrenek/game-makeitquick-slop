// The barrels of the skyscraper, four places in a square of 1.24 m (`drums` in PIECES of plan.js): barrels(kit, rnd) draws them around their middle, their labels look along z. KINDS are what stands there, in some sets one lies in a cradle with a tap instead of two of them.
// Rust, dust and everything written is one sheet, `drums`, laid as a thin skin over the paint, so one paint is enough for all colours. Bullets meet what is drawn (`hit`), people a box for each barrel
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTexture, dice, soft } from '../../../duel/maps/large/kit.js';
import { bend, corners, form, ring, rod, sweep, tub } from '../shapes.js';
import { bar, pipe } from '../things.js';
import { cyl, shade } from './site.js';

const { PI, sin, cos, abs, max, min, round, floor, hypot } = Math, SEG = 42, R = 0.286, HIGH = 0.88;   // parts around, m
const ZINC = '#a9b0b2', DARK = '#1c1e1f', PAINTS = ['#2b5a80', '#8a3322', '#4c6648', '#b98a1c', '#33393d', '#a8551d'];
// Where things lie on the sheet: [x, y, w, h] from its top
const SHEET = 2048, TALL = 1024, SKIN = { rust: [0, 0, 1024, 512], dust: [0, 512, 1024, 512] }, LID = { rust: [1024, 0, 512, 512], dust: [1536, 0, 512, 512] };
const LABEL = { oil: [1024, 512, 256, 320], mix: [1280, 512, 256, 320], fire: [1536, 512, 256, 256], sour: [1792, 512, 256, 256], water: [1536, 768, 512, 128], waste: [1536, 896, 512, 128], brand: [1024, 832, 512, 192] };

// ---- Shapes ----
// [r, y] up the outside, over the rim and down to the middle of what closes it. `closed` = a head with a rim pressed on, otherwise down its inside to the bottom
const FOOT = [[0, 0.012], [0.27, 0.012], [0.281, 0], [0.292, 0], [0.293, 0.017], [0.287, 0.023]];
const bead = (y, out = 0.0115, half = 0.021) => [[R, y - half], [R + out * 0.55, y - half * 0.5], [R + out, y - half * 0.16], [R + out, y + half * 0.16], [R + out * 0.55, y + half * 0.5], [R, y + half]];
const WALL = [...bead(0.3), [R, 0.4], [R, 0.5], ...bead(0.59), ...[0.66, 0.705, 0.75, 0.795].flatMap(y => [[R, y - 0.018], [R + 0.0032, y]]), [R, 0.82], [0.287, 0.857]];
const RIM = [[0.293, 0.863], [0.294, 0.876], [0.289, HIGH], [0.283, 0.877], [0.2805, 0.862]];
const HEAD = [[0.2795, 0.858], [0.236, 0.858], [0.229, 0.8625], [0.12, 0.8625], [0, 0.8625]], INSIDE = [[0.2835, 0.84], [0.2835, 0.6], [0.2835, 0.3], [0.2835, 0.03], [0, 0.03]];
// One of plastic is blown in one piece: round shoulders, thick rings to roll it on, a rim to lift it by
const BLOWN = [[0, 0.016], [0.22, 0.012], [0.25, 0], [0.272, 0.004], [0.285, 0.022], [R, 0.05], [R, 0.25], [0.29, 0.262], [0.2995, 0.272], [0.3, 0.3], [0.29, 0.312], [R, 0.325], [R, 0.45], [R, 0.56], [0.29, 0.572], [0.2995, 0.582], [0.3, 0.61], [0.29, 0.622], [R, 0.635], [R, 0.77], [0.284, 0.79], [0.274, 0.807], [0.268, 0.818], [0.27, 0.828], [0.284, 0.836], [0.2875, 0.846], [0.2875, 0.868], [0.282, 0.878], [0.27, 0.88], [0.262, 0.872], [0.259, 0.85]];
const BLOWN_HEAD = [[0.25, 0.842], [0.12, 0.846], [0, 0.846]], BLOWN_INSIDE = [[0.259, 0.8], [0.275, 0.76], [0.279, 0.5], [0.279, 0.03], [0, 0.03]];
const at = (line, i) => line[min(line.length - 1, max(0, round(i)))];

// Dents push the wall in: [angle, height, how deep, how wide]
const dented = (dents, a, y) => dents.reduce((s, [b, h, deep, wide]) => { const d = abs(((a - b) % (2 * PI) + 3 * PI) % (2 * PI) - PI) * R; return s + deep * soft(1, 0, hypot(d, (y - h) * 1.3) / wide); }, 0);
const bumps = rnd => Array.from({ length: floor(rnd.of(2, 6)) }, () => [rnd() * 2 * PI, rnd.pick([rnd.of(0.1, 0.24), rnd.of(0.38, 0.52), rnd.of(0.68, 0.8)]), rnd.of(0.005, 0.02), rnd.of(0.05, 0.13)]);
// A line turned around y. from, to = angles, out = m over the line
function turnedBy(line, dents, { out = 0, from = 0, to = 2 * PI, seg = SEG, bright, sharp = 0.75 } = {}) {
  const whole = to - from > 2 * PI - 0.01;
  const g = form((u, v) => { const [r, y] = at(line, v * (line.length - 1)), a = from + u * (to - from), q = r > 0.24 ? r + out - dented(dents, a, y) * soft(0.02, 0.07, y) * soft(HIGH, HIGH - 0.06, y) : r; return [q * sin(a), y + (r <= 0.24 ? out : 0), q * cos(a)]; }, seg, line.length - 1, { round: whole && !out, shade: bright && ((u, v) => bright(at(line, v * (line.length - 1))[1], from + u * (to - from))) });
  return out ? g : toCreasedNormals(g, sharp);
}
// Puts the picture of a place on the sheet over a shape whose uv goes from 0 to 1
function printed(g, [x, y, w, h]) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + 0.5 + uv.getX(i) * (w - 1)) / SHEET, 1 - (y + h - 0.5 - uv.getY(i) * (h - 1)) / TALL); return g; }
// The skin over a wall, heights in the picture as they are on the barrel
function skin(kit, line, dents, what, shift) {
  const wall = line.filter(([r], i) => r > 0.262 && i > 1), n = wall.length - 1, g = turnedBy(wall, dents, { out: 0.0011 }), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, min(1, max(0, at(wall, uv.getY(i) * n)[1] / HIGH)));
  kit.put('drums', printed(g, SKIN[what]), [0, 0, 0], { uv: 'own', turn: shift });
}
function lidSkin(kit, line, what, turn) {
  const top = line.map(([r, y]) => [r, y + 0.0011]), g = form((u, v) => { const [r, y] = at(top, v * (top.length - 1)), a = u * 2 * PI; return [r * sin(a), y, r * cos(a)]; }, 36, top.length - 1), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + p.getX(i) / 0.58, 0.5 - p.getZ(i) / 0.58);
  kit.put('drums', printed(g, LID[what]), [0, 0, 0], { uv: 'own', turn });
}
// Something stuck or sprayed on the wall, its middle at angle a and height y
function label(kit, dents, what, a, y, w, tilt = 0) {
  const [, , pw, ph] = LABEL[what], h = w * ph / pw;
  kit.put('drums', printed(form((u, v) => { const p = (u - 0.5) * w, q = (v - 0.5) * h, x = p * cos(tilt) - q * sin(tilt), z = y + p * sin(tilt) + q * cos(tilt), b = a + x / R, r = R + 0.0045 - dented(dents, b, z); return [r * sin(b), z, r * cos(b)]; }, 14, 6), LABEL[what]), [0, 0, 0], { uv: 'own' });
}

// ---- Parts ----
// A plug in the head: a flange, the plug with the cross a key turns it by, or a seal over it
function plug(kit, [x, y, z], r, { seal = null, tint = ZINC } = {}) {
  kit.put('iron', new THREE.CylinderGeometry(r * 1.22, r * 1.34, 0.004, 16), [x, y + 0.002, z], { tint });
  if (seal) { cyl(kit, 'plastic', r * 1.06, 0.007, [x, y + 0.0075, z], { r2: r * 0.98, seg: 18, tint: seal }); cyl(kit, 'plastic', r * 0.55, 0.0015, [x, y + 0.0115, z], { seg: 14, tint: seal }); return; }
  cyl(kit, 'iron', r, 0.009, [x, y + 0.0075, z], { r2: r * 0.95, seg: 18, tint }); cyl(kit, 'dark', r * 0.62, 0.001, [x, y + 0.0122, z], { seg: 14 });
  for (const t of [0.4, 0.4 + PI / 2]) kit.box('iron', r * 1.3, 0.002, r * 0.22, [x, y + 0.0118, z], { edge: 0, turn: t, tint });
}
// A band that clamps a lid on, pulled together by a bolt or by a lever
function clampRing(kit, rnd, a, y = HIGH) {
  const steel = { tint: shade(rnd, '#8d9496') };
  kit.put('iron', toCreasedNormals(new THREE.LatheGeometry([[0.283, y - 0.024], [0.297, y - 0.026], [0.3005, y - 0.02], [0.3015, y - 0.008], [0.2985, y + 0.003], [0.284, y + 0.005]].map(p => new THREE.Vector2(...p)), SEG), 0.8), [0, 0, 0], steel);
  kit.within([0, y - 0.011, 0], a, () => {
    kit.box('dark', 0.012, 0.03, 0.002, [0, -0.0155, 0.301], { edge: 0 });
    for (const s of [-1, 1]) { kit.box('iron', 0.016, 0.022, 0.022, [s * 0.018, -0.011, 0.31], { ...steel, edge: 0.003 }); }
    cyl(kit, 'iron', 0.0045, 0.085, [0.006, 0, 0.313], { lie: 'x', seg: 8, tint: ZINC }); cyl(kit, 'iron', 0.0085, 0.007, [-0.03, 0, 0.313], { lie: 'x', seg: 6, tint: ZINC }); cyl(kit, 'iron', 0.0085, 0.007, [0.03, 0, 0.313], { lie: 'x', seg: 6, tint: ZINC });
    const lever = [[0.02, 0.004, 0.312], [0.08, 0.004, 0.302], [0.15, 0.002, 0.27], [0.17, 0, 0.257]]; kit.put('iron', sweep(bend(lever, 0.03, 3), corners(0.005, 0.018, 0.002, 1)), [0, 0, 0], steel);
  });
}
const lump = (rnd, r) => { const g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.82 + 0.3 * abs(sin(p.getX(i) * 90 + p.getY(i) * 70 + p.getZ(i) * 110)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.75, p.getZ(i) * k); } g.computeVertexNormals(); return g; };
// Something flat and wet with an uneven border, on the ground or in a barrel
function pool(kit, rnd, [x, y, z], r, tint, uneven = 0.3) {
  const f = [rnd() * 7, rnd() * 7, rnd() * 7], edge = a => r * (1 - uneven + uneven * (0.5 + 0.3 * sin(a * 2 + f[0]) + 0.2 * sin(a * 3 + f[1]) + 0.12 * sin(a * 7 + f[2])));
  kit.put('sheen', form((u, v) => { const a = u * 2 * PI, q = edge(a) * (1 - v); return [q * sin(a), v ? 0.0016 : 0, q * cos(a)]; }, 32, 1, { round: true }), [x, y, z], { tint });
}
// A stick that leans in an open barrel: from its bottom on one side over the rim on the other
function leaning(rnd, over, thick = 0.02) { const a = rnd() * 2 * PI, b = a + PI + rnd.of(-0.9, 0.9), r0 = rnd.of(0.05, 0.22), r1 = 0.255 - thick, from = [r0 * sin(a), 0.06, r0 * cos(a)], to = [r1 * sin(b), HIGH, r1 * cos(b)], k = 1 + over; return [from, from.map((v, i) => v + (to[i] - v) * k)]; }
// How bright the paint is: dark at the ground, a little uneven
const grimy = (y, a) => 0.62 + 0.38 * soft(0, 0.2, y) - 0.05 * sin(a * 3 + y * 9);

// ---- Barrels ----
const METAL = { hit: 'metal' };
function steel(kit, rnd, paint, { open = false, dents = bumps(rnd), what = 'rust', bright = grimy, inside = '#6e5a4c' } = {}) {
  const line = [...FOOT, ...WALL, ...RIM];
  if (open) {
    kit.put('painted', turnedBy([...line, ...INSIDE], dents, { bright: (y, a) => bright(y, a) }), [0, 0, 0], { tint: paint, ...METAL });
    kit.put('rust', turnedBy(INSIDE.map(([r, y]) => [max(0, r - 0.0015), y + (r ? 0 : 0.001)]), dents, { bright: y => 0.35 + 0.65 * soft(0.2, 0.85, y), sharp: 0.5 }), [0, 0, 0], { tint: inside });
  } else { kit.put('painted', turnedBy([...line, ...HEAD], dents, { bright }), [0, 0, 0], { tint: paint, ...METAL }); lidSkin(kit, HEAD, 'rust', rnd() * 2 * PI); }
  // The seam it is welded along
  const a = PI + rnd.of(-0.6, 0.6); for (const [y0, y1] of [[0.025, 0.278], [0.325, 0.565], [0.615, 0.855]]) kit.put('painted', new THREE.CylinderGeometry(0.0022, 0.0022, y1 - y0, 5), [(R - dented(dents, a, (y0 + y1) / 2)) * sin(a), (y0 + y1) / 2, (R - dented(dents, a, (y0 + y1) / 2)) * cos(a)], { tint: paint });
  skin(kit, line, dents, what, round(rnd() * SEG) / SEG * 2 * PI);
  return dents;
}
function blown(kit, rnd, paint, { open = false } = {}) {
  const line = open ? [...BLOWN, ...BLOWN_INSIDE] : [...BLOWN, ...BLOWN_HEAD];
  kit.put('plastic', turnedBy(line, [], { bright: grimy }), [0, 0, 0], { tint: paint, ...METAL });
  // Where the two halves of its mould met
  for (const s of [-1, 1]) for (const [y0, y1] of [[0.05, 0.25], [0.325, 0.56], [0.635, 0.77]]) kit.box('plastic', 0.0022, y1 - y0, 0.003, [s * R, y0, 0], { edge: 0, tint: paint });
  skin(kit, BLOWN.slice(0, 28), [], 'dust', round(rnd() * SEG) / SEG * 2 * PI); if (!open) lidSkin(kit, BLOWN_HEAD, 'dust', rnd() * 2 * PI);
  return [];
}
// Its two plugs lie across from each other
const plugs = (kit, rnd, a, big = {}) => { plug(kit, [0.196 * sin(a), 0.8625, 0.196 * cos(a)], 0.031, big); plug(kit, [-0.196 * sin(a), 0.8625, -0.196 * cos(a)], 0.0165, { seal: rnd() < 0.5 ? '#a3261a' : null }); };

const KINDS = {
  // Oil with a pump screwed in, its hose hangs over the side
  oil(kit, rnd, paint) {
    const dents = steel(kit, rnd, paint), a = rnd.of(-0.5, 0.5); label(kit, dents, 'oil', -0.15, 0.445, 0.2); label(kit, dents, 'brand', PI, 0.72, 0.4); plugs(kit, rnd, a, { tint: '#77603a' });
    kit.within([0.196 * sin(a), 0.8625, 0.196 * cos(a)], a, () => {
      const red = { tint: '#8c2418' };
      cyl(kit, 'iron', 0.026, 0.03, [0, 0.025, 0], { seg: 8, tint: ZINC }); cyl(kit, 'iron', 0.0125, 0.1, [0, 0.08, 0], { tint: '#83898b' });
      cyl(kit, 'painted', 0.033, 0.15, [0, 0.19, 0], { ...red, seg: 20, ...METAL }); for (const y of [0.116, 0.262]) { cyl(kit, 'painted', 0.039, 0.013, [0, y, 0], { ...red, seg: 20 }); for (let i = 0; i < 4; i++) cyl(kit, 'iron', 0.0045, 0.018, [0.0335 * sin(i * PI / 2 + 0.8), y, 0.0335 * cos(i * PI / 2 + 0.8)], { seg: 6, tint: ZINC }); }
      // The rod, and the lever that moves it over a link
      cyl(kit, 'iron', 0.0065, 0.09, [0, 0.31, 0], { seg: 10, tint: '#c7ccce' }); kit.box('painted', 0.016, 0.075, 0.012, [-0.036, 0.262, 0], { ...red, edge: 0.003 }); cyl(kit, 'iron', 0.005, 0.03, [-0.036, 0.327, 0], { lie: 'z', seg: 8, tint: ZINC }); cyl(kit, 'iron', 0.005, 0.026, [0, 0.348, 0], { lie: 'z', seg: 8, tint: ZINC });
      for (const s of [-1, 1]) bar(kit, 'iron', [-0.042, 0.324, s * 0.0105], [0.02, 0.36, s * 0.0105], 0.0045, { seg: 6, tint: '#6c7274' }); bar(kit, 'iron', [0.008, 0.353, 0], [0.19, 0.445, 0], 0.0065, { seg: 8, tint: '#6c7274' }); bar(kit, 'rubber', [0.115, 0.407, 0], [0.198, 0.449, 0], 0.012, { seg: 10, tint: DARK });
      // Spout and hose, its nozzle nearly at the ground
      cyl(kit, 'painted', 0.0145, 0.05, [0, 0.225, 0.05], { ...red, lie: 'z' }); cyl(kit, 'iron', 0.018, 0.018, [0, 0.225, 0.08], { lie: 'z', seg: 6, tint: ZINC });
      kit.put('rubber', pipe([[0, 0.225, 0.075], [0.005, 0.215, 0.125], [0.02, 0.09, 0.152], [0.035, -0.15, 0.137], [0.02, -0.42, 0.133], [-0.01, -0.6, 0.137]], 0.0105, 10, 44), [0, 0, 0], { tint: DARK }); for (const [y, x, z] of [[-0.6, -0.01, 0.137]]) { cyl(kit, 'iron', 0.0125, 0.03, [x, y, z], { seg: 10, tint: ZINC }); cyl(kit, 'iron', 0.008, 0.07, [x, y - 0.045, z], { r2: 0.0095, seg: 10, tint: ZINC }); }
      pool(kit, rnd, [0, -0.861, 0.15], 0.1, '#17120c');
    });
  },
  // Fuel, shut and sealed
  fuel(kit, rnd, paint) {
    const dents = steel(kit, rnd, paint); label(kit, dents, 'fire', 0.12, 0.445, 0.165, rnd.of(-0.05, 0.05)); label(kit, dents, 'brand', -0.05, 0.725, 0.36); label(kit, dents, 'fire', PI + 0.3, 0.445, 0.165); plugs(kit, rnd, rnd() * 2 * PI, { seal: rnd.pick(['#c99a1a', '#a3261a']) });
    // A key for the plugs, left on it
    if (rnd() < 0.6) kit.within([rnd.of(-0.06, 0.06), 0.869, rnd.of(-0.05, 0.05)], rnd() * 6, () => { bar(kit, 'iron', [-0.15, 0, 0], [0.13, 0, 0], 0.0065, { seg: 8, tint: '#6b7072' }); kit.box('iron', 0.05, 0.01, 0.034, [-0.15, -0.005, 0], { tint: '#6b7072', edge: 0.003 }); for (const s of [-1, 1]) kit.box('iron', 0.016, 0.013, 0.03, [0.13, -0.006, s * 0.016], { tint: '#6b7072', edge: 0.003 }); });
  },
  // Something for the concrete, in plastic
  mix(kit, rnd) {
    blown(kit, rnd, rnd.pick(['#1d4c8f', '#1d4c8f', '#23282c'])); label(kit, [], 'mix', rnd.of(-0.2, 0.2), 0.45, 0.185); label(kit, [], 'sour', 0.95, 0.45, 0.14);
    for (const [s, r] of [[1, 0.036], [-1, 0.036]]) { const x = s * 0.165, tint = s > 0 ? '#a3261a' : DARK; cyl(kit, 'plastic', r * 1.3, 0.006, [x, 0.848, 0], { seg: 20, tint: '#17396b' }); cyl(kit, 'plastic', r, 0.022, [x, 0.861, 0], { r2: r * 0.96, seg: 20, tint }); for (let i = 0; i < 12; i++) kit.box('plastic', 0.004, 0.018, 0.004, [x + r * sin(i * PI / 6), 0.852, r * cos(i * PI / 6)], { edge: 0, turn: i * PI / 6, tint }); for (const t of [0, PI / 2]) kit.box('plastic', r * 1.5, 0.005, 0.007, [x, 0.8715, 0], { edge: 0.001, turn: t, tint }); }
  },
  // Rain and what fell in, a hose hangs into it
  water(kit, rnd) {
    const blue = rnd() < 0.6, dents = blue ? blown(kit, rnd, '#1d4c8f', { open: true }) : steel(kit, rnd, '#4c6648', { open: true }), y = rnd.of(0.66, 0.76), r = blue ? 0.27 : 0.2815;
    label(kit, dents, 'water', 0, blue ? 0.7 : 0.45, 0.36, rnd.of(-0.04, 0.04)); pool(kit, rnd, [0, y, 0], r, '#26302c', 0);
    for (let i = 0; i < 7; i++) { const a = rnd() * 7, q = r * rnd.of(0.3, 0.88); kit.put(i < 5 ? 'card' : 'ply', new THREE.CircleGeometry(rnd.of(0.008, 0.02), 6).rotateX(-PI / 2), [q * sin(a), y + 0.003, q * cos(a)], { tint: rnd.pick(['#7a6a45', '#5d5a3a', '#8a7c5e']), turn: a }); }
    // A paper cup that floats
    kit.within([rnd.of(-0.1, 0.1), y + 0.008, rnd.of(-0.1, 0.05)], [1.25, rnd() * 6, 0], () => { cyl(kit, 'card', 0.026, 0.09, [0, 0, 0], { r2: 0.036, tint: '#d9d5ca' }); cyl(kit, 'dark', 0.032, 0.001, [0, 0.0455, 0], {}); cyl(kit, 'painted', 0.0305, 0.03, [0, -0.005, 0], { r2: 0.0338, tint: '#7a3b22' }); });
    const a = rnd.pick([-1, 1]) * rnd.of(1.6, 2.2), p = (q, h, b = a) => [q * sin(b), h, q * cos(b)];
    kit.put('rubber', pipe([p(0.12, y - 0.1), p(0.2, 0.8), p(0.272, 0.892), p(0.302, 0.88), p(0.316, 0.7), p(0.312, 0.35, a + 0.12), p(0.308, 0.05, a + 0.2), p(0.306, 0.013, a + 0.5), p(0.304, 0.013, a + 1.1)], 0.0115, 9, 60), [0, 0, 0], { tint: '#3c6b3a' });
  },
  // Offcuts that nobody has carried down
  scrap(kit, rnd, paint) {
    const dents = steel(kit, rnd, paint, { open: true }); label(kit, dents, 'waste', 0, 0.45, 0.38, rnd.of(-0.05, 0.05));
    kit.put('card', form((u, v) => { const a = u * 2 * PI, q = 0.281 * (1 - v); return [q * sin(a), 0.48 + 0.05 * sin(q * 30 + a * 2) * v + 0.03 * cos(a * 3) * (1 - v), q * cos(a)]; }, 20, 5, { round: true }), [0, 0, 0], { tint: '#4d4538' });
    for (let i = 0; i < 6; i++) { const [a, b] = leaning(rnd, rnd.of(0.08, 0.4), 0.012), hook = [b[0] * 1.1 + rnd.of(-0.05, 0.05), b[1] + rnd.of(-0.02, 0.07), b[2] * 1.1 + rnd.of(-0.05, 0.05)]; kit.put('rust', sweep(bend(i % 2 ? [a, b, hook] : [a, b], 0.03, 3), ring(0.0065, 7), { size: k => k % 2 ? 1 : 0.94 }), [0, 0, 0], { tint: '#b98a70' }); }
    for (let i = 0; i < 3; i++) { const [a, b] = leaning(rnd, rnd.of(0.05, 0.34), 0.04).map(p => new THREE.Vector3(...p)); kit.put('ply', sweep([a, b], corners(rnd.of(0.06, 0.1), 0.022, 0.002, 1)), [0, 0, 0], { tint: shade(rnd, '#b0925f', 0.2), uv: 'grain' }); }
    for (const [r, tint] of [[0.024, '#c9ccc6'], [0.017, '#c0561b']]) { const [a, b] = leaning(rnd, rnd.of(0.1, 0.3), r), d = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize(), e = d.clone().multiplyScalar(0.0012).add(new THREE.Vector3(...b)); bar(kit, 'plastic', a, b, r, { seg: 14, tint }); kit.put('dark', new THREE.CircleGeometry(r * 0.84, 12).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d)), e.toArray()); }
    // A bag of cement, empty and crushed
    kit.within([rnd.of(-0.05, 0.05), 0.66, 0.06], [0.5, rnd() * 6, 0.3], () => kit.put('card', form((u, v) => { const a = u * 2 * PI, q = 0.13 * sin(v * PI) ** 0.6 * (1 + 0.22 * sin(a * 5 + v * 7) + 0.12 * sin(a * 9 - v * 11)); return [q * sin(a), (v - 0.5) * 0.3 + 0.02 * sin(a * 4), q * cos(a) * 0.7]; }, 26, 9, { round: true }), [0, 0, 0], { tint: '#b7a88c' }));
  },
  // Where they warmed their hands: holes knocked into it, boards still glow
  fire(kit, rnd) {
    const black = (y, a) => (0.3 + 0.7 * soft(0.2, 0.05, y) + 0.5 * soft(0.62, 0.9, y + 0.04 * sin(a * 5))) * (0.9 + 0.1 * sin(a * 7 + y * 20)), dents = steel(kit, rnd, '#6d4a37', { open: true, bright: black, inside: '#3a312c' });
    for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++) { const a = (i + j / 2) / 9 * 2 * PI, y = 0.13 + j * 0.24, r = R - dented(dents, a, y) + 0.002; kit.within([r * sin(a), y + rnd.of(-0.012, 0.012), r * cos(a)], a, () => {
      const n = 9, k = Array.from({ length: n }, () => rnd.of(0.75, 1.2)), hole = q => form((u, v) => { const t = u * 2 * PI, z = q * k[round(u * n) % n] * (1 - v); return [z * cos(t), z * sin(t), 0]; }, n, 1, { round: true });
      kit.put('rust', hole(0.03), [0, 0, 0], { tint: '#8a6a58' }); kit.put('dark', hole(0.0225), [0, 0, 0.001]); if (j === 0 || rnd() < 0.3) kit.put('lit', hole(rnd.of(0.008, 0.016)), [rnd.of(-0.005, 0.005), -0.006, 0.0018], { tint: j ? '#7a1c04' : '#d8480a' });
    }); }
    kit.put('concrete', new THREE.CircleGeometry(0.278, 24).rotateX(-PI / 2), [0, 0.612, 0], { tint: '#1a1715' }); kit.put('lit', new THREE.CircleGeometry(0.17, 16).rotateX(-PI / 2), [0.02, 0.638, 0.02], { tint: '#a82c04' });
    for (let i = 0; i < 40; i++) { const a = i * 2.4, q = 0.232 * Math.sqrt((i + 0.5) / 40); kit.put('concrete', lump(rnd, rnd.of(0.036, 0.052)), [q * sin(a), 0.62 + rnd.of(-0.004, 0.022) + 0.03 * (1 - q / 0.27), q * cos(a)], { turn: rnd() * 6, tint: rnd() < 0.3 ? '#77716a' : '#1d1a18' }); }
    for (let i = 0; i < 4; i++) { const a = rnd() * 7, b = a + PI + rnd.of(-0.5, 0.5), p = new THREE.Vector3(0.2 * sin(a), 0.63, 0.2 * cos(a)), q = new THREE.Vector3(0.262 * sin(b), 0.9, 0.262 * cos(b)), way = q.clone().sub(p), on = k => p.clone().addScaledVector(way, k), s = corners(rnd.of(0.05, 0.085), 0.024, 0.003, 1), end = rnd.of(1.1, 1.45), burnt = rnd.of(0.5, 0.75);
      kit.put('concrete', sweep([on(0), on(burnt * 0.6), on(burnt)], s, { size: k => k ? 0.97 : 0.7 }), [0, 0, 0], { tint: '#171412' }); kit.put('ply', sweep([on(burnt), on((burnt + end) / 2), on(end)], s), [0, 0, 0], { tint: shade(rnd, '#8c7146', 0.2), uv: 'grain' }); }
  },
  // With a lid that a band holds
  waste(kit, rnd, paint) {
    const dents = steel(kit, rnd, paint), lid = shade(rnd, rnd.pick([paint, '#33393d'])); for (const a of [0, PI + 0.2]) label(kit, dents, 'sour', a, 0.445, 0.2, rnd.of(-0.05, 0.05));
    const top = [[0.289, 0.8835], [0.2815, 0.8845], [0.276, 0.872], [0.22, 0.872], [0.212, 0.8765], [0.11, 0.8765], [0.104, 0.873], [0, 0.873]]; kit.put('painted', turnedBy(top, []), [0, 0, 0], { tint: lid, ...METAL }); lidSkin(kit, top.slice(2), 'rust', rnd() * 6); clampRing(kit, rnd, rnd.of(-0.8, 0.8));
    // Somebody's gloves lie on it
    if (rnd() < 0.7) for (const s of [0, 1]) kit.within([-0.05 + s * 0.11, 0.8785, rnd.of(-0.05, 0.05)], rnd.of(-0.5, 0.5) + s * 0.7, () => { const o = { tint: '#b98a2a' }; kit.box('card', 0.085, 0.016, 0.09, [0, 0, 0], { ...o, edge: 0.007 }); kit.box('card', 0.09, 0.02, 0.055, [0, 0, 0.068], { tint: '#3a4a5a', edge: 0.008 }); for (let i = 0; i < 4; i++) kit.box('card', 0.0185, 0.015, 0.07 - 0.012 * abs(i - 1.4), [(i - 1.5) * 0.021, 0, -0.07], { ...o, edge: 0.006, turn: (1.5 - i) * 0.06 }); kit.box('card', 0.02, 0.015, 0.06, [0.053, 0, -0.01], { ...o, edge: 0.006, turn: -0.6 }); });
  }
};

// One on its side in a cradle, x along it: a tap at its end, a pan under it
const MID = 0.475;
function lying(kit, rnd, paint) {
  const wood = () => ({ tint: shade(rnd, '#a98c5c'), edge: 0.004, uv: 'grain', hit: 'wood' });
  kit.within([-0.08 - HIGH / 2, MID, 0], [0, -PI / 2, 0], () => kit.within([0, 0, 0], [-PI / 2, 0, 0], () => {   // its top looks along x
    const dents = steel(kit, rnd, paint); label(kit, dents, 'brand', PI / 2, 0.45, 0.4); plugs(kit, rnd, PI, { tint: '#77603a' });
  }));
  // The tap of brass and what has dripped into the pan
  kit.within([-0.08 + HIGH / 2, MID - 0.196, 0], 0, () => {
    const brass = { tint: '#b08a3c' };
    cyl(kit, 'iron', 0.021, 0.02, [0.004, 0, 0], { ...brass, lie: 'x', seg: 6 }); cyl(kit, 'iron', 0.0125, 0.07, [0.045, 0, 0], { ...brass, lie: 'x' }); cyl(kit, 'iron', 0.02, 0.036, [0.08, 0.002, 0], { ...brass, seg: 16 }); kit.put('iron', pipe([[0.085, 0, 0], [0.115, -0.002, 0], [0.128, -0.02, 0], [0.129, -0.05, 0]], 0.011, 10, 14), [0, 0, 0], brass); cyl(kit, 'iron', 0.0135, 0.008, [0.129, -0.049, 0], brass);
    cyl(kit, 'iron', 0.006, 0.03, [0.08, 0.034, 0], { ...brass, seg: 8 }); kit.box('painted', 0.016, 0.007, 0.085, [0.08, 0.046, 0.012], { tint: '#8c2418', edge: 0.002 }); cyl(kit, 'iron', 0.0022, 0.05, [0.129, -0.078, 0], { seg: 6, tint: '#17120c' });
  });
  kit.put('iron', tub(0.25, 0.3, 0.03, [[0.02, 0], [0, 0.09], [-0.008, 0.092], [-0.008, 0.096], [0.003, 0.096], [0.022, 0.006]]), [0.482, 0, 0], { tint: '#6f7577', ...METAL }); kit.put('sheen', new THREE.BoxGeometry(0.228, 0.001, 0.278), [0.482, 0.05, 0], { tint: '#17120c' }); pool(kit, rnd, [0.42, 0.001, 0.13], 0.12, '#17120c');
  // Frame: two saddles on feet, held by rails, wedges against the barrel
  for (const x of [-0.36, 0.2]) {
    for (const s of [-1, 1]) { kit.box('ply', 0.07, 0.235, 0.07, [x, 0, s * 0.2], wood()); kit.within([x, 0.262, s * 0.193], [-s * 0.78, 0, 0], () => kit.box('ply', 0.07, 0.045, 0.13, [0, -0.045, 0], wood())); }
    kit.box('ply', 0.045, 0.09, 0.52, [x + 0.057, 0.07, 0], wood()); for (const s of [-1, 1]) for (const y of [0.095, 0.135]) cyl(kit, 'iron', 0.008, 0.006, [x + 0.082, y, s * 0.2], { lie: 'x', seg: 6, tint: ZINC });
  }
  for (const s of [-1, 1]) kit.box('ply', 0.74, 0.08, 0.03, [-0.08, 0.02, s * 0.25], wood());
}

const mixed = (rnd, list) => list.map(v => [rnd(), v]).sort((a, b) => a[0] - b[0]).map(v => v[1]);
export function barrels(kit, rnd) {
  const names = mixed(rnd, Object.keys(KINDS)), paints = mixed(rnd, PAINTS), one = (name, x, z, i) => kit.within([x, 0, z], 0, () => { kit.within([0, 0, 0], rnd.of(-0.35, 0.35), () => KINDS[name](kit, rnd, paints[i])); kit.solid(0.52, HIGH, 0.52, [0, 0, 0], 'metal', { shot: false, cases: true }); });
  if (rnd() < 0.35) { one(names[0], -0.31, -0.31, 0); one(names[1], 0.3, -0.3, 1); kit.within([0, 0, 0.31], 0, () => { lying(kit, rnd, paints[2]); kit.solid(1.1, 0.77, 0.56, [0, 0, 0], 'metal', { shot: false, cases: true }); }); return; }
  for (const [i, [x, z]] of [[-0.31, -0.31], [0.31, -0.3], [-0.3, 0.31], [0.31, 0.32]].entries()) one(names[i], x, z, i);
}

// ---- The sheet ----
export const drumSheet = () => canvasTexture(SHEET, TALL, g => {
  const rnd = dice(271), INK = '#15140f', text = (t, x, y, px, color, wide, align = 'center') => { g.font = `700 ${px}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(t, x, y, wide); };
  g.clearRect(0, 0, SHEET, TALL);
  // Clouds that go on at their borders, worked out at half the size
  const N = 512, M = 256, field = (nx, ny, seed) => { const d = dice(seed), v = Float32Array.from({ length: nx * ny }, () => d()); return (x, y) => { const p = x / N * nx, q = y / M * ny, i = floor(p), j = floor(q), a = p - i, b = q - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b), o = (u, w) => v[(w % ny) * nx + u % nx]; return (o(i, j) * (1 - s) + o(i + 1, j) * s) * (1 - t) + (o(i, j + 1) * (1 - s) + o(i + 1, j + 1) * s) * t; }; };
  const big = field(8, 5, 11), mid = field(24, 14, 23), small = field(72, 40, 37), fine = field(230, 130, 51), runs = field(90, 3, 67);
  const paint = (w, h, x0, y0, W, H, pixel) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), k = c.getContext('2d'), im = k.createImageData(w, h); for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const [r, gr, b, a] = pixel(x, y); im.data[i] = r; im.data[i + 1] = gr; im.data[i + 2] = b; im.data[i + 3] = a * 255; } k.putImageData(im, 0, 0); g.drawImage(c, x0, y0, W, H); };
  const noise = (x, y) => big(x, y) * 0.35 + mid(x, y) * 0.3 + small(x, y) * 0.22 + fine(x, y) * 0.13;
  const rusty = (k, n, dust) => { const a = soft(0.5, 0.56, k), deep = soft(0.55, 0.68, k + 0.12 * (n - 0.5)); return a > 0.02 ? [128 - 66 * deep + 62 * (n - 0.5), 68 - 34 * deep + 40 * (n - 0.5), 36 - 14 * deep, a * 0.96] : [120, 112, 98, dust]; };
  // Rust: where it stands in the wet, where it is rolled, under the rim, and in streaks down from there
  const near = (h, y, wide) => soft(wide, 0, abs(h - y));
  paint(N, M, ...SKIN.rust, (x, y) => { const h = (1 - y / M) * HIGH, n = noise(x, y), f = fine(x, y), run = runs(x, y) ** 3 * (soft(0.02, 0.26, h) * soft(0.31, 0.27, h) + soft(0.36, 0.56, h) * soft(0.6, 0.56, h) + soft(0.6, 0.84, h)); return rusty(n + 0.24 * near(h, 0, 0.08) + 0.13 * near(h, 0.3, 0.018) + 0.13 * near(h, 0.59, 0.018) + 0.12 * near(h, HIGH, 0.03) + 0.13 * run - 0.065, f, 0.1 * soft(0.35, 0.6, mid(x, y)) + 0.4 * soft(0.12, 0, h)); });
  // Dust and splashes of concrete, for plastic
  paint(N, M, ...SKIN.dust, (x, y) => { const h = (1 - y / M) * HIGH, n = noise(x + 90, y + 40), run = runs(x + 60, y) ** 2; return [168, 162, 148, min(0.8, 0.55 * soft(0.62, 0.68, n + 0.2 * soft(0.25, 0, h)) + 0.34 * soft(0.3, 0, h) * n * 1.6 + 0.2 * run * n)]; });
  for (const [what, rust] of [['rust', true], ['dust', false]]) paint(256, 256, ...LID[what], (x, y) => {
    const u = (x - 127.5) / 127.5, v = (y - 127.5) / 127.5, r = hypot(u, v) * 0.29, n = noise(x + (rust ? 0 : 130), y), edge = near(r, 0.268, 0.035), pond = hypot(u - 0.25, v + 0.2) + 0.35 * (mid(x, y) - 0.5), mark = max(near(pond, 0.42, 0.03), 0.6 * near(pond, 0.33, 0.02));
    return rust ? rusty(n + 0.2 * edge + 0.13 * mark - 0.06, fine(x, y), 0.16 + 0.26 * mark + 0.2 * soft(0.45, 0.6, mid(x, y))) : [165, 158, 143, 0.18 + 0.4 * edge + 0.3 * mark + 0.6 * soft(0.55, 0.62, n)];
  });
  // Scratches: along the rings it is rolled on, and wherever something ran into it
  for (const [what, light] of [['rust', '176,180,178'], ['dust', '206,214,222']]) { const [x0, y0, W, H] = SKIN[what]; g.save(); g.beginPath(); g.rect(x0, y0, W, H); g.clip(); g.lineCap = 'round';
    for (let i = 0; i < 175; i++) { const roll = i < 130, h = roll ? rnd.pick([0.3, 0.59]) + rnd.of(-0.008, 0.008) : rnd.of(0.03, 0.86), x = rnd() * W, y = y0 + (1 - h / HIGH) * H, l = roll ? rnd.of(6, 70) : rnd.of(4, 34), t = roll ? rnd.of(-0.03, 0.03) : rnd.of(-1.2, 1.2); g.strokeStyle = `rgba(${light},${rnd.of(0.2, roll ? 0.75 : 0.5)})`; g.lineWidth = rnd.of(0.6, roll ? 3 : 1.3); for (const s of [0, -W]) { g.beginPath(); g.moveTo(x0 + x + s, y); g.lineTo(x0 + x + s + cos(t) * l, y + sin(t) * l); g.stroke(); } }
    g.restore(); }
  // What ran down from the plugs
  { const [x0, y0, W, H] = SKIN.rust; for (let i = 0; i < 9; i++) { const x = x0 + W * 0.5 + rnd.of(-40, 40), l = rnd.of(0.3, 0.9) * H, s = g.createLinearGradient(0, y0, 0, y0 + l); s.addColorStop(0, 'rgba(18,13,8,0.75)'); s.addColorStop(1, 'rgba(18,13,8,0)'); g.fillStyle = s; g.fillRect(x, y0, rnd.of(3, 13), l); } }
  // Labels
  const place = (what, back, fn, wear = 40) => {
    const [x, y, w, h] = LABEL[what]; g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); if (back) { g.fillStyle = back; g.fillRect(3, 3, w - 6, h - 6); } fn(w, h);
    if (back) for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(70,52,30,${rnd.of(0.03, 0.16)})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, rnd.of(4, 46), rnd.of(3, 20), rnd() * 3, 0, 7); g.fill(); }
    // Torn off or worn off
    g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < wear; i++) { const side = back && i % 2, a = side ? rnd.pick([0, w]) : rnd() * w, b = side ? rnd() * h : back && i % 4 === 0 ? rnd.pick([0, h]) : rnd() * h; g.fillStyle = '#000'; g.beginPath(); g.ellipse(a, b, rnd.of(1, side ? 13 : 6), rnd.of(1, side ? 10 : 3.5), rnd() * 3, 0, 7); g.fill(); } g.restore();
  };
  place('oil', '#d9d3c0', w => { g.fillStyle = '#8f1f16'; g.fillRect(3, 3, w - 6, 92); text('RATOS', w / 2, 53, 84, '#ecE6d6', 224); text('MOTOR OIL', w / 2, 126, 50, INK, 224); text('15W-40', w / 2, 182, 70, '#8f1f16', 224); g.fillStyle = INK; g.fillRect(18, 220, w - 36, 3); text('205 L', 20, 250, 40, INK, 84, 'left'); text('NET 178 KG', w - 20, 252, 26, INK, 106, 'right'); text('DO NOT FRY WITH IT', w / 2, 294, 29, INK, 224); });
  place('mix', '#dcdcd2', w => { g.fillStyle = '#1f6b4a'; g.fillRect(3, 3, w - 6, 70); text('SETFAST 9', w / 2, 41, 56, '#e9ece2', 224); text('ADDITIVE FOR CONCRETE', w / 2, 98, 28, INK, 226); for (const [i, t] of ['SHAKE WELL.', '200 KG. GOOD LUCK.'].entries()) text(t, w / 2, 140 + i * 38, 36, INK, 224); g.fillStyle = INK; for (let x = 22; x < w - 26;) { const q = rnd.pick([2, 3, 5]); g.fillRect(x, 214, q, 58); x += q + rnd.pick([2, 3, 4]); } text('LOT 0412   BEST BEFORE: YES', w / 2, 293, 23, INK, 224); });
  const diamond = (what, color, fn) => place(what, null, w => { g.translate(w / 2, w / 2); g.save(); g.rotate(PI / 4); const s = w * 0.68; g.fillStyle = color; g.fillRect(-s / 2, -s / 2, s, s); g.strokeStyle = INK; g.lineWidth = 4; g.strokeRect(-s / 2 + 9, -s / 2 + 9, s - 18, s - 18); g.restore(); fn(); g.translate(-w / 2, -w / 2); }, 18);
  diamond('fire', '#b3261c', () => { g.fillStyle = INK; g.beginPath(); g.moveTo(-4, -88); g.bezierCurveTo(10, -56, 44, -42, 38, -4); g.bezierCurveTo(34, 20, 14, 28, 0, 28); g.bezierCurveTo(-26, 28, -42, 8, -36, -16); g.bezierCurveTo(-32, -32, -22, -34, -22, -50); g.bezierCurveTo(-12, -42, -8, -34, -8, -24); g.bezierCurveTo(2, -44, 4, -62, -4, -88); g.fill(); g.fillRect(-42, 34, 84, 5); text('DIESEL', 0, 58, 32, INK, 70); text('3', 0, 94, 34, INK, 40); });
  diamond('sour', '#d8d6cb', () => { g.fillStyle = INK; for (const s of [-1, 1]) { g.save(); g.translate(s * 34, -46); g.rotate(s * 0.5); g.fillRect(-7, -26, 14, 40); g.restore(); for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(s * 27, -22 + i * 11, 3, 4.5, 0, 0, 7); g.fill(); } g.fillRect(s * 34 - 28, 14, 56, 9); } g.fillRect(-72, 30, 144, 4); text('CORROSIVE', 0, 50, 26, INK, 84); text('8', 0, 88, 36, INK, 40); });
  place('water', null, (w, h) => { text('WATER', w / 2, 46, 88, '#e6e3d8', 480); text('NOT THE GOOD KIND', w / 2, 104, 42, '#e6e3d8', 480); }, 70);
  place('waste', null, (w, h) => { text('SCRAP ONLY', w / 2, 46, 84, '#e6e3d8', 480); text('THIS IS NOT A TOILET', w / 2, 104, 42, '#e6e3d8', 480); }, 70);
  place('brand', null, (w, h) => { text('RATOS', w / 2, 74, 146, '#e6e3d8', 480); text('PETROLEUM', w / 2, 160, 60, '#e6e3d8', 480); }, 110);
});
