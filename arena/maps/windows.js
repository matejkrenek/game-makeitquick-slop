// Windows of the hospital: two wings of painted steel with old glass, which breaks when it is shot, bars outside of them, some with a blind or a curtain. And what is left of those they climb through.
// Both are drawn around the middle of the sill, +z goes into the room. What stops people is in hospital.js
import * as THREE from 'three';
import { canvasTexture, dice } from '../../duel/maps/large/kit.js';
import { mark } from './hospital-surfaces.js';
import { T } from './plan.js';
import { pipe } from './things.js';

const { PI, sin, cos, min, max } = Math, PAINT = '#7d857e', IRON = '#3f4543';
let made = null;
export function windowMaterials() {
  if (made) return made;
  // Dirt of many years: thick in the corners, wiped and rained elsewhere. A picture of one square metre
  const dirt = canvasTexture(512, 512, (g, n) => {
    const rnd = dice(808);
    g.fillStyle = 'rgba(128,140,132,0.10)'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 90; i++) { const x = rnd() * n, y = rnd() * n, r = rnd.of(20, 90), s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, `rgba(${rnd() < 0.5 ? '96,92,74' : '140,150,146'},0.10)`); s.addColorStop(1, 'rgba(120,120,110,0)'); g.fillStyle = s; for (const a of [-n, 0, n]) for (const b of [-n, 0, n]) { g.save(); g.translate(a, b); g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore(); } }
    for (let i = 0; i < 70; i++) { const x = rnd() * n, y = rnd() * n, l = rnd.of(30, 210); g.fillStyle = `rgba(158,164,154,${rnd.of(0.04, 0.16)})`; g.fillRect(x, y, rnd.of(1, 3), l); g.fillRect(x, y - n, 2, l); }
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(170,176,166,${rnd.of(0.05, 0.3)})`; g.beginPath(); g.arc(rnd() * n, rnd() * n, rnd.of(0.5, 1.8), 0, 7); g.fill(); }
  });
  dirt.wrapS = dirt.wrapT = THREE.RepeatWrapping;
  const clear = o => new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, roughness: 0.12, ...o });
  return made = { pane: clear({ map: dirt, envMapIntensity: 0.7 }), shard: clear({ color: '#a9c4bc', forceSinglePass: false, opacity: 0.34, roughness: 0.06, envMapIntensity: 1.4 }) };
}

// A flat piece of glass with sharp corners
function shard(kit, points, z, turn = 0) { const s = new THREE.ShapeGeometry(new THREE.Shape(points.map(p => new THREE.Vector2(...p)))); kit.put('shard', s, [0, 0, z], { turn, uv: 'own' }); }
// Pieces that stayed in an edge from [x0, y0] to [x1, y1], pointing by [nx, ny]
function teeth(kit, rnd, [x0, y0], [x1, y1], [nx, ny], z, most = 0.2) {
  for (let k = 0; k < 1;) { const w = rnd.of(0.07, 0.22), q = min(1, k + w), l = rnd() < 0.25 ? 0.015 : rnd.of(0.03, most), m = k + (q - k) * rnd.of(0.2, 0.8), at = v => [x0 + (x1 - x0) * v, y0 + (y1 - y0) * v], [a, b] = at(m); shard(kit, [at(k), at(q), [a + nx * l, b + ny * l]], z); k = q; }
}
// Bars in the outer half of the wall, held by two flat irons
function bars(kit, w, h, skip = () => false) {
  const z = -T / 2 + 0.035, o = { tint: IRON, edge: 0, hit: 'metal' };
  for (let u = -w / 2 + 0.17; u < w / 2 - 0.08; u += 0.2) if (!skip(u)) kit.box('steel', 0.017, h, 0.017, [u, 0, z], o);
  for (const y of [0.3, h - 0.32]) kit.box('steel', w, 0.032, 0.012, [0, y, z + 0.012], o);
}

export function wholeWindow(kit, hole, rnd) {
  const w = hole.w - 0.16, h = hole.y1 - hole.y0 - 0.08, z = 0.015, wing = w / 2, rail = 0.048, split = 1.0, paint = { tint: PAINT, edge: 0.004, hit: 'metal' };
  bars(kit, hole.w, hole.y1 - hole.y0);
  kit.box('steel', 0.07, h, 0.07, [0, 0, z], paint);
  for (const s of [-1, 1]) {
    const x = s * wing / 2;
    for (const u of [-1, 1]) kit.box('steel', rail, h, 0.045, [x + u * (wing / 2 - rail / 2), 0, z], paint);
    for (const y of [0, split - rail / 2, h - rail]) kit.box('steel', wing, rail, 0.044, [x, y, z], paint);
    for (const [y0, y1] of [[rail, split - rail / 2], [split + rail / 2, h - rail]]) {
      const a = wing - 2 * rail, b = y1 - y0, luck = rnd();
      if (luck < 0.09) { const l = x - a / 2, r = x + a / 2; teeth(kit, rnd, [l, y0], [r, y0], [0, 1], z); teeth(kit, rnd, [l, y1], [l, y0], [1, 0], z, 0.12); teeth(kit, rnd, [r, y0], [r, y1], [-1, 0], z, 0.12); teeth(kit, rnd, [r, y1], [l, y1], [0, -1], z); }   // broken long ago
      else kit.pane('pane', a, b, 0.006, [x, y0, z]);
    }
  }
  // Handles in the middle and a sill inside
  kit.box('steel', 0.024, 0.15, 0.02, [0.012, 0.62, z + 0.05], { tint: '#a9aca4', edge: 0.004 }); kit.box('steel', 0.02, 0.02, 0.05, [0.012, 0.69, z + 0.03], { tint: '#a9aca4', edge: 0 });
  kit.box('trim', hole.w + 0.12, 0.03, 0.2, [0, 0, T / 2 + 0.03], { tint: '#5d615a', edge: 0.006 });
  const luck = rnd();
  if (luck < 0.4) blind(kit, w, h, rnd); else if (luck < 0.6) curtain(kit, w, h, rnd);
}
// A blind that was let down to somewhere, one of its ends hangs
function blind(kit, w, h, rnd) {
  const z = T / 2 + 0.05, n = Math.floor(rnd.of(7, 19)), lean = rnd() < 0.5 ? rnd.of(-0.16, 0.16) : 0;
  kit.box('trim', w + 0.16, 0.05, 0.06, [0, h + 0.02, z], { tint: '#a3a498', edge: 0.004 });
  for (let i = 0; i < n; i++) { const k = i / n, bent = rnd() < 0.08 ? rnd.of(-0.1, 0.1) : 0; kit.put('trim', new THREE.BoxGeometry(w + 0.06, 0.0025, 0.05), [0, h - 0.02 - i * 0.045, z], { turn: [0.62 + rnd.of(-0.06, 0.06), 0, lean * k * k + bent], tint: i % 5 ? '#8f9085' : '#83847a' }); }
  for (const s of [-1, 1]) kit.box('trim', 0.004, n * 0.045, 0.004, [s * w * 0.33, h - n * 0.045, z], { tint: '#b5b5a8', edge: 0 });
}
// What is left of a curtain at one side
function curtain(kit, w, h, rnd) {
  const s = rnd.pick([-1, 1]), long = h + rnd.of(0.1, 0.5), wide = rnd.of(0.35, 0.7), g = new THREE.PlaneGeometry(wide, long, 28, 6), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), k = 0.5 - y / long; P.setZ(i, 0.028 * sin(x / wide * 34) * (0.6 + 0.6 * k) + 0.01 * sin(x * 60 + 2)); P.setX(i, x * (1 - 0.18 * k * k)); if (k > 0.98) P.setY(i, y + 0.12 * Math.abs(sin(x * 23)) + 0.05 * sin(x * 71)); }
  g.computeVertexNormals();
  kit.put('cloth', g, [s * (w / 2 - wide / 2 + 0.06), h + 0.05 - long / 2, T / 2 + 0.08], { tint: rnd.pick(['#6f7f78', '#8b8370', '#6d7684']) });
  kit.put('steel', new THREE.CylinderGeometry(0.011, 0.011, w + 0.3, 8).rotateZ(PI / 2), [0, h + 0.06, T / 2 + 0.08], { tint: '#9a9d95' });
}

// They come in here: bars bent apart, one wing torn off, teeth of glass, blood on the sill
export function brokenWindow(kit, hole, rnd) {
  const { w } = hole, h = hole.y1 - hole.y0, o = { tint: IRON, hit: 'metal' }, z = -T / 2 + 0.035;
  const bent = (u, y0, y1, out, long = 1) => kit.put('steel', pipe([[u, y0, z], [u * 1.02, y0 + (y1 - y0) * 0.45, z + out * 0.3], [u * 1.12, y0 + (y1 - y0) * long, z + out]], 0.009, 6), [0, 0, 0], o);
  for (const s of [-1, 1]) for (const u of [0.72, 0.56, 0.38]) { bent(s * u, h, h - 0.5 + 0.3 * u, 0.1 + 0.16 * (1 - u) * 2); bent(s * u, 0, 0.2 + 0.24 * u, -0.06 - 0.14 * (1 - u) * 2); }
  kit.box('steel', w, 0.032, 0.012, [0, h - 0.14, z + 0.012], { ...o, edge: 0 });
  const x = w / 2 - 0.1, paint = { tint: PAINT, edge: 0.004, hit: 'metal' };
  // The frame that is left, with teeth in it
  for (const s of [-1, 1]) { kit.box('steel', 0.045, h - 0.08, 0.045, [s * x, 0, 0.015], paint); teeth(kit, rnd, s < 0 ? [-x + 0.02, h - 0.1] : [x - 0.02, 0.05], s < 0 ? [-x + 0.02, 0.05] : [x - 0.02, h - 0.1], [-s, 0], 0.015, 0.15); }
  kit.box('steel', 2 * x, 0.045, 0.045, [0, h - 0.125, 0.015], paint); kit.box('steel', 2 * x, 0.04, 0.045, [0, 0, 0.015], paint);
  teeth(kit, rnd, [x, h - 0.125], [-x, h - 0.125], [0, -1], 0.015, 0.26); teeth(kit, rnd, [-x, 0.04], [x, 0.04], [0, 1], 0.015, 0.1);
  // The other wing swings into the room
  kit.within([-x, 0, 0.05], -1.95, () => { const a = 0.7; for (const u of [0.024, a - 0.024]) kit.box('steel', 0.045, h - 0.14, 0.04, [u, 0.02, 0], paint); for (const y of [0.02, 0.96, h - 0.165]) kit.box('steel', a, 0.045, 0.04, [a / 2, y, 0], paint); teeth(kit, rnd, [0.05, 0.065], [a - 0.05, 0.065], [0, 1], 0, 0.3); teeth(kit, rnd, [a - 0.05, 0.96], [0.05, 0.96], [0, -1], 0, 0.2); teeth(kit, rnd, [0.05, 1.005], [a - 0.05, 1.005], [0, 1], 0, 0.24); });
  kit.box('trim', w + 0.12, 0.03, 0.2, [0, 0, T / 2 + 0.03], { tint: '#5d615a', edge: 0.006 });
  kit.put('blood', mark(new THREE.PlaneGeometry(1.1, 0.3).rotateX(-PI / 2), 'wiped'), [0.12, 0.034, T / 2 - 0.02], { uv: 'own' }); kit.put('blood', mark(new THREE.PlaneGeometry(0.75, 0.75), 'splash'), [-0.3, -0.36, T / 2 + 0.02], { uv: 'own' });
  for (let i = 0; i < 26; i++) { const s = rnd.of(0.02, 0.075), g = new THREE.CircleGeometry(s, 3 + i % 3).rotateX(-PI / 2); kit.put('shard', g, [rnd.of(-0.9, 0.9), -hole.y0 + 0.012, T / 2 + 0.1 + rnd() ** 1.6 * 1.1], { turn: rnd() * 6, uv: 'own' }); }   // on the floor
}
