// The helicopter that still looks for somebody: a rescue machine with a cabin one sees into, two pilots and a man in the open door on the side that is turned to the tower. Its nose looks along +z, its open side is -x
//   const heli = await createHelicopter(materials, person);   scene.add(heli.all);   heli.update(t, dip, aside) = seconds and where the search light looks, rad
// The hull is one skin over sections (HULL), its paint, joints and windows are a picture (skinSheet): windows are holes in it with glass behind. Nobody gets there, so it has no shadow and bullets do not meet it
import * as THREE from 'three';
import { canvasTexture, createKit, dice } from '../../../duel/maps/large/kit.js';
import { bar, pipe } from '../things.js';
import { cyl } from './site.js';

const { PI, abs, sign, sin, cos, acos, hypot, max, min } = Math, FAR = { far: true, edge: 0 };
const RED = '#a5261b', WHITE = '#d9dad4', DARK = '#23282b', STEEL = '#8b9295', BLACK = '#101315', SUIT = '#c8541a', YELLOW = '#d9a514';
// ---- Hull ----
// z, half of its width, top, bottom, how square it is (2 = an ellipse)
const HULL = [[2.78, 0.03, -0.4, -0.46, 2], [2.74, 0.17, -0.27, -0.57, 2], [2.62, 0.35, -0.13, -0.7, 2.05], [2.35, 0.57, 0.1, -0.84, 2.15], [1.95, 0.75, 0.42, -0.94, 2.3], [1.45, 0.88, 0.82, -1, 2.5], [0.95, 0.94, 1.03, -1.02, 2.7], [0, 0.96, 1.1, -1.02, 2.8], [-1, 0.94, 1.1, -0.99, 2.7], [-1.7, 0.82, 1.05, -0.76, 2.5], [-2.3, 0.6, 0.96, -0.32, 2.3], [-2.9, 0.38, 0.86, 0.1, 2.1], [-3.5, 0.27, 0.79, 0.24, 2], [-5, 0.21, 0.71, 0.29, 2], [-6.75, 0.15, 0.63, 0.33, 2]];
const COWL = [[0.95, 0.05, 1.03, 0.9, 2.2], [0.82, 0.26, 1.2, 0.9, 2.4], [0.5, 0.44, 1.42, 0.9, 2.8], [0, 0.55, 1.56, 0.9, 3.2], [-0.9, 0.58, 1.6, 0.9, 3.2], [-1.7, 0.53, 1.52, 0.85, 3], [-2.3, 0.4, 1.32, 0.75, 2.6], [-2.85, 0.2, 1.04, 0.65, 2.2]];
// A skin over sections: at(z) = its section, point(z, a, side, out) with a = 0 at the top to PI at the bottom, along(z) = share of the way over it from the nose, angle(z, y)
function skin(list) {
  const slope = list.map((_, i) => { const a = list[max(0, i - 1)], b = list[min(list.length - 1, i + 1)]; return a.map((v, k) => (b[k] - v) / (b[0] - a[0])); });
  const at = z => {
    let i = 0; while (i < list.length - 2 && z < list[i + 1][0]) i++;
    const a = list[i], b = list[i + 1], h = b[0] - a[0], t = max(0, min(1, (z - a[0]) / h)), t2 = t * t, t3 = t2 * t;
    return a.map((v, k) => v * (2 * t3 - 3 * t2 + 1) + slope[i][k] * h * (t3 - 2 * t2 + t) + b[k] * (3 * t2 - 2 * t3) + slope[i + 1][k] * h * (t3 - t2));
  };
  const FROM = list[0][0], TO = list.at(-1)[0], N = 400, way = [0];
  for (let i = 1; i <= N; i++) { const a = at(FROM + (TO - FROM) * (i - 1) / N), b = at(FROM + (TO - FROM) * i / N); way.push(way[i - 1] + hypot(b[0] - a[0], b[1] - a[1], (b[2] - a[2]) * 0.6)); }
  const along = z => { const k = max(0, min(N, (z - FROM) / (TO - FROM) * N)), i = min(N - 1, k | 0); return (way[i] + (way[i + 1] - way[i]) * (k - i)) / way[N]; };
  const back = s => { let i = 0; while (i < N - 1 && way[i + 1] < s * way[N]) i++; return FROM + (TO - FROM) * (i + (s * way[N] - way[i]) / (way[i + 1] - way[i])) / N; };
  const flat = (z, a, side) => { const [, w, top, low, n] = at(z), c = cos(a), y = (top + low) / 2; return [side * w * abs(sin(a)) ** (2 / n), y + (top - low) / 2 * sign(c) * abs(c) ** (2 / n), z]; };
  const normal = (z, a, side) => {
    const e = 0.004, p = flat(min(FROM, z + e), a, side), q = flat(max(TO, z - e), a, side), u = flat(z, max(0, a - e), side), v = flat(z, min(PI, a + e), side), n = new THREE.Vector3(p[0] - q[0], p[1] - q[1], p[2] - q[2]).cross(new THREE.Vector3(u[0] - v[0], u[1] - v[1], u[2] - v[2]));
    if (a < 1e-3 || a > PI - 1e-3) n.x = 0;
    const [, , top, low] = at(z), o = flat(z, a, side); if (n.x * o[0] + n.y * (o[1] - (top + low) / 2) < 0) n.negate();
    return n.normalize();
  };
  return { at, along, back, normal, FROM, TO, angle(z, y) { const [, , top, low, n] = at(z), c = max(-1, min(1, (y - (top + low) / 2) / ((top - low) / 2))); return acos(sign(c) * abs(c) ** (n / 2)); }, point(z, a, side, out = 0) { const p = flat(z, a, side); if (!out) return p; const n = normal(z, a, side); return [p[0] + n.x * out, p[1] + n.y * out, p[2] + n.z * out]; } };
}
const hull = skin(HULL), cowl = skin(COWL);
// A sheet of nx * ny squares: spot(u, v) = { p, n }, uv = where it lies on the picture
function sheet(nx, ny, spot, uv) {
  const pos = [], nor = [], map = [], g = new THREE.BufferGeometry(), a = new THREE.Vector3(), b = new THREE.Vector3(), rows = Array.from({ length: ny + 1 }, (_, j) => Array.from({ length: nx + 1 }, (_, i) => ({ ...spot(i / nx, j / ny), t: uv(i / nx, j / ny) })));
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) for (const three of [[rows[j][i], rows[j][i + 1], rows[j + 1][i + 1]], [rows[j][i], rows[j + 1][i + 1], rows[j + 1][i]]]) {
    const [p, q, r] = three; a.set(...q.p).sub(new THREE.Vector3(...p.p)); b.set(...r.p).sub(new THREE.Vector3(...p.p)); a.cross(b); if (a.lengthSq() < 1e-14) continue;
    for (const o of a.dot(p.n) + a.dot(q.n) + a.dot(r.n) < 0 ? [p, r, q] : three) { pos.push(...o.p); nor.push(o.n.x, o.n.y, o.n.z); map.push(...o.t); }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(map, 2));
  return g;
}
// ---- Picture ----
const SIZE = 2048, SKIN = 1024, SHEET = { skin: [0, 0, SIZE, SKIN], cowl: [0, 1024, 1024, 384], door: [1024, 1024, 512, 700], rescue: [0, 1420, 1000, 190], fin: [1550, 1024, 480, 480], reg: [0, 1620, 640, 130], belly: [0, 1760, 1000, 250], danger: [660, 1620, 340, 130] };
const on = (name, u, v) => { const [x, y, w, h] = SHEET[name]; return [(x + u * w) / SIZE, 1 - (y + v * h) / SIZE]; };
const DOOR = { z: [0.3, -0.95], y: [-0.88, 0.74] };   // m, the opening at the side
const BAND = [[2.8, -0.42, -0.42], [2.3, -0.5, -0.36], [1.2, -0.64, -0.36], [-0.6, -0.62, -0.32], [-1.6, -0.4, -0.06], [-2.6, 0.12, 0.42], [-3.6, 0.37, 0.65], [-6.8, 0.38, 0.58]];   // z, from, to: the white stripe
const WINDOWS = [
  [[2.44, { a: 0.07 }], [1.8, { a: 0.045 }], [1.22, { a: 0.035 }], [1.2, { a: 0.62 }], [1.5, 0.42], [1.84, -0.2], [2.16, -0.26], [2.4, -0.22]],   // half of the windscreen
  [[2.42, -0.56], [1.86, -0.72], [1.72, -0.9], [2.1, -0.89], [2.36, -0.8]],   // the chin
  [[1.68, -0.26], [1.36, 0.4], [1.08, 0.66], [0.46, 0.72], [0.46, -0.26]],   // the door of the pilot
  [[1.04, { a: 0.12 }], [0.62, { a: 0.1 }], [0.62, { a: 0.5 }], [1.0, { a: 0.55 }]],   // over him
  [[-1.1, 0.68], [-1.62, 0.6], [-1.78, 0.3], [-1.62, -0.16], [-1.1, -0.26]]   // the cabin at the back
];
export const skinSheet = () => canvasTexture(SIZE, SIZE, g => {
  const rnd = dice(2207), at = (z, y) => [hull.along(z) * SIZE, (typeof y === 'object' ? y.a : hull.angle(z, y)) / PI * SKIN];
  const text = (t, x, y, px, color, wide = 900) => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.font = `800 ${px}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.fillText(t, x, y, wide); };
  const within = (name, fn) => { const [x, y, w, h] = SHEET[name]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); fn(w, h); g.restore(); };
  // Straight lines between points of the hull, drawn as they run over it. round = px of the corners
  const path = (list, { open = false, round = 0 } = {}) => {
    const p = list.map(([z, y]) => at(z, y)), n = p.length; g.beginPath();
    if (open) { p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); return; }
    g.moveTo((p[n - 1][0] + p[0][0]) / 2, (p[n - 1][1] + p[0][1]) / 2); for (let i = 0; i < n; i++) g.arcTo(...p[i], ...p[(i + 1) % n], round); g.closePath();
  };
  const fine = (list, n = 12) => list.slice(1).flatMap(([z, y], i) => Array.from({ length: n }, (_, k) => [list[i][0] + (z - list[i][0]) * k / n, list[i][1] + (y - list[i][1]) * k / n])).concat([list.at(-1)]);
  const joint = (list, rivets = true) => { const l = fine(list, 16); path(l, { open: true }); g.strokeStyle = 'rgba(12,10,10,0.75)'; g.lineWidth = 3; g.stroke(); g.save(); g.translate(2.5, 2.5); path(l, { open: true }); g.strokeStyle = 'rgba(255,255,255,0.14)'; g.lineWidth = 2; g.stroke(); g.restore(); if (rivets) for (const [z, y] of l) for (const s of [-9, 9]) { const [x, v] = at(z, y); g.fillStyle = 'rgba(16,12,12,0.45)'; g.beginPath(); g.arc(x + s, v + s * 0.4, 2, 0, 7); g.fill(); } };
  // The hull: red, dark below, a white stripe that rises to the tail
  g.fillStyle = RED; g.fillRect(0, 0, SIZE, SKIN);
  const low = fine(BAND.map(([z, a]) => [z, a])), high = fine(BAND.map(([z, , b]) => [z, b]));
  path([...low, [-6.8, { a: PI }], [2.8, { a: PI }]]); g.fillStyle = '#2b3135'; g.fill();
  path([...high, ...low.reverse()]); g.fillStyle = WHITE; g.fill();
  path(high.map(([z, y]) => [z, y + 0.045]), { open: true }); g.strokeStyle = WHITE; g.lineWidth = 6; g.stroke();
  path([[2.8, { a: 0 }], [2.8, { a: 0.5 }], [2.2, { a: 0.5 }], [1.1, { a: 0.5 }], [1.1, { a: 0 }]]); g.fillStyle = '#1a1d1f'; g.fill();   // dull black before the windscreen, so that it does not dazzle
  for (const z of [-3.05, -4.1, -5.2, -6.2]) joint([[z, hull.at(z)[2] - 0.004], [z, 0.5], [z, hull.at(z)[3] + 0.004]]);
  for (const z of [0.38, -1.02, -1.95, -2.5]) joint([[z, hull.at(z)[2] - 0.01], [z, 0.5], [z, 0], [z, hull.at(z)[3] + 0.01]]);
  joint([[1.75, -0.82], [1.72, -0.24], [1.36, 0.5], [1.06, 0.76], [0.4, 0.82]], false); joint([[1.75, -0.82], [0.4, -0.88]], false);
  joint([[-1.02, -0.7], [-1.9, -0.52]]); joint([[-1.02, 0.78], [-2.5, 0.7]]); joint([[-3.05, 0.5], [-6.6, 0.48]]);
  for (const [z, y, w, h] of [[-1.3, -0.6, 70, 46], [-2.15, 0.1, 80, 60], [-2.2, 0.5, 60, 44], [0.9, -0.82, 60, 26]]) { const [x, v] = at(z, y); g.strokeStyle = 'rgba(12,10,10,0.7)'; g.lineWidth = 2.5; g.strokeRect(x, v, w, h); for (const a of [6, w - 6]) for (const b of [6, h - 6]) { g.fillStyle = 'rgba(210,214,212,0.7)'; g.beginPath(); g.arc(x + a, v + b, 2.6, 0, 7); g.fill(); } }
  { const [x, v] = at(0.62, -0.42); g.fillStyle = BLACK; g.fillRect(x - 34, v - 9, 40, 16); g.fillStyle = '#b8bcbb'; g.fillRect(x - 30, v - 6, 32, 6); }   // the handle of the door
  // Soot behind the exhausts, streaks, scratches
  for (let i = 0; i < 90; i++) { const [x, v] = at(rnd.of(-2.6, -2.2), { a: rnd.of(0, 0.9) }), l = rnd.of(120, 620), s = g.createLinearGradient(x, 0, x + l, 0); s.addColorStop(0, 'rgba(10,9,8,0.09)'); s.addColorStop(1, 'rgba(10,9,8,0)'); g.fillStyle = s; g.fillRect(x, v, l, rnd.of(8, 46)); }
  for (let i = 0; i < 160; i++) { const x = rnd() * SIZE, y = rnd() * SKIN, h = rnd.of(20, 150), s = g.createLinearGradient(0, y, 0, y + h); s.addColorStop(0, 'rgba(30,24,20,0.16)'); s.addColorStop(1, 'rgba(30,24,20,0)'); g.fillStyle = s; g.fillRect(x, y, rnd.of(2, 9), h); }
  // Openings with a seal around them
  const open = (list, round) => { path(list, { round }); g.lineJoin = 'round'; g.strokeStyle = BLACK; g.lineWidth = 20; g.stroke(); g.globalCompositeOperation = 'destination-out'; g.fill(); g.globalCompositeOperation = 'source-over'; };
  g.fillStyle = '#000'; for (const w of WINDOWS) open(w, 26);
  open([[DOOR.z[0], DOOR.y[1]], [DOOR.z[1], DOOR.y[1]], [DOOR.z[1], DOOR.y[0]], [DOOR.z[0], DOOR.y[0]]], 30);
  // The cover of the engines: its flaps, slots for air
  within('cowl', (w, h) => {
    g.fillStyle = WHITE; g.fillRect(0, 0, w, h); g.fillStyle = RED; g.fillRect(0, h * 0.6, w, h * 0.05);
    g.strokeStyle = 'rgba(14,14,14,0.75)'; g.lineWidth = 3; for (const u of [0.26, 0.47, 0.7, 0.86]) { g.beginPath(); g.moveTo(w * u, 0); g.lineTo(w * u, h); g.stroke(); for (let v = 8; v < h; v += 16) { g.fillStyle = 'rgba(20,20,20,0.5)'; g.beginPath(); g.arc(w * u - 9, v, 2, 0, 7); g.arc(w * u + 9, v, 2, 0, 7); g.fill(); } } g.beginPath(); g.moveTo(w * 0.26, h * 0.3); g.lineTo(w * 0.86, h * 0.3); g.stroke();
    for (const [u, n] of [[0.5, 9], [0.73, 6]]) for (let i = 0; i < n; i++) { g.fillStyle = '#15181a'; g.fillRect(w * u + i * 19, h * 0.36, 9, h * 0.17); g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(w * u + i * 19 + 9, h * 0.36, 2, h * 0.17); }
    for (const [u, v] of [[0.3, 0.34], [0.43, 0.34], [0.3, 0.55], [0.43, 0.55], [0.67, 0.34], [0.67, 0.55]]) { g.fillStyle = '#555c5f'; g.fillRect(w * u, h * v, 13, 18); }
    const s = g.createLinearGradient(w * 0.6, 0, w, 0); s.addColorStop(0, 'rgba(18,15,12,0)'); s.addColorStop(1, 'rgba(18,15,12,0.75)'); g.fillStyle = s; g.fillRect(w * 0.6, 0, w * 0.4, h);
  });
  // The sliding door, u = along it, v = down
  within('door', (w, h) => {
    const y = v => (DOOR.y[1] - v) / (DOOR.y[1] - DOOR.y[0]) * h; g.fillStyle = RED; g.fillRect(0, 0, w, h); g.fillStyle = WHITE; g.fillRect(0, y(-0.34), w, y(-0.62) - y(-0.34)); g.fillRect(0, y(-0.29), w, 8); g.fillStyle = '#2b3135'; g.fillRect(0, y(-0.62), w, h);
    g.strokeStyle = BLACK; g.lineWidth = 12; g.strokeRect(4, 4, w - 8, h - 8); g.beginPath(); g.roundRect(w * 0.13, h * 0.06, w * 0.74, y(-0.2) - h * 0.06, 50); g.lineWidth = 22; g.stroke(); g.globalCompositeOperation = 'destination-out'; g.fill(); g.globalCompositeOperation = 'source-over';
    g.fillStyle = BLACK; g.fillRect(w * 0.08, y(-0.25), 70, 20); g.fillStyle = '#c3c7c5'; g.fillRect(w * 0.08 + 6, y(-0.25) + 5, 56, 8); text('112', w * 0.5, y(-0.48), 104, RED);
  });
  within('rescue', (w, h) => { g.fillStyle = WHITE; g.fillRect(0, 0, w, h); text('RESCUE', w / 2, h * 0.55, 215, '#1c2733', w - 30); });
  within('belly', (w, h) => { g.fillStyle = '#2b3135'; g.fillRect(0, 0, w, h); text('RESCUE', w / 2, h * 0.55, 290, WHITE, w - 30); });
  within('reg', (w, h) => { g.fillStyle = RED; g.fillRect(0, 0, w, h); text('OK-RTS', w / 2, h * 0.55, 140, WHITE, w - 20); });
  within('danger', (w, h) => { g.fillStyle = YELLOW; g.fillRect(0, 0, w, h); g.strokeStyle = BLACK; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16); text('DANGER', w / 2, h * 0.55, 96, BLACK, w - 40); });
  within('fin', (w, h) => { g.fillStyle = RED; g.fillRect(0, 0, w, h); g.fillStyle = WHITE; for (const x of [0.42, 0.62, 0.82]) { g.beginPath(); g.moveTo(w * x, 0); g.lineTo(w * (x + 0.1), 0); g.lineTo(w * (x - 0.2), h * 0.55); g.lineTo(w * (x - 0.3), h * 0.55); g.fill(); } g.fillStyle = 'rgba(14,12,12,0.7)'; g.fillRect(0, h * 0.44, w, 3); for (let x = 6; x < w; x += 14) g.fillRect(x, h * 0.46, 3, 3); });
});
export const helicopterMaterials = () => ({
  heli: new THREE.MeshStandardMaterial({ vertexColors: true, map: skinSheet(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.32, metalness: 0.1 }),
  canopy: new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.34, depthWrite: false, forceSinglePass: true, roughness: 0.06, metalness: 0.5 }),
  whirl: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, forceSinglePass: true, side: THREE.DoubleSide })
});

// ---- Parts ----
const FIN = -7.02, DUCT = [0.42, FIN];   // where the rotor in the tail turns: y, z
const wrap = (kit, body, name, { side, out = 0, tint, z = [body.FROM, body.TO], a = [0, PI], nx, ny, own = null }) => { const [s0, s1] = z.map(body.along); kit.put(name, sheet(nx, ny, (u, v) => { const q = body.back(s0 + (s1 - s0) * u), b = a[0] + (a[1] - a[0]) * v; return { p: body.point(q, b, side, out), n: body.normal(q, b, side) }; }, (u, v) => on(own ?? 'skin', s0 + (s1 - s0) * u, (a[0] + (a[1] - a[0]) * v) / PI)), [0, 0, 0], { ...FAR, uv: 'own', tint }); };
// A piece that lies on the hull between two z and two y, what is written on it is read from outside
const patch = (kit, name, region, side, [z0, z1], [y0, y1], out, at = [0, 0, 0], tint) => kit.put(name, sheet(10, 10, (u, v) => { const z = z0 + (z1 - z0) * (side < 0 ? u : 1 - u), a = hull.angle(z, y1 + (y0 - y1) * v); return { p: hull.point(z, a, side, out), n: hull.normal(z, a, side) }; }, (u, v) => on(region, u, v)), at, { ...FAR, uv: 'own', tint });
const ball = (kit, name, r, at, tint, o = {}) => kit.put(name, new THREE.SphereGeometry(r, 14, 10), at, { ...FAR, tint, ...o });
const rod = (kit, a, b, r, tint, name = 'painted') => bar(kit, name, a, b, r, { ...FAR, tint });

function shell(kit) {
  for (const side of [-1, 1]) {
    wrap(kit, hull, 'heli', { side, nx: 88, ny: 26 }); wrap(kit, hull, 'heli', { side, out: -0.045, tint: '#4a4f52', z: [2.7, -2], nx: 40, ny: 18 });
    wrap(kit, hull, 'canopy', { side, out: -0.02, tint: '#5f7f8c', z: [2.7, 0.42], a: [0, 2.7], nx: 30, ny: 18 }); wrap(kit, hull, 'canopy', { side, out: -0.02, tint: '#5f7f8c', z: [-1.04, -1.85], a: [0.5, 2.1], nx: 8, ny: 10 });
    wrap(kit, cowl, 'heli', { side, nx: 34, ny: 14, own: 'cowl' });
    patch(kit, 'heli', 'rescue', side, [-5.1, -3.55], [0.4, 0.62], 0.006); patch(kit, 'heli', 'rescue', side, [0.5, 1.5], [-0.6, -0.39], 0.006); patch(kit, 'heli', 'danger', side, [-6.3, -5.75], [0.4, 0.58], 0.007);
    // Rails of the door, the frame between the windows, pipes for air before the nose
    for (const y of [0.79, -0.31]) kit.put('iron', pipe((y > 0 ? [0.3, -0.3, -0.9, -1.4, -1.85, -2.2] : [-0.97, -1.2, -1.5, -1.85, -2.2]).map(z => hull.point(z, hull.angle(z, y), side, 0.02)), 0.018, 6, 16), [0, 0, 0], { ...FAR, tint: STEEL });
    kit.put('painted', pipe([hull.point(2.5, 1.5, side, 0.01), [side * 0.52, -0.42, 2.72], [side * 0.52, -0.42, 3.02]], 0.014, 6, 8), [0, 0, 0], { ...FAR, tint: STEEL });
    // Wipers, a step, a mirror
    { const a = hull.point(2.36, 0.95, side, 0.03), b = hull.point(1.75, 0.5, side, 0.03); rod(kit, a, b, 0.011, BLACK); const c = hull.point(1.98, 0.75, side, 0.022), d = hull.point(1.6, 0.35, side, 0.022); rod(kit, c, d, 0.014, BLACK); }
    rod(kit, [side * 0.62, -0.72, 2.1], [side * 0.98, -0.78, 2.35], 0.014, BLACK); kit.box('painted', 0.18, 0.13, 0.05, [side * 1.02, -0.84, 2.36], { far: true, edge: 0.02, tint: BLACK }); kit.box('sheen', 0.15, 0.1, 0.006, [side * 1.02, -0.825, 2.334], { ...FAR, tint: '#8fa6b0' });
    // The mouth of each engine with a net and an exhaust that is turned out
    kit.put('painted', new THREE.TorusGeometry(0.17, 0.035, 8, 22), [side * 0.36, 1.3, 0.55], { ...FAR, tint: STEEL, scale: [1, 0.72, 1], turn: [-0.35, side * 0.4, 0] }); kit.put('painted', new THREE.CircleGeometry(0.17, 20), [side * 0.36, 1.3, 0.575], { ...FAR, tint: '#0b0d0e', scale: [1, 0.72, 1], turn: [-0.35, side * 0.4, 0] });
    for (let i = -2; i <= 2; i++) kit.box('iron', 0.008, 0.21 - abs(i) * 0.03, 0.008, [side * 0.36 + i * 0.055, 1.2 + abs(i) * 0.015, 0.6], { ...FAR, tint: '#5d6466' });
    kit.within([side * 0.36, 1.27, -2.1], [0.12, side * 0.42, 0], () => { const r = [[0.15, 0.5], [0.16, 0], [0.18, -0.42], [0.19, -0.5], [0.165, -0.5], [0.13, -0.1]].reverse().map(p => new THREE.Vector2(...p)); kit.put('iron', new THREE.LatheGeometry(r, 22).rotateX(PI / 2), [0, 0, 0], { ...FAR, tint: '#6a5a4c' }); kit.put('lit', new THREE.CircleGeometry(0.135, 18).rotateY(PI), [0, 0, -0.14], { ...FAR, tint: '#2a0c04' }); for (const z of [-0.12, 0.12]) kit.put('iron', new THREE.TorusGeometry(0.178, 0.012, 6, 22), [0, 0, z], { ...FAR, tint: STEEL }); });
    // Lights at the sides: red is left, green right
    ball(kit, 'lit', 0.05, [side * 1.33, 0.53, -5.42], side > 0 ? '#ff2010' : '#10ff58', { scale: [1, 1, 1.6] });
  }
  patch(kit, 'heli', 'door', 1, [DOOR.z[1], DOOR.z[0]], DOOR.y, 0.012); patch(kit, 'heli', 'door', 1, [DOOR.z[1], DOOR.z[0]], DOOR.y, -0.03, [0, 0, 0], '#25282a'); patch(kit, 'canopy', 'door', 1, [DOOR.z[1] + 0.1, DOOR.z[0] - 0.1], [-0.25, 0.68], -0.01, [0, 0, 0], '#5f7f8c');
  patch(kit, 'heli', 'door', -1, [DOOR.z[1], DOOR.z[0]], DOOR.y, 0.085, [0, 0, -1.22]); patch(kit, 'canopy', 'door', -1, [DOOR.z[1] + 0.1, DOOR.z[0] - 0.1], [-0.25, 0.68], 0.07, [0, 0, -1.22], '#5f7f8c');
  // What is written below it, to be read from the ground
  kit.put('heli', sheet(12, 6, (u, v) => { const x = (v - 0.5) * 0.95, z = 1.05 - u * 2; return { p: [x, hull.at(z)[3] - 0.012 + 0.07 * (x / 0.47) ** 4, z], n: new THREE.Vector3(0, -1, 0) }; }, (u, v) => on('belly', u, 1 - v)), [0, 0, 0], { ...FAR, uv: 'own' });
}
function person(kit, { suit = SUIT, helmet = WHITE, turn = 0, reach = [[-0.2, 0.12, 0.42], [0.2, 0.12, 0.42]], knees = [[-0.13, 0.02, 0.42], [0.13, 0.02, 0.42]], feet = [[-0.13, -0.36, 0.58], [0.13, -0.36, 0.58]] } = {}) {
  const limb = (a, b, r, tint) => { rod(kit, a, b, r, tint); ball(kit, 'painted', r * 1.04, b, tint); }, bright = (a, b, r) => { const at = k => a.map((v, i) => v + (b[i] - v) * k); for (const k of [0.55, 0.72]) rod(kit, at(k), at(k + 0.07), r, '#c9cf9a'); };
  kit.put('painted', new THREE.CapsuleGeometry(0.17, 0.3, 6, 14), [0, 0.3, 0], { ...FAR, tint: suit, scale: [1.12, 1, 0.78] }); kit.box('painted', 0.3, 0.34, 0.3, [0, 0.14, 0.01], { far: true, edge: 0.05, tint: '#2f3532' }); for (const s of [-1, 1]) kit.box('painted', 0.045, 0.4, 0.32, [s * 0.09, 0.12, 0.012], { far: true, edge: 0.01, tint: '#b9bf4a' });
  for (const [i, s] of [[0, -1], [1, 1]]) { const el = [s * 0.27, 0.22, 0.14]; ball(kit, 'painted', 0.075, [s * 0.21, 0.48, 0], suit); limb([s * 0.21, 0.48, 0], el, 0.055, suit); limb(el, reach[i], 0.046, suit); ball(kit, 'painted', 0.05, reach[i], '#1d1f20'); limb([s * 0.1, 0.05, 0.02], knees[i], 0.082, suit); limb(knees[i], feet[i], 0.062, suit); bright(knees[i], feet[i], 0.066); bright(el, reach[i], 0.05); kit.box('painted', 0.12, 0.13, 0.06, [knees[i][0], knees[i][1] - 0.02, knees[i][2] + 0.06], { far: true, edge: 0.025, tint: '#1d1f20' }); kit.box('rubber', 0.1, 0.1, 0.27, [feet[i][0], feet[i][1] - 0.08, feet[i][2] + 0.05], { far: true, edge: 0.03, tint: '#17191a' }); }
  kit.within([0, 0.68, 0.01], turn, () => { rod(kit, [0, -0.12, 0], [0, 0, 0], 0.055, '#8a6a55'); ball(kit, 'painted', 0.105, [0, 0.03, 0.02], '#a87f66'); ball(kit, 'painted', 0.142, [0, 0.07, -0.01], helmet, { scale: [1, 1, 1.1] }); ball(kit, 'sheen', 0.13, [0, 0.055, 0.035], '#14191c', { scale: [0.96, 0.62, 1.02] }); for (const s of [-1, 1]) cyl(kit, 'painted', 0.05, 0.04, [s * 0.135, 0.03, 0], { lie: 'x', seg: 12, ...FAR, tint: BLACK }); kit.put('painted', pipe([[-0.13, 0, 0.02], [-0.1, -0.07, 0.12], [-0.02, -0.06, 0.15]], 0.009, 5, 6), [0, 0, 0], { ...FAR, tint: BLACK }); });
}
function cabin(kit) {
  kit.box('painted', 1.34, 0.05, 2.8, [0, -0.86, -0.15], { ...FAR, tint: '#4b5052' }); kit.box('painted', 1.55, 1.7, 0.05, [0, -0.8, -1.78], { ...FAR, tint: '#5a5f60' }); kit.box('lit', 0.5, 0.02, 0.12, [0, 0.98, -0.4], { ...FAR, tint: '#ff7a4a' }); kit.box('painted', 0.62, 0.3, 0.42, [0.35, -0.81, -1.4], { far: true, edge: 0.03, tint: '#c7462a' });
  kit.box('lit', 1.1, 0.5, 0.012, [0, 0.1, -1.745], { ...FAR, tint: '#54321f' });
  // The board with its screens, between the seats the one with levers
  kit.within([0, -0.34, 1.86], [0.28, 0, 0], () => {
    kit.box('painted', 1.12, 0.4, 0.16, [0, 0, 0], { far: true, edge: 0.03, tint: '#1a1d1f' }); kit.box('painted', 1.2, 0.03, 0.3, [0, 0.4, 0], { far: true, edge: 0.01, tint: '#121415' });
    for (const [x, c] of [[-0.42, '#3f8f62'], [-0.2, '#3d6f9c'], [0.02, '#a0762a'], [0.23, '#3f8f62'], [0.44, '#3d6f9c']]) { kit.box('lit', 0.18, 0.15, 0.006, [x, 0.19, -0.083], { ...FAR, tint: c }); kit.box('dark', 0.13, 0.012, 0.004, [x, 0.25, -0.088], FAR); kit.box('dark', 0.012, 0.09, 0.004, [x - 0.02, 0.21, -0.088], FAR); }
    for (let i = 0; i < 12; i++) kit.box('lit', 0.03, 0.018, 0.006, [-0.42 + i * 0.076, 0.09, -0.083], { ...FAR, tint: i % 4 === 1 ? '#ff5a2a' : '#8a7a4a' });
  });
  kit.box('painted', 0.24, 0.42, 1, [0, -0.81, 1.3], { far: true, edge: 0.03, tint: '#1f2325' }); for (let i = 0; i < 10; i++) kit.box('lit', 0.04, 0.008, 0.03, [i % 2 ? 0.05 : -0.05, -0.388, 0.95 + i * 0.07], { ...FAR, tint: i % 3 ? '#3d6f9c' : '#a0762a' }); kit.box('painted', 0.3, 0.05, 0.6, [0, 0.82, 0.85], { far: true, edge: 0.01, tint: '#1f2325' });
  for (const s of [-1, 1]) {
    kit.within([s * 0.4, -0.42, 1.02], 0, () => {
      kit.box('rubber', 0.48, 0.12, 0.48, [0, -0.14, 0.06], { far: true, edge: 0.04, tint: '#33383b' }); kit.box('painted', 0.36, 0.28, 0.36, [0, -0.4, 0.05], { ...FAR, tint: DARK }); kit.box('rubber', 0.46, 0.72, 0.12, [0, -0.06, -0.22], { far: true, edge: 0.05, tint: '#33383b', turn: [-0.12, 0, 0] }); kit.box('rubber', 0.24, 0.18, 0.1, [0, 0.68, -0.27], { far: true, edge: 0.04, tint: '#33383b' });
      person(kit, { suit: '#33483f', helmet: s > 0 ? WHITE : '#b8432a', turn: s > 0 ? 0.1 : -0.8, reach: [[-0.16, 0.12, 0.42], [0.07, 0.1, 0.44]] });
      rod(kit, [0.06, -0.42, 0.42], [0.07, 0.16, 0.45], 0.016, BLACK);
    });
    kit.box('rubber', 0.6, 0.14, 0.45, [s * 0.4, -0.55, -1.45], { far: true, edge: 0.04, tint: '#5a3226' }); kit.box('rubber', 0.6, 0.6, 0.1, [s * 0.4, -0.4, -1.68], { far: true, edge: 0.04, tint: '#5a3226' });
  }
  // The man in the open door: his feet on the skid, one hand on the frame, the other on the arm of the winch
  kit.within([-0.82, -0.72, -0.35], -PI / 2, () => person(kit, { turn: [0.3, 0.2, 0], reach: [[-0.5, 0.62, 0.02], [0.14, 0.16, 0.32]], knees: [[-0.13, 0.04, 0.4], [0.15, 0.05, 0.4]], feet: [[-0.14, -0.68, 0.38], [0.16, -0.68, 0.36]] }));
  kit.put('painted', pipe([[-0.75, -0.3, -0.42], [-0.5, 0.2, -0.7], [-0.3, 0.9, -0.6]], 0.012, 5, 10), [0, 0, 0], { ...FAR, tint: YELLOW });
}
function outside(kit) {
  // Skids: runners that bend up, two bows, a step along each, shoes against wear
  for (const s of [-1, 1]) {
    const x = s * 1.16; kit.put('painted', pipe([[x, -1.62, -2.1], [x, -1.62, 0], [x, -1.62, 1.7], [x, -1.55, 2.05], [x, -1.32, 2.36]], 0.052, 10, 28), [0, 0, 0], { ...FAR, tint: DARK }); ball(kit, 'painted', 0.052, [x, -1.32, 2.36], DARK); ball(kit, 'painted', 0.052, [x, -1.62, -2.1], DARK);
    for (const z of [-1.7, -0.6, 0.5, 1.4]) kit.box('iron', 0.08, 0.02, 0.5, [x, -1.69, z], { ...FAR, tint: '#6b6f70' });
    kit.box('iron', 0.2, 0.025, 1.9, [s * 1.12, -1.44, 0.1], { far: true, edge: 0.006, tint: '#5e6466' }); for (let i = 0; i < 12; i++) kit.box('painted', 0.17, 0.006, 0.05, [s * 1.12, -1.414, -0.75 + i * 0.155], { ...FAR, tint: '#202425' });
    for (const z of [-1.12, 1.12]) { cyl(kit, 'iron', 0.075, 0.2, [x, -1.62, z], { lie: 'z', seg: 12, ...FAR, tint: STEEL }); rod(kit, [s * 1.12, -1.44, z * 0.7], [x, -1.6, z * 0.7], 0.022, STEEL); }
  }
  for (const z of [-1.12, 1.12]) { kit.put('painted', pipe([[-1.16, -1.6, z], [-1.02, -1.25, z], [-0.6, -1.06, z], [0.6, -1.06, z], [1.02, -1.25, z], [1.16, -1.6, z]], 0.046, 10, 30), [0, 0, 0], { ...FAR, tint: DARK }); for (const s of [-1, 1]) kit.box('iron', 0.12, 0.13, 0.16, [s * 0.5, -1.1, z], { far: true, edge: 0.02, tint: STEEL }); }
  // The winch over the open door
  rod(kit, [-0.62, 1.12, 0.1], [-1.36, 1.2, 0.02], 0.05, STEEL, 'iron'); rod(kit, [-0.8, 0.75, 0.1], [-1.2, 1.16, 0.04], 0.028, STEEL, 'iron'); cyl(kit, 'painted', 0.12, 0.36, [-1.38, 1.08, 0], { lie: 'z', seg: 18, ...FAR, tint: WHITE }); cyl(kit, 'iron', 0.13, 0.04, [-1.38, 1.08, 0.14], { lie: 'z', seg: 18, ...FAR, tint: DARK }); cyl(kit, 'iron', 0.13, 0.04, [-1.38, 1.08, -0.14], { lie: 'z', seg: 18, ...FAR, tint: DARK });
  rod(kit, [-1.44, 1, 0], [-1.44, 0.42, 0], 0.007, '#b9bdbc', 'iron'); cyl(kit, 'painted', 0.035, 0.1, [-1.44, 0.4, 0], { seg: 10, ...FAR, tint: YELLOW }); kit.put('iron', new THREE.TorusGeometry(0.05, 0.013, 6, 14, 4.6), [-1.44, 0.29, 0], { ...FAR, tint: STEEL });
  // Knives for wires above and below the nose, aerials, the camera in a ball
  kit.put('iron', new THREE.ConeGeometry(0.05, 0.42, 4), [0, 1.18, 1.05], { ...FAR, tint: BLACK, turn: [0.5, 0, 0] }); kit.put('iron', new THREE.ConeGeometry(0.05, 0.4, 4), [0, -1.15, 1.6], { ...FAR, tint: BLACK, turn: [2.6, 0, 0] });
  for (const [y, z, h] of [[0.82, -3.3, 0.36], [0.75, -4.5, 0.26]]) kit.box('painted', 0.02, h, 0.16, [0, y - 0.02, z], { ...FAR, tint: WHITE, turn: [-0.45, 0, 0] }); kit.box('painted', 0.02, 0.24, 0.14, [0, -1.24, -0.75], { ...FAR, tint: WHITE, turn: [0.35, 0, 0] }); kit.put('painted', new THREE.SphereGeometry(0.13, 16, 8, 0, 2 * PI, 0, PI / 2), [0, 0.76, -3.85], { ...FAR, tint: WHITE });
  kit.put('iron', pipe([[0.14, 0.62, -3.2], [0.32, 0.66, -3.3], [0.32, 0.62, -5.1], [0.14, 0.55, -5.2]], 0.01, 5, 14), [0, 0, 0], { ...FAR, tint: STEEL });
  rod(kit, [0.42, -0.84, 1.9], [0.42, -1.04, 1.9], 0.07, DARK); kit.put('painted', new THREE.TorusGeometry(0.19, 0.03, 8, 20, PI), [0.42, -1.2, 1.9], { ...FAR, tint: WHITE }); ball(kit, 'painted', 0.17, [0.42, -1.2, 1.9], '#30373a'); for (const [x, r] of [[-0.05, 0.06], [0.07, 0.04]]) { cyl(kit, 'sheen', r, 0.04, [0.42 + x, -1.21, 2.055], { lie: 'z', seg: 14, ...FAR, tint: '#20343f' }); }
  // Tail: wings with plates at their ends, the fin around its rotor, a bow that keeps it off the ground
  kit.box('painted', 2.6, 0.055, 0.46, [0, 0.5, -5.45], { far: true, edge: 0.024, tint: WHITE }); for (const s of [-1, 1]) { const g = new THREE.ExtrudeGeometry(new THREE.Shape([[-0.42, -0.3], [0.2, -0.3], [0.36, 0], [0.1, 0.42], [-0.3, 0.42]].map(p => new THREE.Vector2(...p))), { depth: 0.03, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1 }).rotateY(-PI / 2); kit.put('painted', g, [s * 1.3 + 0.015, 0.53, -5.5], { ...FAR, tint: RED }); kit.box('painted', 0.066, 0.05, 0.5, [s * 1.3, 0.62, -5.5], { ...FAR, tint: WHITE }); }
  const [DY, DZ] = DUCT, R = 0.52, form = new THREE.Shape(); form.moveTo(0.62, 0.23); form.bezierCurveTo(0.5, 0.42, 0.22, 0.62, 0.02, 0.76); form.lineTo(-0.72, 1.62); form.lineTo(-1.12, 1.62); form.lineTo(-0.72, 0.6); form.bezierCurveTo(-0.62, 0.3, -0.66, -0.2, -0.5, -0.46); form.bezierCurveTo(-0.3, -0.72, 0.3, -0.7, 0.5, -0.4); form.lineTo(0.62, -0.1); form.closePath();
  const hole = new THREE.Path(); hole.absarc(0, 0, R, 0, 2 * PI, true); form.holes.push(hole);
  const fin = new THREE.ExtrudeGeometry(form, { depth: 0.2, curveSegments: 20, bevelSize: 0.03, bevelThickness: 0.05, bevelSegments: 3 }).translate(0, 0, -0.1).toNonIndexed(), { position: p, uv } = fin.attributes;
  for (let i = 0; i < p.count; i++) uv.setXY(i, ...on('fin', max(0.01, min(0.99, 1 - (p.getX(i) + 1.16) / 1.85)), max(0.01, min(0.99, (1.66 - p.getY(i)) / 2.4))));
  kit.put('heli', fin.rotateY(-PI / 2), [0, DY, DZ], { ...FAR, uv: 'own' });
  kit.put('iron', new THREE.TorusGeometry(R - 0.005, 0.045, 10, 36).rotateY(PI / 2), [-0.13, DY, DZ], { ...FAR, tint: WHITE }); kit.put('iron', new THREE.TorusGeometry(R - 0.005, 0.045, 10, 36).rotateY(PI / 2), [0.13, DY, DZ], { ...FAR, tint: WHITE });
  for (let i = 0; i < 5; i++) { const a = i * 2 * PI / 5 + 0.3; rod(kit, [0.1, DY, DZ], [0.1, DY + sin(a) * R, DZ + cos(a) * R], 0.022, STEEL); } cyl(kit, 'painted', 0.1, 0.16, [0.08, DY, DZ], { lie: 'x', seg: 18, ...FAR, tint: DARK });
  rod(kit, [0, DY - 0.62, DZ], [0, DY - 0.86, DZ - 0.35], 0.022, STEEL); ball(kit, 'lit', 0.045, [0, DY + 1.64, DZ - 1.0], '#ffffff');
  for (const side of [-1, 1]) kit.put('heli', sheet(1, 1, (u, v) => ({ p: [side * 0.162, 1.24 - v * 0.115, DZ - 0.68 + (side < 0 ? u : 1 - u) * 0.54], n: new THREE.Vector3(side, 0, 0) }), (u, v) => on('reg', u, v)), [0, 0, 0], { ...FAR, uv: 'own' });
  // Under the rotor: the gearbox, plates that tilt, the mast
  cyl(kit, 'iron', 0.24, 0.12, [0, 1.62, -0.4], { r2: 0.19, seg: 20, ...FAR, tint: DARK }); cyl(kit, 'iron', 0.07, 0.62, [0, 1.9, -0.4], { seg: 16, ...FAR, tint: STEEL });
  for (const a of [0.5, 2.6, 4.7]) rod(kit, [sin(a) * 0.2, 1.6, -0.4 + cos(a) * 0.2], [sin(a) * 0.17, 1.83, -0.4 + cos(a) * 0.17], 0.016, STEEL);
  cyl(kit, 'iron', 0.2, 0.035, [0, 1.84, -0.4], { seg: 24, ...FAR, tint: '#5e6466' });
}
// Four blades with cuffs, dampers and rods, their tips yellow. Their middle is at 0
function rotor(kit) {
  cyl(kit, 'iron', 0.2, 0.03, [0, -0.29, 0], { seg: 24, ...FAR, tint: STEEL }); cyl(kit, 'iron', 0.15, 0.2, [0, 0, 0], { seg: 20, ...FAR, tint: DARK }); kit.put('painted', new THREE.SphereGeometry(0.15, 18, 8, 0, 2 * PI, 0, PI / 2), [0, 0.1, 0], { ...FAR, tint: RED, scale: [1, 0.7, 1] });
  for (let i = 0; i < 4; i++) kit.within([0, 0, 0], i * PI / 2 + 0.2, () => {
    kit.box('iron', 0.17, 0.09, 0.42, [0, -0.045, 0.28], { far: true, edge: 0.02, tint: STEEL }); for (const z of [0.36, 0.44]) cyl(kit, 'iron', 0.022, 0.13, [0, 0, z], { seg: 8, ...FAR, tint: '#b5babb' }); rod(kit, [0.16, -0.28, 0.1], [0.14, 0, 0.3], 0.014, '#b5babb'); rod(kit, [-0.12, 0.02, 0.12], [-0.12, 0.03, 0.5], 0.026, DARK);
    kit.within([0, 0, 0.45], [-0.05, 0, 0.1], () => { const blade = (z, long, w0, w1, tint) => { const g = new THREE.CylinderGeometry(1, 1, long, 10, 1).rotateX(PI / 2), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const w = (p.getZ(k) > 0 ? w1 : w0) / 2; p.setXY(k, p.getX(k) * w, p.getY(k) * 0.022); } g.computeVertexNormals(); kit.put('painted', g, [0, 0, z + long / 2], { ...FAR, tint }); };
      blade(0, 0.45, 0.13, 0.3, '#2c3133'); blade(0.45, 3.65, 0.3, 0.3, '#2c3133'); blade(4.1, 0.22, 0.3, 0.3, YELLOW); blade(4.32, 0.28, 0.3, 0.17, '#2c3133'); blade(4.6, 0.14, 0.17, 0.08, YELLOW); kit.box('iron', 0.05, 0.006, 0.7, [-0.165, 0, 3], { ...FAR, tint: STEEL }); });
  });
}
function tailRotor(kit) { cyl(kit, 'painted', 0.12, 0.14, [0, 0, 0], { lie: 'x', seg: 18, ...FAR, tint: DARK }); for (let i = 0; i < 10; i++) kit.within([0, 0, 0], [0, 0, 0], () => { const a = i * PI / 5; kit.box('painted', 0.02, 0.38, 0.085, [0, cos(a) * 0.3 - 0.19, sin(a) * 0.3], { ...FAR, tint: i % 5 ? '#c3c7c5' : RED, turn: [a, 0, 0] }); }); }
// The search light in its fork, it looks down (-y) as its beam does
function lamp(kit) {
  const r = [[0.1, 0.16], [0.17, 0.12], [0.2, 0], [0.21, -0.18], [0.185, -0.18], [0.16, -0.08]].map(p => new THREE.Vector2(...p)); kit.put('painted', new THREE.LatheGeometry(r.reverse(), 22), [0, 0, 0], { ...FAR, tint: DARK }); cyl(kit, 'painted', 0.1, 0.02, [0, 0.16, 0], { seg: 18, ...FAR, tint: DARK }); kit.put('flood', new THREE.CircleGeometry(0.17, 20).rotateX(PI / 2), [0, -0.1, 0], { ...FAR, uv: 'own' });
  for (let i = 0; i < 5; i++) kit.put('iron', new THREE.TorusGeometry(0.19 - abs(i - 2) * 0.004, 0.011, 5, 22).rotateX(PI / 2), [0, 0.07 - i * 0.045, 0], { ...FAR, tint: STEEL }); for (const s of [-1, 1]) cyl(kit, 'iron', 0.04, 0.05, [s * 0.225, 0, 0], { lie: 'x', seg: 10, ...FAR, tint: STEEL });
}
export async function createHelicopter(m, person) {
  const all = new THREE.Group(), OFF = 50;
  all.name = 'helicopter';   // so it is in the Objects view
  // Everything stands aside in one square of the kit, so each material is one mesh
  const part = async (at, ...draw) => { const o = new THREE.Group(), inner = new THREE.Group(), kit = createKit({ scene: inner, person }, m, null, { cell: 60 }); inner.position.set(-OFF, 0, -OFF); o.position.set(...at); kit.within([OFF, 0, OFF], 0, () => { for (const fn of draw) fn(kit); }); await kit.finish(); o.add(inner); all.add(o); return o; };
  const LAMP = [-0.3, -1.3, 1.75];
  await part([0, 0, 0], shell, cabin, outside, kit => { rod(kit, [-0.3, -0.94, 1.75], [-0.3, -1.02, 1.75], 0.09, DARK); kit.box('painted', 0.56, 0.04, 0.1, [-0.3, -1.05, 1.75], { ...FAR, tint: DARK }); for (const s of [-1, 1]) kit.box('painted', 0.03, 0.3, 0.09, [-0.3 + s * 0.265, -1.34, 1.75], { ...FAR, tint: DARK }); });
  const blades = await part([0, 2.13, -0.4], rotor), tail = await part([-0.02, ...DUCT], tailRotor), light = await part(LAMP, lamp);
  // Where the blades pass: a thin veil, darker near the hub
  const ring = new THREE.RingGeometry(0.5, 5.16, 56, 3).rotateX(-PI / 2), p = ring.attributes.position, veil = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) { const k = hypot(p.getX(i), p.getZ(i)) / 5.16; veil.set([0.05, 0.06, 0.07, k > 0.98 ? 0.05 : 0.2 - 0.12 * k], i * 4); } ring.setAttribute('color', new THREE.BufferAttribute(veil, 4));
  const whirl = new THREE.Mesh(ring, m.whirl); whirl.position.set(0, 2.2, -0.4);
  // The beam, brighter where it leaves the lamp, and a light on the back that blinks
  const LONG = 60, cone = new THREE.CylinderGeometry(0.18, 6.5, LONG, 36, 1, true).translate(0, -LONG / 2 - 0.12, 0), fade = new Float32Array(cone.attributes.position.count * 3); for (let i = 0; i < fade.length / 3; i++) { const k = 0.075 * max(0, 1 + (cone.attributes.position.getY(i) + 0.12) / LONG); fade.set([k * 0.85, k * 0.93, k], i * 3); }
  cone.setAttribute('color', new THREE.BufferAttribute(fade, 3)); light.add(new THREE.Mesh(cone, m.beam));
  const blink = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), m.warn), under = blink.clone(); blink.position.set(0, 1.62, -1.5); under.position.set(0, -1.06, -0.35);
  all.add(whirl, blink, under);
  return { all, update(t, dip, aside) { blades.rotation.y = t * 31; tail.rotation.x = t * 47; blink.visible = t % 1.1 < 0.14; under.visible = (t + 0.55) % 1.1 < 0.14; light.rotation.set(dip, 0, aside); } };
}
