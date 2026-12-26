// Pipes and cables of the skyscraper that is being built, and what holds and joins them. Everything is made of sweep(), a tube through points whose uv are its own: x along it, y once around
//   pipeRun(kit, corners, r, o) = a pipe with elbows, joints and hangers, cable(kit, points, r, o) = a cable with a plug at its end
// ceiling() hangs them under the ceiling or between columns, ground() leads them along columns, the core and the floor. load() lies on the stands, SPOOL and SMALL are the drum and small things for site.js. Nothing here stops people, bullets meet the larger pipes
import * as THREE from 'three';
import { canvasTexture, dice } from '../../../duel/maps/large/kit.js';
import { turned2 } from '../gate.js';
import { BOX, CORE, POSTS } from './plan.js';

const { PI, abs, sin, cos, min, max, floor, round, ceil, hypot } = Math, V = (x, y, z) => new THREE.Vector3(x, y, z), vec = p => p.isVector3 ? p : V(...p), UP = V(0, 1, 0);
const STEEL = '#a9b0b2', ZINC = '#8d9598', BLACK = '#1a1c1e', RED = '#a3261a', COPPER = '#c07a4c', BLUE = '#2b5f9a', ORANGE = '#c0561b', BRASS = '#b99a4a';
const shade = (rnd, c, much = 0.08) => '#' + new THREE.Color(c).multiplyScalar(1 + rnd.of(-much, much)).getHexString();

// ---- Materials ----
export const LABELS = { fire: 0, cold: 1, hot: 2, drain: 3, power: 4, tag: 5, drum: 6, tape: 7 };
export function lineMaterials() {
  const plain = o => new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), over = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  // 2 m of a pipe: streaks along it, the seam, what the works printed on it, stains. Pale, the colour comes from the thing
  const skin = over(canvasTexture(1024, 256, (g, w, h = 256) => {
    const rnd = dice(911); g.fillStyle = '#e9e9e6'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) { g.fillStyle = rnd() < 0.5 ? `rgba(255,255,255,${rnd.of(0.03, 0.14)})` : `rgba(40,36,30,${rnd.of(0.02, 0.09)})`; g.fillRect(rnd() * w - 100, rnd() * h, rnd.of(60, 500), rnd.of(1, 3)); }
    for (let i = 0; i < 46; i++) { const x = rnd() * w, y = rnd() * h, r = rnd.of(5, 38), s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, `rgba(${rnd() < 0.5 ? '96,52,24' : '52,48,42'},${rnd.of(0.1, 0.36)})`); s.addColorStop(1, 'rgba(70,46,28,0)'); g.fillStyle = s; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(250,250,246,${rnd.of(0.2, 0.6)})`; g.lineWidth = rnd.of(0.6, 1.6); const x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd.of(-60, 60), y + rnd.of(-9, 9)); g.stroke(); }
    g.fillStyle = 'rgba(30,26,22,0.4)'; g.fillRect(0, 12, w, 2); g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(0, 15, w, 1);
    g.save(); g.translate(60, 92); g.scale(1, 0.62); g.fillStyle = 'rgba(24,24,24,0.72)'; g.font = '600 34px "Barlow Condensed", "Arial Narrow", sans-serif'; g.fillText('RATOS TUBE  DN 80  EN 10255  HEAT 0666  MADE BEFORE THE END', 0, 0, 860); g.restore();
  }));
  // 0.6 m of a cable: scuffs, dust and its small print
  const jacket = over(canvasTexture(512, 64, (g, w, h = 64) => {
    const rnd = dice(37); g.fillStyle = '#e4e4e4'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { g.fillStyle = rnd() < 0.6 ? `rgba(190,184,170,${rnd.of(0.1, 0.4)})` : `rgba(20,20,20,${rnd.of(0.08, 0.25)})`; g.fillRect(rnd() * w, rnd() * h, rnd.of(3, 70), rnd.of(1, 4)); }
    g.fillStyle = 'rgba(10,10,10,0.75)'; g.font = '600 15px "Barlow Condensed", "Arial Narrow", sans-serif'; g.fillText('H07RN-F 5G2.5  450/750 V  RATOS CABLE', 20, 38, 420);
  }));
  // Corrugated conduit: a ring every 6 mm, seen by its shade and by its relief
  const rings = f => over(canvasTexture(64, 8, (g, w, h = 8) => { for (let x = 0; x < w; x++) { const v = f(0.5 + 0.5 * cos(x / w * 8 * PI)); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 1, h); } }));
  return {
    tube: plain({ map: skin, roughness: 0.46, metalness: 0.45 }), jacket: plain({ map: jacket, roughness: 0.7 }),
    ribbed: plain({ map: rings(k => 90 + 165 * k), bumpMap: rings(k => 255 * k), bumpScale: 2, roughness: 0.6 }), labels: plain({ map: labelSheet(), roughness: 0.55 })
  };
}
// Bands around pipes and stickers, 2 x 4 of them. What goes around a pipe is written twice, so that one of them is always seen
const labelSheet = () => canvasTexture(1024, 1024, g => {
  const rnd = dice(53), font = (px, w = 700) => { g.font = `${w} ${px}px "Barlow Condensed", "Arial Narrow", sans-serif`; };
  const cell = (name, back, fn) => { const i = LABELS[name]; g.save(); g.translate(i % 2 * 512, floor(i / 2) * 256); g.beginPath(); g.rect(0, 0, 512, 256); g.clip(); g.fillStyle = back; g.fillRect(0, 0, 512, 256); g.textAlign = 'center'; g.textBaseline = 'middle'; fn(); for (let k = 0; k < 26; k++) { g.fillStyle = `rgba(50,42,30,${rnd.of(0.03, 0.12)})`; g.beginPath(); g.ellipse(rnd() * 512, rnd() * 256, rnd.of(5, 60), rnd.of(3, 18), rnd() * 3, 0, 7); g.fill(); } g.restore(); };
  const flow = (word, ink) => () => { for (const y of [64, 192]) { g.fillStyle = ink; font(74); g.fillText(word, 226, y + 4, 300); g.beginPath(); g.moveTo(400, y - 34); g.lineTo(470, y); g.lineTo(400, y + 34); g.fill(); g.beginPath(); g.moveTo(72, y - 34); g.lineTo(42, y - 34); g.lineTo(42, y + 34); g.lineTo(72, y + 34); g.fill(); } };
  cell('fire', '#a81d14', flow('FIRE WATER', '#f0ece2')); cell('cold', '#2f7a4a', flow('COLD WATER', '#f0ece2')); cell('hot', '#2f7a4a', flow('HOT, MAYBE', '#f0ece2')); cell('drain', '#22201c', flow('DO NOT DRINK', '#d9a514'));
  cell('power', '#e0ac1a', () => { g.fillStyle = '#15140f'; g.beginPath(); for (const p of [[112, 24], [54, 140], [98, 140], [72, 232], [158, 104], [110, 104], [146, 24]]) g.lineTo(...p); g.fill(); font(112); g.fillText('400 V', 334, 92, 290); font(40, 600); g.fillText('STILL ON. NOBODY', 334, 170, 300); g.fillText('KNOWS WHY', 334, 212, 300); });
  cell('tag', '#e8e4d6', () => { g.fillStyle = '#23573c'; g.fillRect(0, 0, 512, 78); g.fillStyle = '#f0ece2'; font(56); g.fillText('CHECKED', 256, 42); g.fillStyle = '#22211c'; font(42, 600); g.fillText('NEXT CHECK: NEVER', 256, 128, 460); g.strokeStyle = '#27408a'; g.lineWidth = 5; g.beginPath(); g.moveTo(130, 206); for (let i = 0; i < 16; i++) g.quadraticCurveTo(136 + i * 15, 160 + i % 3 * 18, 144 + i * 15, 200 + i % 2 * 16); g.stroke(); });
  cell('drum', '#8a7350', () => { g.fillStyle = '#17140f'; font(70); g.fillText('RATOS CABLE', 256, 52, 460); font(48, 600); g.fillText('4 x 95 mm²   500 m', 256, 116, 440); font(48); g.fillText('ROLL THIS WAY', 230, 196, 330); g.beginPath(); g.moveTo(414, 164); g.lineTo(480, 196); g.lineTo(414, 228); g.fill(); });
  cell('tape', '#d9a514', () => { g.fillStyle = '#15140f'; for (let i = -1; i < 5; i++) { g.beginPath(); g.moveTo(i * 128, 256); g.lineTo(i * 128 + 64, 256); g.lineTo(i * 128 + 192, 0); g.lineTo(i * 128 + 128, 0); g.fill(); } });
});
const onSheet = (g, name) => { const i = LABELS[name], { uv } = g.attributes; for (let k = 0; k < uv.count; k++) uv.setXY(k, (uv.getX(k) * 0.98 + 0.01 + i % 2) / 2, (uv.getY(k) * 0.96 + 0.02 + 3 - floor(i / 2)) / 4); return g; };
export const label = (w, h, name) => onSheet(new THREE.PlaneGeometry(w, h), name);

// ---- Shapes ----
// A tube through points. metres = how long one picture of its material is, inside = seen from within, caps = closed at both ends, so that bullets may meet it
export function sweep(points, r, { seg = 8, metres = 2, inside = false, caps = false } = {}) {
  const pts = points.map(vec), n = pts.length, pos = [], nor = [], uv = [], index = [], t = V(0, 0, 0), u = V(0, 0, 0), w = V(0, 0, 0), a = V(0, 0, 0), s = inside ? -1 : 1;
  const way = i => { t.set(0, 0, 0); if (i) t.add(a.subVectors(pts[i], pts[i - 1]).normalize()); if (i < n - 1) t.add(a.subVectors(pts[i + 1], pts[i]).normalize()); return t.normalize(); };
  let long = 0;
  way(0); u.set(abs(t.y) > 0.9 ? 1 : 0, abs(t.y) > 0.9 ? 0 : 1, 0);
  for (let i = 0; i < n; i++) {
    way(i); u.addScaledVector(t, -u.dot(t)).normalize(); w.crossVectors(t, u); if (i) long += pts[i].distanceTo(pts[i - 1]);
    for (let j = 0; j <= seg; j++) { const k = j / seg * 2 * PI, x = cos(k), y = sin(k); a.copy(u).multiplyScalar(x).addScaledVector(w, y); pos.push(pts[i].x + a.x * r, pts[i].y + a.y * r, pts[i].z + a.z * r); nor.push(a.x * s, a.y * s, a.z * s); uv.push(long / metres, 1 - j / seg); }
    if (i) for (let j = 0; j < seg; j++) { const q = (i - 1) * (seg + 1) + j, p = q + seg + 1; index.push(...inside ? [q, p, q + 1, p, p + 1, q + 1] : [q, q + 1, p, p, q + 1, p + 1]); }
  }
  if (caps) for (const i of [0, n - 1]) { way(i); const d = i ? 1 : -1, from = pos.length / 3, ring = i * (seg + 1); for (let j = 0; j < seg; j++) { const q = (ring + j) * 3; pos.push(pos[q], pos[q + 1], pos[q + 2]); nor.push(t.x * d, t.y * d, t.z * d); uv.push(0, 0); } for (let j = 1; j < seg - 1; j++) index.push(from, ...d > 0 ? [from + j, from + j + 1] : [from + j + 1, from + j]); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index);
  return g;
}
// Something turned, [[radius, how far along], ...], put at a point and along a way
const lathe = (kit, name, profile, at, way, { seg = 12, ...o } = {}) => { const g = new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p)), seg).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, vec(way).clone().normalize())); kit.put(name, g, vec(at).toArray(), o); };
const rod = (kit, name, r, a, b, o = {}) => { const p = vec(a), way = vec(b).clone().sub(p), long = way.length(); lathe(kit, name, o.seg < 6 ? [[r, 0], [r, long]] : [[0, 0], [r, 0], [r, long], [0, long]], p, way, { seg: 6, ...o }); };   // the ends of thin ones are left open
const ring = (r, thick, seg = 16) => new THREE.TorusGeometry(r, thick, 4, seg);
// Points of a soft line through a few points, and of a cable that hangs between two
export const curve = (points, n = points.length * 5) => new THREE.CatmullRomCurve3(points.map(vec), false, 'catmullrom', 0.4).getSpacedPoints(n);
const hang = (a, b, sag, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const k = i / n, p = vec(a).clone().lerp(vec(b), k); p.y -= 4 * sag * k * (1 - k); return p; });
// The line around tubes that lie together, circles [x, y, r]: a strap that holds them
function hull(circles, off = 0.003) {
  const all = circles.flatMap(([x, y, r]) => Array.from({ length: 20 }, (_, i) => [x + cos(i * PI / 10) * (r + off), y + sin(i * PI / 10) * (r + off)])).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = list => { const out = []; for (const p of list) { while (out.length > 1) { const [a, b] = out.slice(-2); if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break; out.pop(); } out.push(p); } return out.slice(0, -1); };
  return [...half(all), ...half(all.reverse())];
}
function strap(kit, x, circles, { wide = 0.032, tint = BLACK, name = 'iron' } = {}) {
  const line = hull(circles), pos = [], index = [], n = line.length;
  line.forEach(([z, y], i) => { for (const u of [-1, 1]) pos.push(x + u * wide / 2, y, z); const a = 2 * i, b = 2 * ((i + 1) % n); index.push(a, a + 1, b, b, a + 1, b + 1); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 4), 2));
  kit.put(name, g, [0, 0, 0], { tint });
  const top = line.reduce((a, b) => b[1] > a[1] ? b : a); kit.box('iron', wide + 0.014, 0.014, 0.05, [x, top[1] - 0.002, top[0]], { tint: ZINC, edge: 0.003 });
}

// ---- Parts of pipes ----
const joint = (kit, at, way, r, { long = 0.07, more = 0.009, ...o } = {}) => { const h = long / 2, b = more * 0.5; lathe(kit, 'tube', [[r, -h], [r + b, -h], [r + more, -h + b], [r + more, h - b], [r + b, h], [r, h]], at, way, o); };
// Two discs with a seal between them and bolts through both
function flange(kit, at, way, r, o = {}) {
  const wide = r * 1.75 + 0.012, thick = 0.016, p = vec(at), t = vec(way).clone().normalize(), turn = new THREE.Quaternion().setFromUnitVectors(UP, t), n = r > 0.05 ? 8 : 6;
  for (const s of [-1, 1]) lathe(kit, 'tube', [[r, s * 0.045], [r + 0.008, s * 0.03], [r + 0.01, s * (thick + 0.003)], [wide, s * (thick + 0.003)], [wide, s * 0.003], [r, s * 0.003]].sort((a, b) => a[1] - b[1] || s * (b[0] - a[0])), p, t, { seg: 18, ...o });
  lathe(kit, 'rubber', [[wide * 0.86, -0.003], [wide * 0.86, 0.003]], p, t, { seg: 18, tint: BLACK });
  for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, q = V(cos(a) * (r + wide) * 0.52, 0, sin(a) * (r + wide) * 0.52).applyQuaternion(turn).add(p), h = thick + 0.014; lathe(kit, 'iron', [[0, -h], [0.0085, -h], [0.0085, h], [0, h]], q, t, { seg: 6, tint: '#c3c9ca' }); }
}
// A valve in a pipe along `way`, its wheel towards `up`
function valve(kit, at, way, up, r, { tint = '#34454f', wheel = RED } = {}) {
  const p = vec(at), t = vec(way).clone().normalize(), u = vec(up).clone().normalize(), to = k => p.clone().addScaledVector(u, k), size = r * 2.1 + 0.03;
  for (const s of [-1, 1]) flange(kit, p.clone().addScaledVector(t, s * (r * 1.6 + 0.045)), t, r, { tint });
  lathe(kit, 'tube', [[r, -r * 1.6], [r * 1.35, -r * 0.8], [r * 1.5, 0], [r * 1.35, r * 0.8], [r, r * 1.6]], p, t, { seg: 14, tint });
  lathe(kit, 'tube', [[r * 0.95, 0], [r * 0.95, r * 1.7], [r * 1.35, r * 1.75], [r * 1.35, r * 2.05], [r * 0.6, r * 2.2], [r * 0.4, r * 3.1], [0, r * 3.1]], p, u, { seg: 14, tint });
  rod(kit, 'iron', r * 0.16 + 0.003, to(r * 3), to(r * 4.1 + 0.02), { tint: BRASS });
  const hub = to(r * 3.8), turn = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), u), place = g => g.applyQuaternion(turn);
  kit.put('painted', place(new THREE.TorusGeometry(size, 0.008 + r * 0.06, 7, 22)), hub.toArray(), { tint: wheel }); for (let i = 0; i < 3; i++) kit.put('painted', place(new THREE.BoxGeometry(size * 2, 0.014, 0.008).rotateZ(i * PI / 3)), hub.toArray(), { tint: wheel });
}
const band = (kit, at, way, r, name, long = 0.42) => { const t = vec(way).clone().normalize().multiplyScalar(long / 2), p = vec(at); kit.put('labels', onSheet(sweep([p.clone().sub(t), p.clone().add(t)], r + 0.0015, { seg: 14, metres: long }), name), [0, 0, 0], { uv: 'own' }); };
// A clamp around a horizontal pipe on a threaded rod from the ceiling
function hanger(kit, [x, y, z], along, r, top) {
  kit.put('iron', new THREE.CylinderGeometry(r + 0.004, r + 0.004, 0.028, 14, 1, true).rotateX(along === 'z' ? PI / 2 : 0).rotateZ(along === 'x' ? PI / 2 : 0), [x, y, z], { tint: ZINC }); kit.box('iron', 0.03, 0.026, 0.03, [x, y + r, z], { tint: ZINC, edge: 0.004 });
  rod(kit, 'iron', 0.0055, [x, y + r + 0.02, z], [x, top, z], { tint: ZINC, seg: 5 }); kit.box('iron', 0.07, 0.006, 0.07, [x, top - 0.006, z], { tint: ZINC, edge: 0 });
}
// A pipe from corner to corner, always at a right angle or along a slope. top = the ceiling it hangs from, every = m between joints, ends = what is on its two ends: 'cap' = plastic, 'open', null = it goes into something
export function pipeRun(kit, corners, r, { tint = STEEL, name = 'tube', bend = r * 2.2, every = 3, top = 0, ends = [null, null], cap = '#c9a227', seg = r > 0.04 ? 14 : 9, hit = r > 0.04 ? 'metal' : null, fat = 0.009, held = 2.1, text = null } = {}) {
  const c = corners.map(vec), n = c.length, points = [c[0]], o = { tint, seg };
  for (let i = 1; i < n - 1; i++) {
    const a = c[i - 1].clone().sub(c[i]).normalize(), b = c[i + 1].clone().sub(c[i]).normalize();
    for (let k = 0; k <= 6; k++) { const q = k / 6 * PI / 2; points.push(c[i].clone().addScaledVector(a, bend * (1 - sin(q))).addScaledVector(b, bend * (1 - cos(q)))); }
    for (const w of [a, b]) joint(kit, c[i].clone().addScaledVector(w, bend + 0.012), w, r, { ...o, more: fat, long: 0.05 });
  }
  points.push(c[n - 1]);
  kit.put(name, sweep(points, r, { seg, caps: !!hit }), [0, 0, 0], { uv: 'own', tint, hit });
  for (let i = 0; i + 1 < n; i++) {
    const a = c[i], way = c[i + 1].clone().sub(a), long = way.length(), at = d => a.clone().addScaledVector(way, d / long), along = abs(way.x) > abs(way.z) ? 'x' : 'z', flat = abs(way.y) < 0.1 * long;
    for (let d = every; d < long - 0.4; d += every) joint(kit, at(d), way, r, { ...o, more: fat });
    if (top && flat) for (let k = 0, m = max(1, ceil(long / held)); k < m; k++) hanger(kit, at((k + 0.4) * long / m).toArray(), along, r, top);
    if (text && long > 3) band(kit, at(min(long * 0.3 + 0.5, long - 0.6)), way, r, text);
  }
  for (const [i, kind] of ends.entries()) if (kind) { const p = i ? c[n - 1] : c[0], way = p.clone().sub(i ? c[n - 2] : c[1]).normalize(); if (kind === 'cap') lathe(kit, 'plastic', [[r + 0.005, -0.05], [r + 0.006, 0.004], [r * 0.8, 0.012], [0, 0.012]], p, way, { seg, tint: cap }); else lathe(kit, 'dark', [[0, 0.002], [r * 0.86, 0.002]].reverse(), p, way, { seg }); }
}
// A black sleeve against the cold on a part of a pipe, taped
function sleeve(kit, a, b, r) { const p = vec(a), q = vec(b), way = q.clone().sub(p), long = way.length(), at = d => p.clone().addScaledVector(way, d / long); kit.put('rubber', sweep([p, q], r + 0.018, { seg: 12, caps: true }), [0, 0, 0], { tint: '#2a2c2e' }); for (let d = 0.02; d < long; d += 1.15) kit.put('plastic', sweep([at(d), at(min(long, d + 0.05))], r + 0.0195, { seg: 12 }), [0, 0, 0], { tint: '#9aa0a0' }); }

// ---- Cables ----
// end, start = colour of a plug there. name 'ribbed' = a conduit
export function cable(kit, points, r, { tint = BLACK, n, end = null, start = null, name = 'jacket', seg = r > 0.02 ? 8 : 5, soft = true } = {}) {
  const line = soft ? curve(points, n ?? points.length * 5) : points.map(vec);
  kit.put(name, sweep(line, r, { seg, metres: name === 'ribbed' ? 0.036 : 0.6 }), [0, 0, 0], { uv: 'own', tint });
  if (end) plug(kit, line.at(-1), line.at(-1).clone().sub(line.at(-2)), end, r);
  if (start) plug(kit, line[0], line[0].clone().sub(line[1]), start, r);
  return line;
}
// A plug for rough places: a rubber neck, the body with ribs, a collar and its pins
export function plug(kit, at, way, tint = BLUE, r = 0.012) {
  const t = vec(way).clone().normalize(), p = vec(at), k = max(1, r / 0.013), to = d => p.clone().addScaledVector(t, d * k), s = list => list.map(([a, b]) => [a * k, b * k]), turn = new THREE.Quaternion().setFromUnitVectors(UP, t);
  lathe(kit, 'rubber', s([[0.012, -0.03], [0.018, -0.026], [0.018, -0.016], [0.015, -0.014], [0.021, -0.01], [0.022, 0.002]]), p, t, { tint: BLACK }); lathe(kit, 'plastic', s([[0.018, 0], [0.026, 0.008], [0.029, 0.075], [0.036, 0.078], [0.036, 0.094], [0.032, 0.096], [0.032, 0.13], [0.028, 0.13], [0.028, 0.1], [0, 0.1]]), p, t, { seg: 14, tint });
  for (let i = 0; i < 3; i++) { const q = V(cos(i * 2.094) * 0.016 * k, 0, sin(i * 2.094) * 0.016 * k).applyQuaternion(turn); rod(kit, 'iron', 0.003 * k, to(0.1).add(q), to(0.127).add(q), { tint: BRASS, seg: 5 }); }
}
// A cable that lies on the ground from a to b and never quite straight
function lying(rnd, a, b, r, much = 0.35) { const d = hypot(b[0] - a[0], b[1] - a[1]), n = max(2, round(d / 1.1)), nx = (b[1] - a[1]) / d, nz = (a[0] - b[0]) / d, lean = rnd.of(-0.5, 0.5); return Array.from({ length: n + 1 }, (_, i) => { const k = i / n, off = i && i < n ? rnd.of(-much, much) + lean * sin(k * PI) : 0; return [a[0] + (b[0] - a[0]) * k + nx * off, r, a[1] + (b[1] - a[1]) * k + nz * off]; }); }
// Coils of a cable on the ground, really wound
function coiled(rnd, R, r, turns, tail = 0) { const out = [], n = 16, lean = rnd() * 6; for (let i = 0; i <= turns * n; i++) { const a = i / n * 2 * PI, k = floor(i / n), q = R + 0.05 * R * sin(k * 2.4 + 1) + 0.035 * R * sin(a * 0.31 + lean); out.push(V(cos(a) * q + 0.02 * sin(k * 1.7), r + (turns * r * 1.25) * (1 - i / (turns * n)) * (0.85 + 0.15 * sin(a * 2 + k)), sin(a) * q + 0.02 * cos(k * 2.1))); } if (tail) { const [p, q] = out.slice(-2), way = q.clone().sub(p).setY(0).normalize(), side = V(way.z, 0, -way.x); for (let i = 1; i < 9; i++) out.push(q.clone().addScaledVector(way, tail * i / 8).addScaledVector(side, 0.16 * tail * sin(i * 0.9)).setY(r)); } return out; }
// A clip that holds cables on a wall behind them, z 0 is the wall
const clip = (kit, x, y, wide) => { kit.box('iron', wide + 0.05, 0.018, 0.012, [x, y, 0.004], { tint: ZINC, edge: 0.002 }); for (const s of [-1, 1]) lathe(kit, 'iron', [[0.007, 0], [0.006, 0.006], [0, 0.007]], [x + s * (wide / 2 + 0.014), y + 0.009, 0.01], [0, 0, 1], { seg: 6, tint: '#c3c9ca' }); };
// Two rails with rungs that hang on rods, cables lie on them. From a to b along z at x, y = its bottom
function tray(kit, rnd, x, y, a, b, top, wide = 0.36) {
  const long = b - a, z = (a + b) / 2, o = { tint: '#a4abad', edge: 0 };
  for (const s of [-1, 1]) { kit.box('iron', 0.004, 0.07, long, [x + s * wide / 2, y, z], o); for (const v of [0, 0.068]) kit.box('iron', 0.018, 0.003, long, [x + s * (wide / 2 - 0.008), y + v, z], o); }
  for (let v = a + 0.1; v < b; v += 0.28) kit.box('iron', wide - 0.01, 0.012, 0.032, [x, y + 0.006, v], o);
  for (let v = a + 0.5; v < b; v += 2) { kit.box('iron', wide + 0.14, 0.03, 0.035, [x, y - 0.031, v], { tint: ZINC, edge: 0 }); for (const s of [-1, 1]) { const u = x + s * (wide / 2 + 0.045); rod(kit, 'iron', 0.0055, [u, y - 0.05, v], [u, top, v], { tint: ZINC, seg: 5 }); kit.box('iron', 0.022, 0.012, 0.022, [u, y - 0.044, v], { tint: '#c3c9ca', edge: 0 }); kit.box('iron', 0.06, 0.006, 0.06, [u, top - 0.006, v], { tint: ZINC, edge: 0 }); } }
  const kinds = [[0.021, BLACK], [0.021, BLACK], [0.017, '#33373a'], [0.013, ORANGE], [0.013, '#8f9698'], [0.013, '#8f9698'], [0.01, BLUE], [0.009, '#c9c4b4'], [0.009, '#7a2a1e']];
  let u = x - wide / 2 + 0.03;
  for (const [i, [r, tint]] of kinds.entries()) {
    u += r; const stop = i % 4 === 3 ? b - long * rnd.of(0.15, 0.5) : b, own = u, line = [];
    for (let v = a + rnd.of(0, 0.3); v < stop; v += 1.05) line.push(V(own + rnd.of(-0.009, 0.009), y + 0.018 + r + (rnd() < 0.2 ? 0.012 : 0), v));
    // Some leave it and hang down, where a lamp or a wall was to be
    if (stop < b) { const v = line.at(-1).z, s = i < 5 ? 1 : -1, out = x + s * (wide / 2 + 0.05), low = y - rnd.of(0.5, 1.1); line.push(V(own + s * 0.06, y + 0.08, v + 0.2), V(out, y + 0.03, v + 0.3), V(out + s * 0.03, (y + low) / 2, v + 0.33), V(out + s * 0.01, low, v + 0.3)); cable(kit, line, r, { tint, n: line.length * 2 }); bare(kit, rnd, line.at(-1), r); } else cable(kit, line, r, { tint, soft: false, seg: 6 });
    u += r + 0.006;
  }
}
// The end of a cable that nobody has connected: three wires without their coat, copper at the tips
function bare(kit, rnd, at, r) { const p = vec(at); for (const [i, tint] of ['#6b4a2a', '#2b5f9a', '#6d8a2a'].entries()) { const a = i * 2.1 + rnd(), q = p.clone().add(V(cos(a) * 0.05, -rnd.of(0.07, 0.12), sin(a) * 0.05)), line = [p.clone().add(V(cos(a) * r * 0.4, 0.01, sin(a) * r * 0.4)), p.clone().add(V(cos(a) * 0.02, -0.04, sin(a) * 0.02)), q]; kit.put('jacket', sweep(curve(line, 5), 0.0035, { seg: 5, metres: 9 }), [0, 0, 0], { uv: 'own', tint }); rod(kit, 'iron', 0.002, q, q.clone().add(V(cos(a) * 0.008, -0.016, sin(a) * 0.008)), { tint: COPPER, seg: 4 }); } }
// A conduit out of the ceiling with a bare end
function tail(kit, rnd, x, z, top) { const long = rnd.of(0.45, 1.05), end = V(x + rnd.of(-0.1, 0.1), top - long, z + rnd.of(-0.1, 0.1)); lathe(kit, 'plastic', [[0.045, 0], [0.045, 0.02], [0, 0.02]].map(([r, y]) => [r, -y]).reverse(), [x, top, z], [0, 1, 0], { tint: '#c9cbc6' }); cable(kit, [[x, top, z], [x + 0.02, top - long * 0.4, z], [end.x + 0.03, top - long * 0.75, end.z], end], 0.0125, { name: 'ribbed', tint: rnd.pick([ORANGE, '#c9cbc6', '#3a4a5a']), n: 10, seg: 8 }); bare(kit, rnd, end, 0.012); }

// ---- Where they go ----
// Parts of a line along z at x (or along x at z) that are not inside the core
const [X0, Z0, X1, SOUTH] = BOX;
function outside({ core }, axis, at, from, to) { if (!core) return [[from, to]]; const [a, b, c, d] = core.rect, [p, q, r, s] = axis === 'z' ? [a, c, b, d] : [b, d, a, c]; return at > p - 0.15 && at < q + 0.15 ? [[from, r], [s, to]].filter(([u, v]) => v - u > 0.8) : [[from, to]]; }
export function ceiling(kit, plan, { high, open }, rnd) {
  const xs = POSTS.x, zs = POSTS.z, m = floor(xs.length / 2) - 1, inside = (x, z) => outside(plan, 'z', x, z - 0.1, z + 0.9)[0]?.[0] !== z - 0.1;
  if (open) return festoon(kit, plan, rnd);
  // Water against fire in the bay of the middle: a main, arms with heads that never got any water
  const main = (xs[m] + xs[m + 1]) / 2 + 1.1, y = high - 0.24, half = (xs[m + 1] - xs[m]) / 2 - 0.45, middle = (xs[m] + xs[m + 1]) / 2;
  for (const [a, b] of outside(plan, 'z', main, Z0 + 0.7, SOUTH - 0.6)) pipeRun(kit, [[main, y, a], [main, y, b]], 0.045, { tint: RED, top: high, ends: [a === Z0 + 0.7 ? 'cap' : null, b === SOUTH - 0.6 ? 'cap' : null], text: 'fire' });
  for (let z = Z0 + 2.4; z < SOUTH - 1.5; z += 3.4) for (const s of [-1, 1]) {
    const to = middle + s * half, line = [main + s * 0.045, to]; if (inside(main, z) || outside(plan, 'x', z, min(...line), max(...line)).length !== 1 || (inside(to, z) || inside(middle, z))) continue;
    joint(kit, [main, y, z], [0, 0, 1], 0.045, { long: 0.12, more: 0.012, tint: RED, seg: 14 }); pipeRun(kit, [[line[0], y, z], [to, y, z]], 0.017, { tint: RED, top: high, ends: [null, 'cap'], every: 2.4, held: 2.6, fat: 0.006 });
    for (let u = main + s * 1.2; s * (to - u) > 0.2; u += s * 2.4) { joint(kit, [u, y, z], [1, 0, 0], 0.017, { long: 0.06, more: 0.007, tint: RED, seg: 9 }); rod(kit, 'tube', 0.012, [u, y, z], [u, y - 0.1, z], { tint: RED, seg: 7 }); lathe(kit, 'iron', [[0, -0.05], [0.02, -0.05], [0.021, -0.047], [0.005, -0.044], [0.004, -0.02], [0.011, -0.016], [0.013, 0]], [u, y - 0.1, z], [0, 1, 0], { seg: 9, tint: BRASS }); }
  }
  // Cold and hot water beside a beam: copper, black sleeves on what is finished
  const side = rnd() < 0.5 ? -1 : 1, water = (s, out) => (s < 0 ? xs[m] : xs[m + 1]) + s * out;
  for (const [i, [r, tint, text]] of [[0.027, COPPER, 'hot'], [0.027, COPPER, 'cold'], [0.02, '#2f6f8a', null]].entries()) { const x = water(side, 0.45 + i * 0.13), stop = SOUTH - rnd.of(1, 6); for (const [a, b] of outside(plan, 'z', x, Z0 + 0.9 + i * 0.25, stop)) { pipeRun(kit, [[x, high - 0.3, a], [x, high - 0.3, b]], r, { tint, name: 'tube', top: high, ends: ['open', 'cap'], cap: i ? BLUE : RED, every: 2.6, text, fat: 0.004 }); if (i < 2) for (let v = a + 3; v < b - 3; v += 5.4) if (rnd() < 0.7) sleeve(kit, [x, high - 0.3, v], [x, high - 0.3, v + rnd.of(2, 4)], r); } }
  // Cables on their tray on the other side
  const lane = water(-side, 0.75); for (const [a, b] of outside(plan, 'z', lane, Z0 + 0.6, SOUTH - 0.5)) if (b - a > 2) tray(kit, rnd, lane, high - 0.36, a, b, high);
  // A drain across the floor under the beams, with its fall
  const z = (zs[0] + zs[1]) / 2 + rnd.pick([-1.9, 1.9]); for (const [a, b] of outside(plan, 'x', z, X0 + 1.2, X1 - 1.2)) { const at = x => high - 0.62 - (x - X0) * 0.004; pipeRun(kit, [[a, at(a), z], [b, at(b), z]], 0.055, { tint: '#b5602c', name: 'plastic', top: high, ends: ['cap', 'cap'], cap: '#5c6467', every: 2, fat: 0.01, text: 'drain', hit: 'metal' }); }
  for (let i = 0; i < 12; i++) { const x = rnd.of(X0 + 1.5, X1 - 1.5), z = rnd.of(Z0 + 1.5, SOUTH - 1.5); if (!inside(x, z) && xs.every(v => abs(v - x) > 0.5)) tail(kit, rnd, x, z, high); }
}
// Under the open sky bulbs in cages hang on a cable from column to column
function festoon(kit, plan, rnd) {
  const xs = POSTS.x, zs = POSTS.z, w = POSTS.wide / 2 + 0.05, y = 4.35, spans = [];
  for (const z of zs) for (let i = 0; i + 1 < xs.length; i++) spans.push([[xs[i] + w, y, z], [xs[i + 1] - w, y, z]]);
  for (const x of xs) for (let i = 0; i + 1 < zs.length; i++) spans.push([[x, y - 0.2, zs[i] + w], [x, y - 0.2, zs[i + 1] - w]]);
  for (const [a, b] of spans) {
    if (rnd() < 0.42 || outside(plan, a[0] === b[0] ? 'z' : 'x', a[0] === b[0] ? a[0] : a[2], a[0] === b[0] ? a[2] : a[0], a[0] === b[0] ? b[2] : b[0])[0][1] !== (a[0] === b[0] ? b[2] : b[0])) continue;
    const line = hang(a, b, rnd.of(0.3, 0.6), 16); cable(kit, line, 0.011, { soft: false });
    for (const [p, s] of [[a, -1], [b, 1]]) { const e = [p[0] + (a[2] === b[2] ? s * 0.05 : 0), p[1], p[2] + (a[0] === b[0] ? s * 0.05 : 0)]; rod(kit, 'iron', 0.007, e, p, { tint: ZINC }); kit.put('iron', ring(0.018, 0.005, 10).rotateY(a[0] === b[0] ? PI / 2 : 0), p, { tint: ZINC }); }
    for (let i = 2; i < 16; i += 3) { const { x, y, z } = line[i], lit = rnd() < 0.72; lathe(kit, 'rubber', [[0, -0.075], [0.021, -0.075], [0.021, -0.02], [0.012, 0], [0.013, 0.016], [0, 0.016]], [x, y, z], [0, 1, 0], { seg: 9, tint: BLACK }); lathe(kit, lit ? 'flood' : 'dark', [[0, -0.155], [0.02, -0.148], [0.03, -0.125], [0.026, -0.1], [0.013, -0.075]], [x, y, z], [0, 1, 0], { seg: 10 }); for (let k = 0; k < 2; k++) kit.put('iron', new THREE.TorusGeometry(0.045, 0.0022, 3, 10).scale(1, 1.2, 1).rotateY(k * PI / 2), [x, y - 0.122, z], { tint: ZINC }); kit.put('iron', ring(0.045, 0.0022, 10).rotateX(PI / 2), [x, y - 0.122, z], { tint: ZINC }); }
  }
}

// Along columns and the core, and over the floor
export function ground(kit, plan, { high, open }, rnd) {
  const { lit, core, holes } = plan, w = POSTS.wide / 2, tall = open ? 4.4 : high;
  // The lamp of a column: its cable goes down the side in clips to a box with sockets, from there one goes over the floor
  const feet = [];
  for (const [i, { post: [x, z], turn }] of lit.entries()) {
    kit.within([x, 0, z], turn, () => {
      if (open) struts(kit, w, turn, [0.82, 1.2, 1.4, 1.6, 2.1, 2.55]);
      cable(kit, [[0.06, 2.96, w + 0.16], [0.12, 2.82, w + 0.09], [0.17, 2.6, w + 0.012], [0.17, 2.1, w + 0.012], [0.17, 1.46, w + 0.012]], 0.0085, { tint: ORANGE, n: 14 }); kit.within([0, 0, w], 0, () => { for (const y of [1.6, 2.1, 2.55]) clip(kit, 0.17, y, 0.018); });
    });
    kit.within([x, 0, z], turn, () => i % 3 ? sockets(kit, 0.1, w, rnd) : cabinet(kit, w, rnd));
    const [u, v] = turned2([0.17, w + 0.05], turn); feet.push([x + u, z + v]);
  }
  // From column to column over the floor, not through the core or a hole
  const clear = (x, z) => { const [a, b, c, d] = core.rect; return !(x > a - 0.2 && x < c + 0.2 && z > b - 0.2 && z < d + 0.2) && holes.every(({ at, size }) => max(abs(at[0] - x), abs(at[1] - z)) > size / 2 + 0.25); };
  const joined = new Set();
  for (let i = 0; i < feet.length; i++) {
    const near = feet.map((p, k) => [hypot(p[0] - feet[i][0], p[1] - feet[i][1]), k]).filter(([d, k]) => k !== i && !joined.has(i * 99 + k)).sort((a, b) => a[0] - b[0]);
    for (const [, k] of near) {
      let line = null; for (let t = 0; t < 5 && !line; t++) { const l = lying(rnd, feet[i], feet[k], 0.0125); if (curve(l, l.length * 4).every(p => clear(p.x, p.z))) line = l; }
      if (!line) continue;
      joined.add(k * 99 + i); const rise = ([x, z]) => [[x, 0.55, z], [x, 0.16, z]], foot = ([x, z], [u, , v]) => { const d = hypot(u - x, v - z); return [x + (u - x) / d * 0.16, 0.0125, z + (v - z) / d * 0.16]; }, tint = rnd.pick([BLACK, ORANGE, '#23406a', BLACK]);
      const drawn = cable(kit, [...rise(feet[i]), foot(feet[i], line[1]), ...line.slice(1, -1), foot(feet[k], line.at(-2)), ...rise(feet[k]).reverse()], 0.0125, { tint, n: line.length * 6 }), q = drawn[floor(drawn.length / 2)], s = drawn[floor(drawn.length / 2) + 1]; if (q.y < 0.05) ramp(kit, q.x, q.z, Math.atan2(s.x - q.x, s.z - q.z));
      break;
    }
  }
  // A riser on a column without a lamp
  const dark = POSTS.x.flatMap(x => POSTS.z.map(z => [x, z])).filter(([x, z]) => !lit.some(o => o.post[0] === x && o.post[1] === z));
  for (const [i, [x, z]] of dark.slice(0, 4).entries()) kit.within([x, 0, z], (i % 4) * PI / 2, () => { if (open) struts(kit, w, (i % 4) * PI / 2, i % 2 ? [0.7, 2.3] : [0.5, 1.9, 3.2]); if (i % 2) drain(kit, w, tall); else riser(kit, w, tall); });
  // Pipes that go up the two blind walls of the core, and a board of cables beside them
  for (const t of [PI / 2, -PI / 2]) kit.within([core.at[0], 0, core.at[1]], core.turn + t, () => kit.within([0, 0, CORE.x + 0.002], 0, () => bundle(kit, rnd, tall, t > 0)));
}
// A column of steel is open to two sides: there rails across it hold what others have on their concrete
const struts = (kit, z, turn, rows) => { if (abs(sin(turn)) > 0.5) for (const y of rows) kit.box('iron', 2 * z - 0.02, 0.041, 0.03, [0, y - 0.005, z - 0.016], { tint: ZINC, edge: 0 }); };
// Rubber over a cable, so that nobody trips
function ramp(kit, x, z, turn) { const form = new THREE.Shape([[-0.2, 0], [0.2, 0], [0.2, 0.008], [0.075, 0.048], [-0.075, 0.048], [-0.2, 0.008]].map(p => new THREE.Vector2(...p))); kit.within([x, 0.001, z], turn + PI / 2, () => { for (const s of [-1, 1]) { const g = new THREE.ExtrudeGeometry(form, { depth: 0.44, bevelEnabled: false }).rotateY(PI / 2); kit.put('rubber', g, [s < 0 ? -0.45 : 0.01, 0, 0], { tint: BLACK }); kit.box('plastic', 0.42, 0.008, 0.13, [s * 0.23, 0.046, 0], { tint: '#d9a514', edge: 0.003 }); for (let i = 0; i < 5; i++) for (const q of [-1, 1]) kit.box('rubber', 0.05, 0.006, 0.085, [s * 0.23 + (i - 2) * 0.085, 0.024, q * 0.135], { tint: '#2a2c2e', edge: 0, turn: [q * 0.31, 0, 0] }); } }); }
// Sockets in a grey box on a column, one plug is in
function sockets(kit, x, z, rnd) {
  kit.within([x, 1.14, z], 0, () => {
    kit.box('plastic', 0.26, 0.32, 0.1, [0, 0, 0.05], { tint: '#3d4447', edge: 0.014 }); kit.box('plastic', 0.24, 0.09, 0.012, [0, 0.215, 0.104], { tint: '#7f9aa3', edge: 0.004 }); for (let i = 0; i < 4; i++) kit.box('plastic', 0.026, 0.045, 0.012, [(i - 1.5) * 0.045, 0.235, 0.108], { tint: i ? '#d9dbd6' : '#20262a', edge: 0.002 }); kit.put('labels', label(0.1, 0.05, 'tag'), [-0.05, 0.185, 0.1015], { uv: 'own' });
    for (const [i, u] of [-0.06, 0.06].entries()) { const tint = i ? RED : BLUE, way = [0, -0.35, 1]; lathe(kit, 'plastic', [[0.036, 0], [0.036, 0.03], [0.03, 0.034], [0.028, 0.012], [0, 0.012]], [u, 0.1, 0.098], way, { seg: 14, tint }); if (!i) kit.box('plastic', 0.075, 0.075, 0.008, [u, 0.105, 0.142], { tint, edge: 0.004, turn: [-0.35, 0, 0] }); else cable(kit, [[u, 0.045, 0.27], [u + 0.005, -0.05, 0.31], [u + 0.01, -0.3, 0.2], [u + 0.01, -0.59, 0.05]], 0.0125, { tint: rnd.pick([ORANGE, BLACK]), start: null, n: 12 }); if (i) lathe(kit, 'plastic', [[0.014, -0.02], [0.02, -0.01], [0.028, 0.07], [0.034, 0.072], [0.034, 0.09]], [u, 0.055, 0.225], [0, 0.4, -1], { seg: 14, tint }); }
  });
}
// The board of the site: a door that does not shut any more, breakers behind it, cables out of its bottom
function cabinet(kit, z, rnd) {
  kit.within([0, 0.78, z], 0, () => {
    kit.box('painted', 0.5, 0.7, 0.03, [0, 0, 0.016], { tint: '#c9b23a', edge: 0.004 }); for (const s of [-1, 1]) { kit.box('painted', 0.02, 0.7, 0.16, [s * 0.24, 0, 0.09], { tint: '#c9b23a', edge: 0.004 }); kit.box('painted', 0.5, 0.02, 0.16, [0, s > 0 ? 0.68 : 0, 0.09], { tint: '#c9b23a', edge: 0.004 }); }
    for (const [j, y] of [0.46, 0.26].entries()) { kit.box('iron', 0.42, 0.034, 0.012, [0, y + 0.02, 0.034], { tint: ZINC, edge: 0 }); for (let i = 0; i < 9 - j * 2; i++) { kit.box('plastic', 0.036, 0.088, 0.058, [-0.17 + i * 0.041, y - 0.006, 0.066], { tint: '#d9dbd6', edge: 0 }); kit.box('plastic', 0.016, 0.022, 0.018, [-0.17 + i * 0.041, y + (rnd() < 0.7 ? 0.036 : 0.016), 0.102], { tint: j || i ? '#20262a' : RED, edge: 0 }); } }
    for (let i = 0; i < 7; i++) { const u = -0.17 + i * 0.054; kit.put('jacket', sweep(curve([[u, 0.45, 0.06], [u + 0.01, 0.4, 0.09], [u - 0.01, 0.34, 0.08]], 6), 0.0035, { seg: 4 }), [0, 0, 0], { uv: 'own', tint: ['#6b4a2a', BLUE, '#6d8a2a', BLACK][i % 4] }); }
    kit.within([-0.25, 0.01, 0.17], -1.15, () => { kit.box('painted', 0.48, 0.67, 0.018, [0.24, 0, 0], { tint: '#d3bc42', edge: 0.005 }); kit.put('labels', label(0.32, 0.16, 'power'), [0.24, 0.46, 0.0095], { uv: 'own' }); kit.put('labels', label(0.14, 0.07, 'tag'), [0.35, 0.24, 0.0095], { uv: 'own' }); kit.box('plastic', 0.03, 0.09, 0.02, [0.44, 0.3, 0.012], { tint: BLACK, edge: 0.004 }); });
    for (const [i, u] of [-0.16, -0.05, 0.06, 0.17].entries()) { lathe(kit, 'plastic', [[0.012, -0.03], [0.02, -0.024], [0.02, 0]], [u, 0, 0.09], [0, 1, 0], { seg: 8, tint: BLACK }); if (i === 3) continue; const far = rnd.of(0.25, 0.7), s = i - 1; cable(kit, [[u, 0, 0.09], [u + 0.01, -0.35, 0.1], [u + s * 0.04, -0.7, 0.13], [u + s * 0.16, -0.767, 0.3], [u + s * 0.4, -0.767, 0.3 + far], [u + s * 0.75 + 0.1, -0.767, 0.45 + far]], 0.0125, { tint: [BLACK, ORANGE, '#23406a'][i], n: 24, end: i === 1 ? RED : BLUE }); }
    cable(kit, [[0.17, 0, 0.09], [0.17, -0.12, 0.09], [0.17, -0.24, 0.07]], 0.0125, { n: 6 });
  });
}
// Water for the firemen, with a valve and a plug on a chain
function riser(kit, z, tall) {
  const x = -0.1, out = z + 0.1;
  pipeRun(kit, [[x, 0.02, out], [x, tall, out]], 0.05, { tint: RED, every: 2.4, text: 'fire' }); lathe(kit, 'concrete', [[0.12, 0], [0.11, 0.05], [0.06, 0.06]], [x, 0, out], [0, 1, 0], { tint: '#8d8a82' });
  for (const y of [0.5, 1.9, 3.2]) if (y < tall) { kit.box('iron', 0.17, 0.035, 0.05, [x, y, z + 0.025], { tint: ZINC, edge: 0.003 }); kit.put('iron', new THREE.CylinderGeometry(0.055, 0.055, 0.035, 14, 1, true), [x, y + 0.0175, out], { tint: ZINC }); }
  joint(kit, [x, 1.05, out], [0, 1, 0], 0.05, { long: 0.16, more: 0.012, tint: RED, seg: 14 }); rod(kit, 'tube', 0.032, [x, 1.05, out], [x + 0.17, 1.05, out], { tint: RED, seg: 12 }); valve(kit, [x + 0.2, 1.05, out], [1, 0, 0], [0, 0, 1], 0.026, { tint: RED, wheel: '#c9a227' });
  lathe(kit, 'iron', [[0.03, 0], [0.036, 0.01], [0.036, 0.03], [0.042, 0.032], [0.042, 0.065], [0.02, 0.072], [0, 0.072]], [x + 0.28, 1.05, out], [1, 0, 0], { seg: 12, tint: BRASS });
}
function drain(kit, z, tall) { const x = 0.08, out = z + 0.085; pipeRun(kit, [[x, 0.02, out], [x, tall, out]], 0.055, { tint: '#8f9698', name: 'plastic', every: 1.5, fat: 0.01, text: 'drain' }); for (const y of [0.7, 2.3]) kit.box('iron', 0.17, 0.03, 0.09, [x, y, z + 0.045], { tint: ZINC, edge: 0.003 }); lathe(kit, 'plastic', [[0.05, 0], [0.05, 0.075], [0.058, 0.078], [0.058, 0.1], [0, 0.1]], [x, 0.42, out], [0.5, 0.5, 0.8], { seg: 14, tint: '#8f9698' }); lathe(kit, 'plastic', [[0.09, 0], [0.09, 0.012], [0.058, 0.02]], [x, 0, out], [0, 1, 0], { tint: '#5c6467' }); }
// Pipes on rails up a wall, z 0 is the wall: a wide one with a valve, water in copper, a drain, conduits
function bundle(kit, rnd, tall, first) {
  const x0 = -0.55, rows = []; for (let y = 0.55; y < tall - 0.2; y += 1.55) rows.push(y);
  for (const y of rows) { kit.box('iron', 1.34, 0.041, 0.041, [0.02, y, 0.021], { tint: ZINC, edge: 0.003 }); for (let i = 0; i < 12; i++) kit.box('dark', 0.05, 0.012, 0.002, [-0.58 + i * 0.109, y + 0.014, 0.042], { edge: 0 }); }
  const list = [[0, 0.055, STEEL, 'cold', 'tube'], [0.2, 0.027, COPPER, 'hot', 'tube'], [0.32, 0.027, COPPER, null, 'tube'], [0.5, 0.055, '#8f9698', null, 'plastic']];
  for (const [i, [u, r, tint, text, name]] of list.entries()) {
    const x = x0 + u, z = 0.045 + r + 0.006, up = i === 2 && rnd() < 0.6 ? 2.15 : tall;
    pipeRun(kit, [[x, 0.01, z], [x, up, z]], r, { tint, name, text, every: 1.9 + i * 0.2, ends: [null, up < tall ? 'cap' : null], cap: BLUE });
    for (const y of rows) if (y < up) { kit.put('iron', new THREE.CylinderGeometry(r + 0.004, r + 0.004, 0.03, 14, 1, true), [x, y + 0.02, z], { tint: ZINC }); for (const s of [-1, 1]) kit.box('iron', 0.012, 0.03, 0.02, [x + s * (r + 0.008), y + 0.005, 0.05], { tint: ZINC, edge: 0 }); }
    lathe(kit, 'concrete', [[r + 0.05, 0], [r + 0.04, 0.02], [r, 0.024]], [x, 0, z], [0, 1, 0], { tint: '#77746c' });
  }
  valve(kit, [x0, first ? 1.32 : 1.12, 0.106], [0, 1, 0], [0, 0, 1], 0.055, { tint: '#34454f' });
  for (const [i, u] of [0.2, 0.32].entries()) { const y = 1.2 + i * 0.14; joint(kit, [x0 + u, y, 0.078], [0, 1, 0], 0.027, { long: 0.07, more: 0.007, tint: BRASS, seg: 10 }); rod(kit, 'iron', 0.006, [x0 + u, y, 0.1], [x0 + u, y, 0.135], { tint: BRASS }); kit.box('painted', 0.018, 0.1, 0.006, [x0 + u, y - 0.09, 0.132], { tint: i ? BLUE : RED, edge: 0.002 }); }
  // Conduits into a box whose lid is gone
  const y = 1.45; for (let i = 0; i < 4; i++) { const x = 0.24 + i * 0.075; cable(kit, i < 3 ? [[x, tall, 0.055], [x + 0.004, (tall + y) / 2 + 0.3, 0.056], [x, y + 0.24, 0.055]] : [[x, tall, 0.055], [x, 2.6, 0.055], [x + 0.03, 2.2, 0.1], [x + 0.09, 1.95, 0.14]], 0.0125, { name: i % 2 ? 'ribbed' : 'jacket', tint: ['#8f9698', ORANGE, '#8f9698', '#3a4a5a'][i], n: 9 }); if (i === 3) bare(kit, rnd, [x + 0.09, 1.95, 0.14], 0.012); }
  kit.within([0.315, y, 0], 0, () => { kit.box('plastic', 0.26, 0.24, 0.012, [0, 0, 0.048], { tint: '#7f8482', edge: 0 }); for (const s of [-1, 1]) { kit.box('plastic', 0.008, 0.24, 0.07, [s * 0.126, 0, 0.08], { tint: '#8f9492', edge: 0 }); kit.box('plastic', 0.26, 0.008, 0.07, [0, s > 0 ? 0.232 : 0, 0.08], { tint: '#8f9492', edge: 0 }); } for (let i = 0; i < 6; i++) kit.put('jacket', sweep(curve([[(i - 2.5) * 0.034, 0.23, 0.07], [(i - 2.5) * 0.03, 0.17, 0.1], [(2 - i) * 0.02, 0.1, 0.1 + i * 0.004], [(i - 2.5) * 0.03, 0.05, 0.08]], 8), 0.0032, { seg: 4 }), [0, 0, 0], { uv: 'own', tint: ['#6b4a2a', BLUE, '#6d8a2a', BLACK, '#7a2a1e', '#c9c4b4'][i] }); for (let i = 0; i < 3; i++) kit.box('plastic', 0.03, 0.018, 0.014, [(i - 1) * 0.05, 0.05, 0.075], { tint: '#c8781c', edge: 0.002 }); });
  if (rnd() < 0.8) kit.put('labels', label(0.24, 0.12, 'power'), [0.315, y - 0.12, 0.004], { uv: 'own' });
}

// ---- On the stands: about 4 m long, over y 1.2, within 0.44 m to both sides ----
export function load(kit, rnd) {
  const y0 = 1.2, circles = [], pick = rnd.pick(['steel', 'primed', 'drains', 'mixed']);
  // One sees through a pipe: an outer and an inner side and the edge between them
  const tube = (y, z, r, long, tint, { wall = 0.012, name = 'tube', x = rnd.of(-0.04, 0.04), inner = '#5b4a3c', seg = 20, turn = rnd() * 6 } = {}) => {
    const h = long / 2, line = [[x - h, y, z], [x + h, y, z]], spin = g => g.translate(0, -y, -z).rotateX(turn).translate(0, y, z);
    kit.put(name, spin(sweep(line, r, { seg })), [0, 0, 0], { uv: 'own', tint }); kit.put(name, sweep(line, r - wall, { seg, inside: true }), [0, 0, 0], { uv: 'own', tint: inner });
    for (const s of [-1, 1]) lathe(kit, 'iron', [[r - wall, 0], [r, 0]].reverse(), [x + s * h, y, z], [s, 0, 0], { seg, tint: name === 'tube' ? '#b9bfc0' : tint });
    circles.push([z, y, r]); return x;
  };
  const cap = (x, s, y, z, r, tint) => lathe(kit, 'plastic', [[r + 0.004, -0.07], [r + 0.008, -0.066], [r + 0.006, 0.006], [r * 0.9, 0.014], [r * 0.3, 0.014], [r * 0.26, 0.004], [0, 0.004]], [x, y, z], [s, 0, 0], { seg: 18, tint });
  const pile = (r, gap, fn) => { for (const [j, n] of [3, 2].entries()) for (let i = 0; i < n; i++) fn(y0 + r + j * Math.sqrt((2 * r) ** 2 - (gap / 2) ** 2), (i - (n - 1) / 2) * gap, i + j); };
  if (pick === 'steel' || pick === 'primed') pile(0.145, 0.294, (y, z, i) => {
    const long = 3.96 - rnd.of(0, 0.2), tint = shade(rnd, pick === 'steel' ? '#aab1b3' : '#9a4a34', 0.1), x = tube(y, z, 0.145, long, tint);
    if (pick === 'steel') { const s = i % 2 ? -1 : 1; joint(kit, [x + s * (long / 2 - 0.05), y, z], [1, 0, 0], 0.145, { long: 0.1, more: 0.005, tint: '#8d9598', seg: 20 }); } else for (const s of [-1, 1]) { lathe(kit, 'iron', Array.from({ length: 9 }, (_, k) => [0.1455 + k % 2 * 0.0025, s * (0.012 + k * 0.007)]).sort((a, b) => a[1] - b[1]), [x + s * (long / 2 - (s > 0 ? 0.08 : 0.08)), y, z], [1, 0, 0], { seg: 20, tint: '#b9bfc0' }); if (rnd() < 0.55) cap(x + s * long / 2, s, y, z, 0.145, rnd.pick(['#c9a227', BLUE, RED])); }
  });
  // Drains with a socket at one end, every other one the other way
  if (pick === 'drains') { const tint = rnd.pick(['#b5602c', '#8f9698']); pile(0.133, 0.29, (y, z, i) => { const s = i % 2 ? -1 : 1, x = tube(y, z, 0.133, 3.7, shade(rnd, tint, 0.05), { name: 'plastic', wall: 0.007, inner: '#4a4238', x: -s * 0.13 }), e = x + s * 1.85; lathe(kit, 'plastic', [[0.134, -0.02], [0.147, 0], [0.147, 0.03], [0.1535, 0.035], [0.1535, 0.055], [0.147, 0.06], [0.147, 0.13], [0.139, 0.13], [0.137, 0]], [e, y, z], [s, 0, 0], { seg: 20, tint: shade(rnd, tint, 0.03) }); lathe(kit, 'rubber', [[0.139, 0.12], [0.132, 0.11]], [e, y, z], [s, 0, 0], { seg: 20, tint: BLACK }); }); }
  if (pick === 'mixed') {
    for (const z of [-0.29, 0]) { const x = tube(y0 + 0.145, z, 0.145, 3.9, shade(rnd, '#aab1b3', 0.06)); if (z) for (const s of [-1, 1]) cap(x + s * 1.95, s, y0 + 0.145, z, 0.145, '#c9a227'); }
    // A bundle of thin ones, six around one and twelve around them
    const r = 0.026, own = [], n = 2; for (let a = -n; a <= n; a++) for (let b = max(-n, -a - n); b <= min(n, -a + n); b++) own.push([0.29 + (a + b / 2) * 2 * r, y0 + r * (1 + n * Math.sqrt(3)) + b * r * Math.sqrt(3), r]);
    for (const [z, y] of own) tube(y, z, r, 3.95 - rnd.of(0, 0.05), shade(rnd, COPPER, 0.1), { wall: 0.003, seg: 8, inner: '#4a2f20', turn: 0, x: rnd.of(-0.02, 0.02) }); for (const x of [-1.3, 0.1, 1.4]) strap(kit, x, own, { wide: 0.02, tint: '#c9a227', name: 'plastic' });
    circles.splice(0, 99, [-0.29, y0 + 0.145, 0.145], [0, y0 + 0.145, 0.145], ...own);
  }
  for (const x of [-0.95, 0.95]) strap(kit, x, circles);
  // The paper of the delivery, tied to a pipe at the front
  const [z, y, r] = circles.reduce((a, b) => b[0] + b[2] > a[0] + a[2] ? b : a); kit.put('labels', label(0.18, 0.09, 'tag'), [0.42, y, z + r + 0.004], { uv: 'own', turn: [0.06, 0, 0.12] });
}

// ---- The drum ----
export function spool(kit, rnd, [w, h, d]) {
  const r = h / 2, inner = d - 0.13, tint = rnd.pick([BLACK, BLACK, '#7a2a1e', '#23406a']), thick = 0.03, wood = '#a08659';
  for (const s of [-1, 1]) kit.within([0, r, s * (d / 2 - 0.03)], s > 0 ? 0 : PI, () => {
    lathe(kit, 'ply', [[0, -0.022], [r, -0.022], [r, 0.012], [0, 0.012]], [0, 0, 0], [0, 0, 1], { seg: 36, tint: '#8f774f', hit: 'wood' });
    for (let i = 0; i < 9; i++) { const u = (i - 4) * 0.136, half = Math.sqrt(max(0.01, (r - 0.012) ** 2 - (abs(u) + 0.066) ** 2)); kit.box('ply', 0.13, 2 * half, 0.016, [u, -half, 0.018], { tint: shade(rnd, wood, 0.14), edge: 0.004, uv: 'grain' }); }
    lathe(kit, 'iron', [[r - 0.002, -0.026], [r + 0.0005, -0.026], [r + 0.0005, 0.016], [r - 0.002, 0.016]], [0, 0, 0], [0, 0, 1], { seg: 36, tint: '#5a5f61' });
    lathe(kit, 'iron', [[0.045, 0.03], [0.045, 0.034], [0.12, 0.034], [0.125, 0.026]].reverse(), [0, 0, 0], [0, 0, 1], { seg: 20, tint: ZINC }); lathe(kit, 'dark', [[0, 0.0305], [0.046, 0.0305]].reverse(), [0, 0, 0], [0, 0, 1], { seg: 16 });
    for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI + 0.3; lathe(kit, 'iron', [[0, 0.043], [0.013, 0.043], [0.013, 0.032], [0.024, 0.031], [0.024, 0.026]].reverse(), [cos(a) * r * 0.42, sin(a) * r * 0.42, 0], [0, 0, 1], { seg: 6, tint: '#9aa1a3' }); }
    kit.put('labels', label(0.46, 0.23, 'drum'), [0, r * 0.66, 0.0275], { uv: 'own' });
  });
  lathe(kit, 'rubber', [[r * 0.66, -inner / 2], [r * 0.66, inner / 2]], [0, r, 0], [0, 0, 1], { seg: 26, tint: '#1a1b1c' });
  // Two layers really wound, the upper one ends half way and its end comes down to the ground
  const wind = (R, from, to, way, extra = 0) => { const turns = (to - from) / (2 * thick + 0.001), n = ceil(turns * 26); return Array.from({ length: n + 1 }, (_, i) => { const a = i / 26 * 2 * PI + extra; return V(cos(a) * R, r - sin(a) * R, way * (from + (to - from) * i / n)); }); };
  cable(kit, wind(r * 0.66 + thick, -inner / 2 + thick, inner / 2 - thick, 1), thick, { tint, soft: false, seg: 7 });
  const top = wind(r * 0.66 + thick * 2.8, -inner / 2 + thick, rnd.of(-0.05, 0.12), 1), last = top.at(-1), turn = Math.atan2(-(last.y - r), last.x), R = r * 0.66 + thick * 2.8;
  for (let a = turn; a < ceil((turn - PI / 2) / (2 * PI)) * 2 * PI + PI / 2; a += 0.24) top.push(V(cos(a) * R, r - sin(a) * R, last.z)); const { x, z } = top.at(-1), low = r - R;
  top.push(...curve([top.at(-1), [x - 0.16, low - 0.005, z], [x - 0.42, max(thick, low * 0.4), z + 0.02], [x - 0.7, thick, z + 0.08], [x - 0.95, thick, z + 0.22]], 14).slice(1)); cable(kit, top, thick, { tint, soft: false, seg: 7 });
  const e = top.at(-1), way = e.clone().sub(top.at(-2)); lathe(kit, 'plastic', [[thick + 0.004, -0.07], [thick + 0.005, 0.01], [thick * 0.6, 0.022], [0, 0.022]], e, way, { tint: RED });
  for (const s of [-1, 1]) kit.put('ply', new THREE.ExtrudeGeometry(new THREE.Shape([[0, 0], [0.24, 0], [0, 0.17]].map(p => new THREE.Vector2(...p))), { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), [0.33 * s, 0, 0], { turn: s > 0 ? 0 : PI, tint: shade(rnd, '#8a7350'), uv: 'grain' });
}

// ---- Small things on the ground ----
export const SMALL = {
  coil(kit, rnd) { const tint = rnd.pick([ORANGE, BLACK, '#2f4f74', '#b98a1e']), line = coiled(rnd, 0.24, 0.0125, 6, 0.9); cable(kit, line, 0.0125, { tint, soft: false, end: rnd.pick([BLUE, RED]) }); for (const a of [0.6, 2.7, 4.8]) kit.put('plastic', new THREE.TorusGeometry(0.05, 0.004, 4, 12).scale(0.9, 0.95, 1).rotateY(PI / 2 - a + PI / 2), [cos(a) * 0.24, 0.045, sin(a) * 0.24], { tint: '#d9dbd6' }); },
  // A coil of conduit still in its film
  conduit(kit, rnd) { const tint = rnd.pick([ORANGE, '#c9cbc6', '#3a4a5a']); for (let k = 0; k < 2; k++) kit.within([k * 0.02, k * 0.105, 0], k * 2, () => cable(kit, coiled(rnd, 0.33 - k * 0.02, 0.0165, 5, k ? 0 : 0.5), 0.0165, { name: 'ribbed', tint, soft: false, seg: 8 })); for (const a of [0.2, 2.3, 4.4]) kit.box('plastic', 0.12, 0.2, 0.04, [cos(a) * 0.33, 0, sin(a) * 0.33], { tint: '#d9dbd6', edge: 0.006, turn: -a }); },
  // A lead on a reel with its frame
  reel(kit, rnd) {
    const tint = rnd.pick([ORANGE, '#b7401f', '#23406a']);
    kit.within([0, 0.2, 0], 0.4, () => {
      for (const s of [-1, 1]) { lathe(kit, 'plastic', [[0, -0.004], [0.15, -0.004], [0.155, 0.004], [0.15, 0.008], [0, 0.008]], [0, 0, s * 0.075], [0, 0, s], { seg: 24, tint: '#22272a' }); const x = 0.12; kit.put('iron', sweep(curve([[-x, -0.19, s * 0.1], [-x * 0.5, 0, s * 0.1], [-0.05, 0.19, s * 0.1], [0.05, 0.19, s * 0.1], [x * 0.5, 0, s * 0.1], [x, -0.19, s * 0.1]], 16), 0.008, { seg: 6 }), [0, 0, 0], { tint: ZINC }); }
      for (const x of [-0.12, 0.12]) rod(kit, 'iron', 0.008, [x, -0.19, -0.13], [x, -0.19, 0.13], { tint: ZINC }); rod(kit, 'rubber', 0.014, [0, 0.19, -0.1], [0, 0.19, 0.1], { tint: BLACK, seg: 8 });
      cable(kit, Array.from({ length: 111 }, (_, i) => { const a = i / 16 * 2 * PI; return V(cos(a) * 0.115, -sin(a) * 0.115, -0.06 + 0.12 * i / 110); }), 0.0085, { tint, soft: false, seg: 5 }); lathe(kit, 'plastic', [[0.1, -0.07], [0.1, 0.07]], [0, 0, 0], [0, 0, 1], { seg: 18, tint: BLACK });
      for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; lathe(kit, 'plastic', [[0.027, 0], [0.027, 0.008], [0.022, 0.009], [0.021, 0.003], [0, 0.003]], [cos(a) * 0.075, sin(a) * 0.075, 0.083], [0, 0, 1], { seg: 12, tint: i ? '#4a5256' : BLUE }); } bar2(kit, [0.1, -0.06, 0.09]);
      cable(kit, [[0.03, -0.112, 0.04], [0.16, -0.16, 0.05], [0.3, -0.191, 0.08], [0.5, -0.191, -0.06], [0.8, -0.191, 0.05], [1.05, -0.191, -0.04]], 0.0085, { tint, n: 20, end: BLUE });
    });
  },
  // Offcuts and fittings of pipes that were left over
  fittings(kit, rnd) {
    const kinds = rnd.pick([[0.045, STEEL, 'tube'], [0.055, '#b5602c', 'plastic'], [0.045, '#8f9698', 'plastic']]), [r, tint, name] = kinds, o = { tint, name, ends: ['open', 'open'], bend: r * 2 };
    pipeRun(kit, [[-0.45, r, 0.1], [0.28, r, -0.05]], r, { ...o, hit: null }); kit.within([0.5, r + 0.01, 0.16], rnd() * 6, () => pipeRun(kit, [[0.16, 0, 0], [0, 0, 0], [0, 0, 0.16]], r, { ...o, hit: null }));
    kit.within([-0.1, r + 0.01, 0.32], rnd() * 6, () => { pipeRun(kit, [[-0.13, 0, 0], [0.13, 0, 0]], r, { ...o, hit: null }); joint(kit, [-0.12, 0, 0], [1, 0, 0], r, { tint }); joint(kit, [0.12, 0, 0], [1, 0, 0], r, { tint }); rod(kit, name, r * 0.98, [0, 0, 0], [0, 0, 0.12], { tint, seg: 14 }); lathe(kit, 'dark', [[r * 0.84, 0.001], [0, 0.001]], [0, 0, 0.12], [0, 0, 1], { seg: 14 }); });
    kit.within([-0.42, 0.001, 0.36], 0, () => lathe(kit, 'tube', [[r, 0], [r * 1.9, 0], [r * 1.9, 0.016], [r * 1.15, 0.018], [r * 1.05, 0.05], [r, 0.05], [r, 0]].reverse(), [0, 0, 0], [0, 1, 0], { seg: 18, tint: ZINC }));
    for (let i = 0; i < 4; i++) kit.put('iron', new THREE.TorusGeometry(0.018, 0.004, 4, 10).rotateX(PI / 2), [rnd.of(-0.2, 0.4), 0.004, rnd.of(0.2, 0.5)], { tint: BRASS });
  }
};
const bar2 = (kit, [x, y, z]) => { rod(kit, 'iron', 0.006, [x, y, z - 0.01], [x, y, z + 0.02], { tint: ZINC }); lathe(kit, 'plastic', [[0, 0], [0.012, 0], [0.014, 0.03], [0, 0.034]], [x, y, z + 0.02], [0, 0, 1], { seg: 8, tint: BLACK }); };
