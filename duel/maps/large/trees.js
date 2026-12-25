// Trees of the large maps: a trunk that is not quite straight, a few boughs and a crown of cards with a picture of leaves on them. Lit as one round thing, not as cards
import * as THREE from 'three';
import { canvasTexture, dice, evenly } from './kit.js';

const { PI, sin, cos, sqrt } = Math;

// Pictures of twigs, white leaves that take the colour of a vertex. 'leaf' = a broad one, 'pine' = needles
export function twigs(kind) {
  const map = canvasTexture(512, 512, (g, n) => {
    const rnd = dice(kind === 'pine' ? 21 : 9);
    g.lineCap = 'round';
    const shoot = (x, y, a, long, deep) => {
      const u = x + cos(a) * long, v = y + sin(a) * long;
      g.strokeStyle = '#6a5540'; g.lineWidth = 2 + deep * 2.4; g.beginPath(); g.moveTo(x, y); g.lineTo(u, v); g.stroke();
      if (kind === 'pine') {
        for (let d = 0; d < long; d += 2.2) for (const s of [-1, 1]) {
          const b = a + s * rnd.of(0.4, 1), l = rnd.of(20, 34), k = rnd.of(150, 255);
          g.strokeStyle = `rgb(${k * 0.9 | 0},${k | 0},${k * 0.88 | 0})`; g.lineWidth = rnd.of(2, 3.2);
          g.beginPath(); g.moveTo(x + cos(a) * d, y + sin(a) * d); g.lineTo(x + cos(a) * d + cos(b) * l, y + sin(a) * d + sin(b) * l); g.stroke();
        }
      } else for (let d = long * 0.2; d < long; d += 11) for (const s of [-1, 1]) {
        const b = a + s * rnd.of(0.5, 1.5), l = rnd.of(26, 42), k = rnd.of(150, 255), px = x + cos(a) * d, py = y + sin(a) * d;
        g.save(); g.translate(px, py); g.rotate(b); g.fillStyle = `rgb(${k | 0},${k * rnd.of(0.88, 1) | 0},${k * 0.9 | 0})`;
        g.beginPath(); g.moveTo(4, 0); g.quadraticCurveTo(l * 0.45, -l * 0.42, l, 0); g.quadraticCurveTo(l * 0.45, l * 0.42, 4, 0); g.fill();
        g.strokeStyle = 'rgba(90,70,50,0.5)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, 0); g.lineTo(l * 0.9, 0); g.stroke(); g.restore();
      }
      if (deep) for (let i = 1; i <= 4; i++) shoot(x + cos(a) * long * i / 4.6, y + sin(a) * long * i / 4.6, a + (i % 2 ? 1 : -1) * rnd.of(0.5, 0.95), long * rnd.of(0.42, 0.6), deep - 1);
    };
    shoot(n / 2, n * 0.98, -PI / 2, n * 0.56, 2);
  });
  return evenly(new THREE.MeshStandardMaterial({ map, vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.8, envMapIntensity: 0.9 }));
}

const card = new THREE.PlaneGeometry(1, 1, 1, 1).toNonIndexed();
// names = materials { bark, leaves }. high = m, thick = radius at the ground, from = share of the height where the crown begins, wide = its radius, n = cards in it, tints = colours of leaves, kind 'broad' or 'pine', hit = what bullets know its trunk as, without it they fly through
export function tree(kit, { names, high, thick = 0.16, from = 0.35, wide = 2, n = 120, size = 1.1, tints, seed = 1, kind = 'broad', boughs = 5, bark = '#fff', far = false, hit = null }) {
  const rnd = dice(seed * 7919 + 3), lean = rnd() * 2 * PI, bend = high * rnd.of(0.01, 0.035), way = k => [cos(lean) * bend * sin(k * 3), high * k, sin(lean) * bend * sin(k * 3)];
  const tube = (points, r0, r1, seg) => {
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), 8, 1, seg), p = g.attributes.position, uv = g.attributes.uv, curve = g.parameters.path, c = new THREE.Vector3();
    for (let i = 0; i <= 8; i++) { curve.getPointAt(i / 8, c); const r = r0 + (r1 - r0) * i / 8, flare = i ? 1 : 1.35; for (let j = 0; j <= seg; j++) { const k = i * (seg + 1) + j; p.setXYZ(k, c.x + (p.getX(k) - c.x) * r * flare, c.y + (p.getY(k) - c.y) * r, c.z + (p.getZ(k) - c.z) * r * flare); uv.setXY(k, uv.getY(k) * 2 * PI * r0, uv.getX(k) * curve.getLength()); } }
    return g;
  };
  kit.put(names.bark, tube([[0, -0.1, 0], way(0.35), way(0.7), way(0.98)], thick, thick * 0.18, far ? 6 : 9), [0, 0, 0], { uv: 'own', tint: bark, far, hit });
  const middle = (from + 1) / 2 * high, tall = (1 - from) / 2 * high, normal = new THREE.Vector3(), put = (x, y, z, s, turn, tint, out) => {
    const g = card.clone().translate(0, 0.42, 0), m = g.attributes.normal;
    g.scale(s, s, s).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...turn, 'YXZ')));
    normal.set(x, (y - middle) * wide / tall * 0.8 + wide * 0.45, z).normalize();
    for (let i = 0; i < m.count; i++) m.setXYZ(i, normal.x, normal.y, normal.z);
    const c = new THREE.Color(tint).multiplyScalar(0.5 + 0.6 * out);
    kit.put(names.leaves, g, [x, y, z], { uv: 'own', tint: c, far });
  };
  if (kind === 'pine') {
    // Flat boughs around the trunk, shorter to the top
    for (let i = 0; i < n; i++) {
      const k = i / n, y = (from + (1 - from) * (1 - (1 - k) ** 1.15)) * high, r = wide * (1 - k) ** 0.8 * rnd.of(0.7, 1.05) + 0.25, a = i * 2.39996 + rnd.of(-0.3, 0.3), s = r * 1.3;
      put(cos(a) * r * 0.12, y, -sin(a) * r * 0.12, s, [-PI / 2 + rnd.of(-0.05, 0.62), a - PI / 2, 0], rnd.pick(tints), rnd.of(0.55, 1));
    }
    return;
  }
  const ends = [];
  for (let i = 0; i < boughs; i++) { const a = i * 2.4 + rnd(), k = from + (0.75 - from) * i / boughs, at = way(k), l = wide * rnd.of(0.5, 0.8), end = [at[0] + cos(a) * l, at[1] + l * rnd.of(0.6, 1), at[2] + sin(a) * l]; ends.push(end); kit.put(names.bark, tube([at, [(at[0] + end[0]) / 2, (at[1] + end[1]) / 2 - 0.1, (at[2] + end[2]) / 2], end], thick * 0.4, thick * 0.1, 5), [0, 0, 0], { uv: 'own', tint: bark, far }); }
  for (let i = 0; i < n; i++) {
    const v = rnd.of(-1, 1), a = rnd() * 2 * PI, out = rnd() ** 0.45, q = sqrt(1 - v * v) * out, x = cos(a) * q * wide, z = sin(a) * q * wide, y = middle + v * out * tall;
    put(x, y, z, size * rnd.of(0.7, 1.25), [rnd.of(-1.9, -0.3), Math.atan2(x, z) + rnd.of(-0.7, 0.7), rnd.of(-0.4, 0.4)], rnd.pick(tints), out);
  }
}
