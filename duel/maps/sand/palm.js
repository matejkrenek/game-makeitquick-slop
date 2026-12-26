// A date palm: palm(kit, rnd, { high, solid, far }). Its trunk is covered with what is left of old leaves, under the crown hang dates and dry leaves. far = a simple one for behind the walls
import * as THREE from 'three';
import { form, sweep } from '../../../arena/maps/shapes.js';
import { soft } from '../large/kit.js';

const { PI, cos, floor, max, min, sin } = Math, V = p => new THREE.Vector3(...p), mix = (a, b, k) => a + (b - a) * k;

// A leaf along x: a bent rib with narrow blades on both sides, each folded down at its tip. Its light comes from above, so it has no hard edges
function frond(rnd, long, rise, fall, { n, fine, dry = false }) {
  const pos = [], nor = [], col = [], twist = rnd.of(-0.25, 0.25), a = V([0, 0, 0]), b = V([0, 0, 0]), at = k => [long * k * (1 - 0.18 * k * fall), rise * sin(k * 1.9) - fall * long * 0.62 * k * k, twist * k * k * 0.6];
  const tri = (p, q, r, light) => { a.set(...q).sub(b.set(...p)); const m = a.cross(V(r).sub(b)).normalize(); if (m.y < 0) m.negate(); [p, q, r].forEach((v, i) => { pos.push(...v); nor.push(m.x * 0.6, m.y * 0.6 + 0.4, m.z * 0.6); col.push(...light[i]); }); };
  const green = k => dry ? [0.75 + 0.3 * k, 0.72 + 0.26 * k, 0.7 + 0.2 * k] : [0.62 + 0.6 * k, 0.74 + 0.36 * k, 0.6 + 0.2 * k];
  for (let i = 0; i < n; i++) {
    const k = 0.13 + 0.87 * (i + rnd.of(-0.2, 0.2)) / n, [u, v, w] = at(k), wide = (fine ? 0.026 : 0.085) / long * 2, [u2, v2, w2] = at(k + wide), leaf = (0.5 * sin(min(1, k * 1.2 + 0.12) * PI * 0.88) + 0.12) * (dry ? 0.75 : 1);
    for (const s of [-1, 1]) {
      if (fine && rnd() < (dry ? 0.3 : 0.04)) continue;   // torn away
      const l = leaf * rnd.of(0.85, 1.1), up = rnd.of(0.02, 0.2) - (dry ? 0.35 : 0), root = green(0.1), tip = green(rnd.of(0.6, 1));
      if (!fine) { tri([u, v, w], [u2, v2, w2], [u + l * 0.55, v - l * 0.3, w + s * l * 0.86], [root, root, tip]); continue; }
      const mid = [u + l * 0.3, v + l * up * 0.5, w + s * l * 0.52], mid2 = [mid[0] + 0.034, mid[1] - 0.012, mid[2] - s * 0.004], half = green(0.45);
      tri([u, v, w], [u2, v2, w2], mid2, [root, root, half]); tri([u, v, w], mid2, mid, [root, half, half]); tri(mid, mid2, [u + l * 0.62, v - l * rnd.of(0.12, 0.34), w + s * l * 0.88], [half, half, tip]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
  const m = fine ? 7 : 3, rib = sweep(Array.from({ length: m + 1 }, (_, i) => V(at(i / m))), [[-0.02, -0.006], [0.02, -0.006], [0, 0.018]], { size: i => 1 - 0.85 * i / m });
  return [g, rib];
}

export function palm(kit, rnd, { high = 6, solid = true, far = false } = {}) {
  const lean = rnd() * 2 * PI, out = high * rnd.of(0.06, 0.18), way = [cos(lean) * out, sin(lean) * out], o = far ? { far: true } : {}, bow = y => way.map(v => v * (max(0, y) / high) ** 2), a = rnd() * 9;
  const thick = y => (1.35 - 0.6 * y / high) * 0.15 + 0.09 * soft(0.45, 0, y) ** 2;
  // Old leaf stubs in rows: each stands out above and goes back under the next one, every other column is half a row higher, so they fit into each other like scales
  const seg = far ? 7 : 16, step = far ? high / 7 : 0.17, n = far ? 7 : Math.ceil(high / step) * 2;
  const trunk = form((u, v) => {
    const j = Math.round(v * n), i = Math.round(u * seg) % seg, lip = !far && j % 2, y = far ? v * high - 0.1 : min(high, max(-0.1, (floor(j / 2) + (lip ? 0.86 + 0.14 * sin(i * 5.3 + j * 2.1 + a) : 0) + (i % 2 ? 0.5 : 0)) * step - 0.1)), [x, z] = bow(y), t = i / seg * 2 * PI, r = j === n ? 0 : thick(y) * (far ? 1 : lip ? 1.15 + 0.04 * sin(i * 7 + j * 3 + a) : 0.95);
    return [x + sin(t) * r, y, z + cos(t) * r];
  }, seg, n, { shade: (u, v) => far ? 1 : Math.round(v * n) % 2 ? 1.12 : 0.55 }), { uv } = trunk.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.95, far ? uv.getY(i) * high : uv.getY(i) * n / 20);   // one stub is one ridge of the picture
  kit.put('trunk', trunk, [0, 0, 0], { ...o, uv: 'own', hit: far ? null : 'wood' });
  if (solid && !far) kit.solid(0.4, high, 0.4, [0, 0, 0], 'wood', { shot: false, cases: true });
  const top = [way[0], high - 0.12, way[1]], leaf = (name, long, rise, fall, turn, more, tint) => { const [g, rib] = frond(rnd, long, rise, fall, more); kit.put(name, g, top, { ...o, uv: 'own', turn, tint }); kit.put(name, rib, top, { ...o, turn, tint: name === 'leaf' ? '#c9c79a' : undefined }); };
  const greens = far ? 13 : 19;
  for (let i = 0; i < greens; i++) { const k = i / greens; leaf('leaf', rnd.of(1.9, 2.6), mix(1.15, 0.2, k) + rnd.of(-0.1, 0.1), mix(0.35, 1.15, k) + rnd.of(-0.08, 0.08), i * 2.4 + rnd() * 0.4, { n: far ? 12 : 30, fine: !far }, new THREE.Color().setScalar(rnd.of(0.85, 1.12))); }
  for (let i = 0; i < (far ? 4 : 7); i++) leaf('dry', rnd.of(1.1, 1.6), 0.05, 1.5, i * (far ? 1.6 : 0.95) + rnd(), { n: far ? 8 : 18, fine: !far, dry: true });
  if (far) return;
  // Stubs of leaves that were cut off, below the crown
  for (let i = 0; i < 20; i++) { const y = high - 0.75 + 0.6 * i / 20, t = i * 2.4, [x, z] = bow(y), r = thick(y) * 0.9; kit.put('trunk', new THREE.CylinderGeometry(0.028, 0.055, rnd.of(0.16, 0.26), 4).scale(1.3, 1, 0.55).translate(0, 0.09, 0), [x + sin(t) * r, y, z + cos(t) * r], { turn: [0.5 + 0.2 * rnd(), t, 0], tint: '#e8d2b0' }); }
  // Dates on orange stalks
  for (let i = 0; i < 3; i++) {
    const t = i * 2.1 + a, dx = sin(t), dz = cos(t), end = [top[0] + dx * 0.42, top[1] - 0.42, top[2] + dz * 0.42], ripe = rnd.pick(['#8d7f70', '#c9b27a', '#5c5048']);
    kit.put('fruit', sweep([[top[0] + dx * 0.1, top[1], top[2] + dz * 0.1], [top[0] + dx * 0.32, top[1] - 0.02, top[2] + dz * 0.32], end].map(V), [[-0.014, 0], [0.007, 0.012], [0.007, -0.012]]), [0, 0, 0], { tint: '#ffcf80' });
    for (let k = 0; k < 46; k++) { const d = rnd() * 0.42, w = 0.05 + 0.1 * sin(d / 0.42 * PI * 0.8), q = rnd() * 6.3; kit.put('fruit', new THREE.OctahedronGeometry(0.02, 0).scale(1, 1.5, 1), [end[0] + cos(q) * w, end[1] - d + 0.05, end[2] + sin(q) * w], { turn: q, tint: new THREE.Color(ripe).multiplyScalar(rnd.of(0.8, 1.3)) }); }
  }
}
