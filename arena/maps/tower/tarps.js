// Cloth around a floor of the skyscraper: the tarpaulin on the scaffolding beside the hoist and the foil that keeps the wind out at the railing.
// Both are grids bent into shape: x to the right and y up as one looks at them, z towards the room. The caller turns them with kit.within()
//   tarpaulin(kit, rnd, { from, to, top });   sheets laced to the pipes of the scaffolding, drawn with it. low = where it ends when it does not reach the floor
//   foil(kit, rnd, { top, turn });            one bay, turn = the one of kit.within(), the wind needs it
// Bullets meet the drawn cloth, people are stopped by shellOf() in plan.js
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTexture, clamp, dice, soft } from '../../../duel/maps/large/kit.js';
import { mark } from '../hospital-surfaces.js';
import { pipe } from '../things.js';
import { cyl, shade } from './site.js';

const { PI, abs, ceil, cos, floor, hypot, max, min, pow, round, sign, sin } = Math;
const FIRST = 2.4, BAY = 2.6, RAILS = [1, 2.2, 3.4], POST = 0.05, RAIL = 0.09;   // m: posts of the scaffolding from the middle of the wall, its pipes along the wall, how far they stand in front of the cloth
const ZINC = '#8d9598', TILE = 2.6, FOIL = 2.4;   // m that one picture covers

// ---- Grids ----
// at(i, j) = [x, y, z] of a corner, uv(i, j), light(i, j) = how bright. cuts = [{ i, from, to, open }]: slits up the column i between two rows, `open` m wide in the middle. from < 0 = open down to the edge
function grid(nu, nv, at, uv, light = () => 1, cuts = []) {
  const pos = [], own = [], col = [], index = [], twins = new Map();
  const add = (i, j, p) => { pos.push(...p); own.push(...uv(i, j)); const k = light(i, j); col.push(k, k, k); return pos.length / 3 - 1; };
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const p = at(i, j), cut = cuts.find(c => c.i === i && j > c.from && j < c.to);
    if (!cut) { add(i, j, p); continue; }
    const k = cut.from < 0 ? 1 - j / cut.to : sin(PI * (j - cut.from) / (cut.to - cut.from)), wide = cut.open / 2 * pow(k, 0.8);
    add(i, j, [p[0] - wide, p[1], p[2] + wide * 0.35]);
    twins.set(j * (nu + 1) + i, [p[0] + wide, p[1], p[2] - wide * 0.2]);
  }
  for (const [k, p] of twins) twins.set(k, add(k % (nu + 1), floor(k / (nu + 1)), p));
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, d = a + nu + 1, left = twins.get(a) ?? a, up = twins.get(d) ?? d; index.push(left, a + 1, d + 1, left, d + 1, up); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(own, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
// Thin, but closed: what bullets meet
function thick(g, deep = 0.006) {
  const a = g.toNonIndexed(), b = a.clone(), p = b.attributes.position;
  for (let i = 0; i < p.count; i += 3) { const q = [0, 1, 2].map(k => [p.getX(i + k), p.getY(i + k), p.getZ(i + k) - deep]); [q[0], q[2], q[1]].forEach((v, k) => p.setXYZ(i + k, ...v)); }
  return mergeGeometries([a, b]);
}

// ---- The tarpaulin ----
const BLUES = ['#4a82ab', '#447a9f', '#5089ad', '#3f739b'], OTHERS = ['#5d8a6a', '#9aa3a2', '#b0713a'];
export function tarpaulin(kit, rnd, { from, to, top, low = 0 }) {
  const hem = top - 0.2, rail = top - 0.08, phase = rnd() * 9, belly = Array.from({ length: 20 }, () => rnd.of(0.07, 0.17)), grounded = low === 0;
  // How the wind pulls it out between the posts, and folds that run from where it is tied
  const deep = (x, y) => {
    const u = (abs(x) - FIRST) / BAY, bay = floor(u), f = u - bay, k = clamp((y - low) / (hem - low)), tied = abs(f - 0.5) * 2;
    let z = -belly[(bay + 1) * 2 + (x < 0 ? 1 : 0)] * pow(sin(PI * f), 1.1) * pow(sin(PI * clamp(k * 0.94 + 0.03)), 0.6);
    z += 0.014 * cos(x * 2 * PI / 0.52) * Math.exp(-(hem - y) / 0.42);
    z += 0.016 * sin(x * 7.3 + phase + 0.9 * sin(y * 1.7 + phase)) * (1 - 0.7 * pow(tied, 4)) + 0.007 * sin(x * 17 + y * 2.6 + 2 * sin(y * 2.3));
    z += 0.018 * sin(9 * (y - k * 0.5) + 5.5 * f * (bay % 2 ? 1 : -1) + phase) * pow(tied, 1.5) * (1 - pow(tied, 8));   // drawn askew by the ties
    return clamp((z + 0.2) / 0.212) * 0.212 - 0.2;
  };
  const wide = 2 * BAY, s = sign(from + to), ends = [];
  if (from * to < 0) ends.push([from, to]); else { const [a, b] = [min(abs(from), abs(to)), max(abs(from), abs(to))]; for (let x = a, end = FIRST + wide; x < b - 0.3; x = end, end += wide) { const e = min(end, b); ends.push(s > 0 ? [x, e] : [-e, -x]); } }
  const odd = rnd() < 0.55 ? floor(rnd() * ends.length) : -1, print = ends.length > 1 ? floor(rnd() * ends.length) : -1;
  ends.forEach(([x0, x1], n) => {
    const over = 0.012 * (n % 2), tint = n === odd ? rnd.pick(OTHERS) : shade(rnd, rnd.pick(BLUES), 0.06), a = x0 - (n % 2 ? 0.16 : 0), b = x1 + (n % 2 && n < ends.length - 1 ? 0.16 : 0), long = b - a, shift = rnd() * TILE, nu = ceil(long / 0.1);
    // Rows follow the cloth: below 0 it lies on the floor
    const rows = [...grounded ? [-0.24, -0.15, -0.07, 0, 0.05, 0.12, 0.22] : [low]]; { const last = rows.at(-1), n = ceil((hem - last) / 0.13); for (let i = 1; i <= n; i++) rows.push(last + (hem - last) * i / n); }
    const point = (x, v, out = 0) => {
      const loose = grounded ? soft(0.16, 0, v) : 0, lies = max(0, -v) * (0.8 + 0.25 * sin(x * 5.1 + phase));
      return [x, v > 0.03 || !grounded ? v : 0.012 + 0.018 * soft(0.03, -0.1, v) * (1 + sin(x * 11 + phase)) * soft(-0.26, -0.12, v) + max(0, v) * 0.5, deep(x, max(v, 0)) * (1 - 0.5 * loose) + 0.07 * loose + lies + over + out];
    };
    const light = (x, v) => {
      const folds = deep(x, v) * 2 - deep(x - 0.09, v) - deep(x + 0.09, v), mud = grounded ? soft(0.75 + 0.3 * sin(x * 2.3 + phase), 0, v) : 0;
      return clamp(1 + 7 * folds) * (1 - (v < 0 ? 0.6 : 0.42) * mud) * (1 - 0.12 * soft(0.5, 0, hem - v));
    };
    const cuts = [];
    if (grounded) for (let i = 0; i < 2; i++) if (rnd() < 0.75) { const start = 9 + floor(rnd() * 12), high = 4 + floor(rnd() * 6), c = 6 + floor(rnd() * (nu - 12)); if (cuts.every(o => abs(o.i - c) > 5) && start + high < rows.length - 3) cuts.push({ i: c, from: start, to: start + high, open: rnd.of(0.05, 0.15) }); }
    const X = i => a + long * i / nu, g = grid(nu, rows.length - 1, (i, j) => point(X(i), rows[j]), (i, j) => [X(i) + shift, rows[j]], (i, j) => light(X(i), rows[j]), cuts);
    kit.put('canvas', g, [0, 0, 0], { uv: 'own', tint });
    kit.shape(thick(g), [0, 0, 0], 'cloth');
    // A piece of something that follows the cloth: x, y of its middle, how large, turned
    const patch = (name, cx, cy, w, h, { out = 0.004, turn = 0, tint: c = '#fff', step = 0.08, dress = null } = {}) => {
      const mu = max(1, ceil(w / step)), mv = max(1, ceil(h / step)), q = grid(mu, mv, (i, j) => { const u = (i / mu - 0.5) * w, v = (j / mv - 0.5) * h; return point(cx + u * cos(turn) - v * sin(turn), cy + u * sin(turn) + v * cos(turn), out); }, (i, j) => [i / mu, j / mv]);
      kit.put(name, dress ? mark(q, dress) : q, [0, 0, 0], { uv: 'own', tint: c });
    };
    const edge = shade(rnd, tint, 0.03), dark = '#' + new THREE.Color(edge).multiplyScalar(0.72).getHexString();
    // Its edge is folded over and sewn
    for (const y of grounded ? [hem - 0.03] : [hem - 0.03, low + 0.03]) patch('canvas', (a + b) / 2, y, long, 0.06, { tint: dark, step: 0.1 });
    for (const x of [a + 0.03, b - 0.03]) patch('canvas', x, (hem + max(low, 0.1)) / 2, 0.06, hem - max(low, 0.1), { tint: dark, step: 0.13 });
    // Eyelets, a rope from one to the next around the rail over it
    const rope = [], ring = (x, y) => { const p = point(x, y, 0.006); kit.put('iron', new THREE.TorusGeometry(0.0125, 0.0045, 4, 10), p, { tint: '#c4b98e' }); kit.put('dark', new THREE.CircleGeometry(0.0095, 8), [p[0], p[1], p[2] - 0.001]); return p; }, count = round((long - 0.12) / 0.5), line = rnd.pick(['#c9b98f', '#c8602a', '#d3d6cf']);
    for (let i = 0; i <= count; i++) { const x = a + 0.06 + (long - 0.12) * i / count, [, y, z] = ring(x, hem - 0.035); rope.push([x - 0.02, y + 0.03, z + 0.012], [x, y - 0.002, z + 0.004], [x + 0.03, y + 0.05, z + 0.02], [x + 0.09, rail + 0.028, POST + 0.01], [x + 0.13, rail, POST - 0.03], [x + 0.2, rail - 0.05, POST - 0.02]); }
    kit.put('rubber', pipe(rope.slice(0, -3), 0.0055, 4, rope.length * 2), [0, 0, 0], { tint: line });
    // Ties around the posts, the ends hang
    if (grounded) for (let x = s * FIRST, i = 0; abs(x) < abs(b) + abs(a); x += s * BAY, i++) { if (x < a + 0.02 || x > b + 0.02) continue; for (let y = 0.45; y < hem - 0.3; y += 0.62) { if (rnd() < 0.12) continue; const p = ring(x - 0.05, y), q = [x, y + 0.02, POST + 0.034], tail = rnd.of(0.08, 0.22), c = i % 2 ? '#1d2022' : line; kit.put('rubber', pipe([p, [x - 0.038, y + 0.012, POST], q, [x + 0.036, y + 0.018, POST], [x + 0.01, y - 0.01, 0.022], p], 0.0045, 4, 14), [0, 0, 0], { tint: c }); kit.put('rubber', pipe([q, [x + 0.006, y - tail * 0.5, POST + 0.038], [x + rnd.of(-0.03, 0.03), y - tail, POST + 0.034]], 0.004, 4, 5), [0, 0, 0], { tint: c }); } }
    if (!grounded) return;
    // Threads over the slits, and a slit that somebody has taped
    for (const o of cuts) { const x = X(o.i); for (let j = o.from + 1; j < o.to; j++) if (rnd() < 0.7) { const w = o.open / 2 * pow(sin(PI * (j - o.from) / (o.to - o.from)), 0.8), [, y, z] = point(x, rows[j]); kit.put('rubber', pipe([[x - w, y + 0.01, z + w * 0.3], [x, y - rnd.of(0.01, 0.05), z], [x + w * rnd.of(0.2, 1), y - rnd.of(-0.02, 0.03), z - w * 0.2]], 0.0016, 3, 5), [0, 0, 0], { tint: edge }); } }
    const free = () => rnd.of(a + 0.7, b - 0.7);
    if (rnd() < 0.8) { const x = free(), y = rnd.of(1.2, 1.9), t = rnd.of(-0.5, 0.5), h = rnd.of(0.45, 0.7); patch('dark', x, y, 0.02, h, { turn: t, out: 0.003, step: 0.06 }); for (let i = 0; i < 4; i++) { const v = (i / 3 - 0.5) * h; patch('tape', x - v * sin(t), y + v * cos(t), rnd.of(0.2, 0.3), 0.05, { turn: t + rnd.of(-0.25, 0.25), out: 0.006 + i * 0.001, tint: '#7f8688' }); } }
    // A piece of another tarpaulin is glued over a hole
    if (rnd() < 0.6) { const x = free(), y = rnd.of(0.7, 2.8), w = rnd.of(0.35, 0.6), h = rnd.of(0.3, 0.5), t = rnd.of(-0.15, 0.15); patch('canvas', x, y, w, h, { turn: t, out: 0.007, tint: rnd.pick(['#35607f', '#6f8f7a', '#8f9a9b']) }); for (const q of [-1, 1]) { patch('tape', x - q * h / 2 * sin(t), y + q * h / 2 * cos(t), w + 0.1, 0.05, { turn: t, out: 0.01, tint: '#7a8183' }); patch('tape', x + q * w / 2 * cos(t), y + q * w / 2 * sin(t), 0.05, h + 0.08, { turn: t, out: 0.012, tint: '#7a8183' }); } }
    if (n === print) patch('halvor', (a + b) / 2, 2.1, 3, 1.05, { out: 0.005, step: 0.1 });
    for (let i = 0; i < 3; i++) patch('grime', free(), hem - rnd.of(0.75, 1.1), rnd.of(0.6, 1.2), rnd.of(1.3, 1.9), { out: 0.0055 + i * 0.0006, dress: rnd.pick(['run', 'run2']), step: 0.12 });
    if (rnd() < 0.5) { const x = free(), y = rnd.of(1.1, 1.5); patch('blood', x, y, 0.24, 0.24, { out: 0.008, turn: rnd.of(-0.5, 0.5), dress: 'hand' }); patch('dried', x + 0.1, y - 0.42, 0.26, 0.7, { out: 0.0075, dress: 'wiped' }); }
    // What holds it down
    for (let x = a + rnd.of(0.4, 0.9); x < b - 0.4; x += rnd.of(1.3, 2.1)) weight(kit, rnd, x, 0.14);
  });
  if (!grounded) return;
  // The scaffolding: posts on plates, pipes along the wall, a clamp where they cross
  const a = min(abs(from), abs(to)), b = max(abs(from), abs(to)), zinc = () => ({ tint: shade(rnd, ZINC, 0.06) }), mid = s * (a + b) / 2;
  for (let x = FIRST; x < b; x += BAY) {
    cyl(kit, 'iron', 0.026, top, [s * x, top / 2, POST], { seg: 12, ...zinc() }); cyl(kit, 'iron', 0.034, 0.05, [s * x, 0.05, POST], { seg: 12, tint: '#6d7578' }); kit.box('iron', 0.14, 0.008, 0.14, [s * x, 0.03, POST], { tint: '#6d7578', edge: 0 }); kit.box('ply', 0.24, 0.03, 0.2, [s * x, 0, POST + 0.02], { tint: '#97794e', edge: 0.004, uv: 'grain' });
    for (const y of RAILS) if (y < top - 0.2) clampOn(kit, [s * x, y, 0]);
  }
  for (const y of RAILS) if (y < top - 0.2) { cyl(kit, 'iron', 0.024, b - a - 0.1, [mid, y, RAIL + 0.012], { lie: 'x', seg: 10, ...zinc() }); for (const e of [a + 0.05, b - 0.05]) cyl(kit, 'plastic', 0.027, 0.04, [s * e, y, RAIL + 0.012], { lie: 'x', seg: 10, tint: '#c0561b' }); }
  cyl(kit, 'iron', 0.022, b - a, [mid, rail, POST], { lie: 'x', seg: 8, ...zinc() });
  cyl(kit, 'iron', 0.026, top, [s * (b - 0.03), top / 2, POST], { seg: 12, ...zinc() });   // at the corner of the house
}
// Two halves of a clamp around a post, two around a pipe, bolts with nuts
function clampOn(kit, [x, y]) {
  const o = { tint: '#6a6d62' };
  cyl(kit, 'iron', 0.034, 0.05, [x, y, POST], { seg: 12, ...o }); cyl(kit, 'iron', 0.032, 0.05, [x, y, RAIL + 0.012], { lie: 'x', seg: 12, ...o });
  for (const q of [-1, 1]) { kit.box('iron', 0.026, 0.022, 0.012, [x + q * 0.043, y - 0.011, POST], { ...o, edge: 0.002 }); cyl(kit, 'iron', 0.006, 0.05, [x + q * 0.047, y, POST + 0.006], { lie: 'z', seg: 6, tint: '#a9aea9' }); cyl(kit, 'iron', 0.011, 0.01, [x + q * 0.047, y, POST + 0.034], { lie: 'z', seg: 6, tint: '#a9aea9' }); }
}
// A bag of sand, two bricks or a piece of timber lies on the end of the cloth, x along it, z from it
function weight(kit, rnd, x, z) {
  const k = rnd(), turn = rnd.of(-0.2, 0.2);
  if (k < 0.5) kit.within([x, 0.012, z + 0.02], turn, () => { for (let i = 0; i < (k < 0.18 ? 2 : 1); i++) kit.within([i * 0.05, i * 0.1, 0], i * 0.25, () => { const tint = shade(rnd, rnd.pick(['#a39272', '#b8b4a4', '#8c8f7c'])), g = new THREE.SphereGeometry(1, 18, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const [a, b, c] = [p.getX(i), p.getY(i), p.getZ(i)], box = v => sign(v) * pow(abs(v), 0.55); p.setXYZ(i, box(a) * 0.24, max(-0.055, box(b) * 0.06 * (1 - 0.35 * a * a) + 0.006 * sin(a * 14) * c), box(c) * 0.125 + 0.008 * sin(a * 9)); } g.computeVertexNormals(); kit.put('concrete', g, [0, 0.055, 0], { tint }); kit.put('concrete', new THREE.CylinderGeometry(0.045, 0.02, 0.07, 8).rotateZ(-PI / 2).scale(1, 0.5, 1), [0.26, 0.05, 0], { tint }); cyl(kit, 'rubber', 0.021, 0.012, [0.235, 0.052, 0], { lie: 'x', seg: 8, tint: '#3b3a34' }); }); });
  else if (k < 0.75) for (const q of [0, 1]) kit.box('concrete', 0.24, 0.09, 0.115, [x + q * 0.27, 0.014, z + 0.03 + q * 0.02], { tint: shade(rnd, '#8d4a35'), edge: 0.006, turn: turn + q * 0.3 });
  else kit.box('ply', rnd.of(0.9, 1.3), 0.07, 0.1, [x, 0.014, z + 0.03], { tint: shade(rnd, '#a58c62'), edge: 0.005, turn: turn * 0.4, uv: 'grain' });
}

// ---- The foil ----
// Its picture starts at the top, and whole TILES of it further down say where the wind blows it: 0 = +z, 1 = +x, 2 = -x of the world, 3 more = its lower end is loose
const FAR = 100 * FOIL;
export function foil(kit, rnd, { top, turn }) {
  const way = abs(turn) < 0.1 ? 0 : turn > 0 ? 1 : 2, torn = floor(rnd() * 3), wide = 2.42, tape = rnd.pick(['#b23a22', '#c9a227', '#aeb4b5']);
  const sheets = [-1, 0, 1].map(n => {
    const loose = n + 1 === torn, phase = rnd() * 9, nu = 56, nv = 24, z0 = 0.15 + (n & 1 ? 0 : 0.016), mid = n * 2.25, jag = Array.from({ length: nu + 1 }, () => rnd.of(-0.09, 0.09)), slope = rnd.of(-0.3, 0.3);
    const ends = i => loose ? 1.1 + slope * (i / nu - 0.5) * 2 + jag[i] : -0.2;
    // Many small folds under the lath become a few wide ones
    const point = (x, y) => {
      const k = clamp((top - y) / top), lies = max(0, -y), u = x + phase;
      const z = z0 + 0.03 + 0.016 * sin(u * 31 + sin(u * 7)) * (1 - soft(0, 0.35, k)) + (0.036 * sin(u * 12.4 + 1.6 * sin(u * 2.3) + 0.5 * sin(y * 1.1)) + 0.014 * sin(u * 23 + 1.2 * y)) * soft(0, 0.3, k);
      return [mid + x, max(y, 0.012 + 0.012 * (1 + sin(u * 13)) * soft(0, 0.1, lies)), z + lies * 0.9 + 0.05 * soft(0.2, 0, y)];
    };
    const cuts = loose ? [9, 21, 37, 48].map(i => ({ i: i + floor(rnd() * 5) - 2, from: -1, to: 6 + floor(rnd() * 11), open: rnd.of(0.02, 0.07) })) : rnd() < 0.6 ? [{ i: 12 + floor(rnd() * 30), from: 8, to: 13 + floor(rnd() * 4), open: 0.08 }] : [];
    const at = (i, j) => { const x = (i / nu - 0.5) * wide, low = ends(i); return point(x, low + (top - low) * j / nv); };
    kit.put('sheet', grid(nu, nv, at, (i, j) => { const low = ends(i); return [((i / nu - 0.5) * wide + phase) * 1.12, -(top - low) * (1 - j / nv) - FAR * (way + (loose ? 3 : 0))]; }, () => 1, cuts), [0, 0, 0], { uv: 'own', tint: ['#e9f1f1', '#dfeaec', '#eef0ea'][n + 1] });
    if (!loose) for (let x = mid - 0.8 + rnd.of(-0.2, 0.2); x < mid + 1; x += rnd.of(0.8, 1.3)) weight(kit, rnd, x, z0 + 0.12);
    return { loose, mid, point };
  });
  // Two laths hold it, screws, folded foil sticks out over them
  for (const n of [-1, 0, 1]) { const o = { tint: shade(rnd, '#a58c62'), edge: 0.004, uv: 'grain' }, y = top - 0.05 + rnd.of(-0.006, 0.006); kit.box('ply', 2.28, 0.05, 0.022, [n * 2.29, y, 0.196], o); kit.box('ply', 2.28, 0.06, 0.03, [n * 2.29, y - 0.004, 0.13], o); for (let i = 0; i < 6; i++) { cyl(kit, 'iron', 0.007, 0.005, [n * 2.29 - 1 + i * 0.4, y + 0.025, 0.209], { lie: 'z', seg: 8, tint: '#c2c6c4' }); } }
  for (const x of [-3.1, -1.1, 1.1, 3.1]) kit.box('iron', 0.05, 0.5, 0.012, [x, top - 0.06, 0.118], { tint: ZINC, edge: 0 });
  // Tape where two sheets meet, short pieces that let go at one end
  for (const x of [-1.125, 1.125]) { const [a, b] = x < 0 ? sheets : sheets.slice(1), low = a.loose || b.loose ? 1.6 : 0.3; for (let y = low; y < top - 0.3; y += rnd.of(0.42, 0.62)) { const t = rnd.of(-0.2, 0.2), off = rnd() < 0.25 ? 0.07 : 0, w = 0.34; kit.put('tape', grid(8, 1, (i, j) => { const u = (i / 8 - 0.5) * w; const v = (j - 0.5) * 0.05, s = (u > 0 ? a.point(x + u - a.mid, y) : b.point(x + u - b.mid, y)), q = max(s[2], u > 0 ? b.point(x + u - b.mid, y)[2] : a.point(x + u - a.mid, y)[2]); return [x + u - v * t, y + v + u * t, q + 0.012 + off * soft(0.03, w / 2, u)]; }, (i, j) => [i / 8, j]), [0, 0, 0], { uv: 'own', tint: tape }); } }
  // The piece that came off lies crumpled at the feet of the loose sheet
  const { mid } = sheets.find(s => s.loose); kit.within([mid + rnd.of(-0.4, 0.4), 0, 0.5], rnd.of(-0.5, 0.5), () => { const p = rnd() * 9; kit.put('sheet', grid(22, 12, (i, j) => { const u = i / 22 - 0.5, v = j / 12 - 0.5, r = 1 - soft(0.25, 0.5, hypot(u, v)); return [u * 1.3 + 0.04 * sin(j * 1.9 + p), 0.012 + r * (0.05 + 0.045 * sin(i * 1.7 + j + p) + 0.04 * sin(j * 1.5 - i * 0.6)), -v * 0.62 + 0.03 * sin(i * 1.3 + p)]; }, (i, j) => [i / 10, -j / 14 - FAR * 6]), [0, 0, 0], { uv: 'own', tint: '#dfe8e8' }); });
}

// ---- What they are made of ----
// Noise that repeats after `size` cells
function noise(seed, size) { const r = dice(seed), v = Float32Array.from({ length: size * size }, r); return (x, y) => { const i = floor(x), j = floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), w = b * b * (3 - 2 * b), at = (p, q) => v[(q % size) * size + p % size]; return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - w) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * w; }; }
// Bumps from heights(x, y) in 0..1, as a picture of normals
const bumps = (n, much, heights) => canvasTexture(n, n, g => {
  const h = new Float32Array(n * n), out = g.createImageData(n, n), d = out.data;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) h[y * n + x] = heights(x / n, y / n);
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i += 4) { const a = (h[y * n + (x + n - 1) % n] - h[y * n + (x + 1) % n]) * much, b = (h[(y + 1) % n * n + x] - h[(y + n - 1) % n * n + x]) * much, k = 127 / hypot(a, b, 1); d[i] = 128 + a * k; d[i + 1] = 128 + b * k; d[i + 2] = 128 + k; d[i + 3] = 255; }
  g.putImageData(out, 0, 0);
}, { srgb: false });
// It was folded in a bag: lines every quarter of the picture, crossed the other way
const crease = v => { const f = abs(v * 4 - round(v * 4)); return Math.exp(-f * f * 900); };

export function tarpMaterials(plain, over) {
  const a = noise(11, 8), b = noise(12, 24), c = noise(13, 64), ridge = v => 1 - abs(v * 2 - 1);
  const canvas = over(canvasTexture(1024, 1024, (g, n) => {
    const rnd = dice(3107), everywhere = (x, y, fn) => { for (const p of [0, -n]) for (const q of [0, -n]) { g.save(); g.translate(x + p, y + q); fn(); g.restore(); } };
    g.fillStyle = '#cfd2d2'; g.fillRect(0, 0, n, n);
    // Woven of flat bands, a stronger thread now and then
    for (let i = 0; i < n; i += 4) { g.fillStyle = i % 8 ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.09)'; g.fillRect(i, 0, 2, n); g.fillRect(0, i, n, 2); }
    for (let i = 0; i < n; i += 64) { g.fillStyle = 'rgba(20,25,30,0.07)'; g.fillRect(i, 0, 2, n); g.fillRect(0, i, n, 2); }
    for (let i = 0; i < 70; i++) { const r = rnd.of(30, 150), dark = rnd() < 0.55, k = rnd.of(0.04, 0.12); everywhere(rnd() * n, rnd() * n, () => { const s = g.createRadialGradient(0, 0, 0, 0, 0, r); s.addColorStop(0, dark ? `rgba(40,38,30,${k})` : `rgba(255,255,250,${k})`); s.addColorStop(1, 'rgba(128,128,120,0)'); g.fillStyle = s; g.fillRect(-r, -r, 2 * r, 2 * r); }); }
    // The coating has worn off along the folds
    for (let i = 0; i < 4; i++) for (let k = 0; k < 260; k++) { const v = i * n / 4 + rnd.of(-3, 3), u = rnd() * n, l = rnd.of(3, 22); g.fillStyle = `rgba(255,255,255,${rnd.of(0.06, 0.32)})`; g.fillRect(v, u, rnd.of(0.8, 2.2), l); g.fillRect(u, v, l, rnd.of(0.8, 2.2)); }
    for (let i = 0; i < 45; i++) { const w = rnd.of(2, 14), h = rnd.of(60, 330), k = rnd.of(0.06, 0.2); everywhere(rnd() * n, rnd() * n, () => { const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, `rgba(46,42,32,${k})`); s.addColorStop(1, 'rgba(46,42,32,0)'); g.fillStyle = s; g.fillRect(0, 0, w, h); }); }
    for (let i = 0; i < 190; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(235,236,228,0.6)' : 'rgba(30,28,24,0.5)'; g.beginPath(); g.ellipse(rnd() * n, rnd() * n, rnd.of(0.8, 3.4), rnd.of(0.8, 2.4), rnd() * 3, 0, 7); g.fill(); }
    for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(240,244,244,${rnd.of(0.12, 0.35)})`; g.lineWidth = rnd.of(0.7, 1.8); const x = rnd() * n, y = rnd() * n; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd.of(-70, 70), y + rnd.of(-40, 40)); g.stroke(); }
  }), TILE);
  const rough = over(bumps(512, 5, (x, y) => 0.9 * a(x * 8 + b(x * 24, y * 24) * 0.5, y * 8) + 0.16 * ridge(a(y * 8, x * 8)) + 0.24 * b(x * 24, y * 24) + 0.09 * c(x * 64, y * 64) + 0.35 * (crease(x) + crease(y))), TILE);
  // Thin foil: more and sharper folds, mostly downwards
  const thin = over(bumps(512, 7, (x, y) => 0.5 * a(x * 8, y * 8) + 0.25 * pow(ridge(a(x * 8 + b(x * 24, y * 24) * 0.7, y * 8)), 3) + 0.45 * pow(ridge(b(x * 24, y * 8)), 2) + 0.14 * ridge(c(x * 64, y * 32))), FOIL);
  const film = over(canvasTexture(512, 512, (g, n) => {
    const rnd = dice(41);
    g.fillStyle = 'rgba(206,220,222,0.17)'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 130; i++) { const x = rnd() * n, y = rnd() * n, l = rnd.of(20, 150); g.strokeStyle = `rgba(240,248,248,${rnd.of(0.05, 0.26)})`; g.lineWidth = rnd.of(0.5, 1.6); for (const q of [0, -n]) { g.beginPath(); g.moveTo(x, y + q); g.quadraticCurveTo(x + rnd.of(-14, 14), y + q + l / 2, x + rnd.of(-22, 22), y + q + l); g.stroke(); } }
    for (let i = 0; i < 40; i++) { const r = rnd.of(20, 70), x = rnd.of(r, n - r), y = rnd.of(r, n - r), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(104,94,74,${rnd.of(0.05, 0.2)})`); q.addColorStop(1, 'rgba(104,94,74,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(226,232,228,${rnd.of(0.2, 0.7)})`; g.beginPath(); g.arc(rnd() * n, rnd() * n, rnd.of(0.4, 1.5), 0, 7); g.fill(); }
  }), FOIL);
  const time = { value: 0 }, sheet = plain({ map: film, normalMap: thin, normalScale: new THREE.Vector2(0.8, 0.8), transparent: true, depthWrite: false, forceSinglePass: true, side: THREE.DoubleSide, roughness: 0.22 });
  sheet.onBeforeRender = () => { time.value = performance.now() / 1000 % 3600; };
  sheet.onBeforeCompile = s => {
    s.uniforms.time = time;
    s.vertexShader = 'uniform float time;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
{
  float tile = floor(-uv.y / ${FAR.toFixed(1)}), down = -uv.y - tile * ${FAR.toFixed(1)}, loose = step(2.5, tile), way = tile - 3.0 * loose;
  float along = way < 0.5 ? position.x : position.z, much = tile > 5.5 ? 0.0 : mix(down * max(0.0, 4.2 - down) * 0.022, down * down * 0.016, loose);
  float wind = 0.5 + 0.28 * sin(time * 1.1 + along * 0.7) + 0.14 * sin(time * 2.9 + along * 1.9 - down * 1.2) + loose * 0.12 * sin(time * 7.3 + along * 9.0 - down * 3.0);
  transformed += (way < 0.5 ? vec3(0.0, 0.0, 1.0) : way < 1.5 ? vec3(1.0, 0.0, 0.0) : vec3(-1.0, 0.0, 0.0)) * much * wind;
}`);
    // Seen from the side there is more of it to look through
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\ndiffuseColor.a = min(0.92, diffuseColor.a + 0.6 * pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.0));');
  };
  sheet.customProgramCacheKey = () => 'foil in the wind';
  // What was printed on a tarpaulin and has peeled off here and there
  const halvor = plain({ transparent: true, depthWrite: false, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, map: canvasTexture(1024, 358, (g, w, h) => {
    const rnd = dice(77);
    g.clearRect(0, 0, w, h); g.fillStyle = g.strokeStyle = 'rgba(232,236,232,0.8)'; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.lineWidth = 20; g.lineJoin = 'miter'; g.beginPath(); g.moveTo(40, 290); g.lineTo(40, 130); g.lineTo(130, 50); g.lineTo(220, 130); g.lineTo(220, 290); g.moveTo(40, 210); g.lineTo(220, 210); g.moveTo(130, 50); g.lineTo(130, 290); g.stroke();
    g.font = '900 176px Arial, sans-serif'; g.fillText('HALVOR', 262, 142, 720); g.font = '700 62px Arial, sans-serif'; g.fillText('555 0147  ·  halvor', 268, 262, 700);
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${rnd.of(0.2, 1)})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, rnd.of(1, 9), rnd.of(1, 4), rnd() * 3, 0, 7); g.fill(); }
    for (const x of [0.17, 0.41, 0.66, 0.9]) { g.fillStyle = 'rgba(0,0,0,0.7)'; g.fillRect(x * w, 0, 3, h); }
  }) });
  return { canvas: plain({ map: canvas, normalMap: rough, normalScale: new THREE.Vector2(0.7, 0.7), roughness: 0.55, side: THREE.DoubleSide }), sheet, halvor, tape: plain({ roughness: 0.35, metalness: 0.15, side: THREE.DoubleSide }) };
}
