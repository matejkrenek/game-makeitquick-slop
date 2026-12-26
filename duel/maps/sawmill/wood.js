// The wood around the Sawmill: ground that rises behind the fence into hills, trees on it, the road that leaves through both gates, and behind it all rows of trees that are only pictures
import * as THREE from 'three';
import { clamp, dice, layer, many, soft } from '../large/kit.js';
import { tree } from '../large/trees.js';
import { BEECH, BEHIND, GRASS, LEAVES, MAPLE, SPRUCE, onto } from './pictures.js';

const { PI, sin, cos, abs, min, max, hypot, floor } = Math;
const FAR = 92, [WIDE, HIGH] = BEHIND;   // where the last row stands, m
export const LOOKS = {   // kinds of trees
  birch: { names: { bark: 'birch', leaves: 'leaf' }, part: BEECH, tints: ['#eee6d2', '#dccfae', '#c3c98e'] },
  maple: { names: { bark: 'bark', leaves: 'leaf' }, part: MAPLE, tints: ['#ffffff', '#ffd9c4', '#e6bfa6'] },
  beech: { names: { bark: 'bark', leaves: 'leaf' }, part: BEECH, tints: ['#dcb98a', '#cfa070', '#e8d49c'] },
  spruce: { names: { bark: 'bark', leaves: 'leaf' }, part: SPRUCE, tints: ['#ffffff', '#dfe8dc', '#cbd8c8'], kind: 'spruce' }
};
// The middle of the road outside of the gates, z for a place on x
const bend = (x, X) => Math.sign(x) * 0.013 * max(0, abs(x) - X - 4) ** 2;

export function createWood({ X, Z }) {
  const wave = (x, z) => 0.5 + 0.25 * sin(x * 0.071 + 1.3 * sin(z * 0.043)) + 0.25 * sin(z * 0.083 + 1.7 * sin(x * 0.037 + 2)), road = (x, z) => abs(z - bend(x, X));
  // How high the ground is outside: flat along the road, elsewhere up into hills
  const height = (x, z) => { const d = hypot(max(0, abs(x) - X - 1), max(0, abs(z) - Z - 1)); return (soft(0, 46, d) * 11 + soft(0, 9, d) * 0.9) * (0.45 + 0.8 * wave(x, z)) * (abs(x) > X ? soft(3, 15, road(x, z)) : 1); };
  return { height, road,
    ground(scene, m) {
      const n = 60, size = 2 * (FAR + 12), pos = [], uv = [], col = [], index = [], at = i => (i / n - 0.5) * size;
      for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = at(i), z = at(j); pos.push(x, height(x, z) - (abs(x) < X && abs(z) < Z ? 0.3 : 0.02), z); uv.push(x, z); const k = 0.62 + 0.3 * wave(x * 3, z * 3); col.push(k, k, k * 0.95, 1); }
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { if (max(abs(at(i)), abs(at(i + 1))) < X - 2 && max(abs(at(j)), abs(at(j + 1))) < Z - 2) continue; const a = j * (n + 1) + i; index.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(index); g.computeVertexNormals();
      const o = new THREE.Mesh(g, m.floor);
      o.receiveShadow = true; o.matrixAutoUpdate = false; o.raycast = () => {};
      scene.add(o);
      for (const s of [-1, 1]) { const [a, b] = [s * X, s * (X + 44)].sort((p, q) => p - q); scene.add(layer(m.gravel, [a, -30, b, 30], (x, z) => 1.15 - soft(1.7, 3.6, road(x, z)), 0.04, 1)); }
    },
    // Trees behind the fence, near ones with shadows, those behind them simpler
    async trees(kit, rest, seed = 77) {
      const rnd = dice(seed), rows = [[3.6, 62, false], [7.5, 64, true], [14, 62, true], [23, 58, true]];
      for (const [row, [d, count, far]] of rows.entries()) for (let i = 0; i < count; i++) {
        const a = (i + rnd.of(0.1, 0.9)) / count * 2 * PI, out = d + rnd.of(row ? -1 : -0.3, row ? 3 : 1.4), k = 1 / max(abs(cos(a)) / (X + out), abs(sin(a)) / (Z + out)), x = cos(a) * k, z = sin(a) * k;
        if (road(x, z) < (row ? 6 : 4.6) && abs(x) > X) continue;
        const leafy = rnd() < 0.36, kind = leafy ? rnd.pick(['birch', 'maple', 'beech', 'birch']) : 'spruce', look = LOOKS[kind], last = row > 1;
        kit.within([x, height(x, z) - 0.15, z], rnd() * 6, () => leafy
          ? tree(kit, { ...look, high: rnd.of(8, 12.5), thick: kind === 'birch' ? 0.13 : 0.19, from: 0.24, wide: rnd.of(2.2, 3.1), n: [120, 70, 44, 34][row], size: [1.45, 1.75, 2.1, 2.4][row], seed: 90 + i + row * 100, boughs: last ? 0 : 3, far })
          : tree(kit, { ...look, high: rnd.of(12, 18.5), thick: 0.22, from: row ? 0.06 : 0.17, wide: rnd.of(2.3, 3.2), n: [92, 66, 46, 36][row], seed: 90 + i + row * 100, far }));
        if (!(i % 6)) await rest();
      }
    },
    // Rows of trees that are a picture, each one higher and paler than the one before
    behind(scene, m) {
      for (const [i, [out, up, scale]] of [[34, 3, 0.95], [48, 8, 1.05], [62, 14, 1.2]].entries()) {
        const seg = 72, pos = [], uv = [], col = [], index = [], rx = X + out, rz = Z + out;
        let along = i * 0.37 * WIDE, px = rx, pz = 0;
        for (let k = 0; k <= seg; k++) {
          const a = k / seg * 2 * PI, x = cos(a) * rx, z = sin(a) * rz, y = up + 3.5 * wave(x, z) * (1 + i * 0.5) - 2.5;
          along += hypot(x - px, z - pz); px = x; pz = z;
          for (const s of [0, 1]) { pos.push(x, y + s * HIGH * scale, z); uv.push(along / WIDE / scale, s); const k = s ? 1 : 0.55; col.push(k, k, k); }
          if (k < seg) { const q = k * 2; index.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
        }
        // It ends where it begins
        const first = uv[0], long = uv[uv.length - 2] - first, whole = Math.round(long);
        for (let k = 0; k < uv.length; k += 2) uv[k] = first + (uv[k] - first) * whole / long;
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(index);
        const o = new THREE.Mesh(g, m.behind);
        o.matrixAutoUpdate = false; o.raycast = () => {};
        scene.add(o);
      }
    },
    // free(x, z) = nothing stands there, dense(x, z) = 0 to 1 how much grows there, under = [[x, z], ...] trees whose leaves have fallen
    grass(scene, m, { free, dense, under }) {
      const rnd = dice(41), spots = [], fallen = [];
      for (let i = 0; i < 16000 && spots.length < 5200; i++) { const x = rnd.of(-X, X), z = rnd.of(-Z, Z); if (rnd() < dense(x, z) && free(x, z)) spots.push([x, z, rnd()]); }
      many(scene, tuft(), m.blade, spots.length, (o, i) => { const [x, z, k] = spots[i]; o.position.set(x, -0.01, z); o.rotation.y = i * 2.4; const wide = 0.75 + 0.5 * k; o.scale.set(wide, 0.45 + 0.75 * k * k + 0.3 * dense(x, z), wide); }, { color: i => ['#cfd6b4', '#b9b48c', '#a9bd8c', '#d2c08e'][i % 4] });
      for (const [x, z] of under) for (let k = 0; k < 150; k++) { const a = rnd() * 2 * PI, r = 4.2 * Math.sqrt(rnd()); fallen.push([clamp((x + cos(a) * r + X) / (2 * X)) * 2 * X - X, clamp((z + sin(a) * r + Z) / (2 * Z)) * 2 * Z - Z]); }
      for (let q = 0; q < 4; q++) many(scene, onto(curled(), LEAVES[[1, 2, 5, 7][q]]), m.fallen, floor(fallen.length / 4), (o, i) => { const [x, z] = fallen[i * 4 + q]; o.position.set(x, 0.016 + (i % 5) * 0.004, z); o.rotation.set((i * 0.37 % 1 - 0.5) * 0.7, i * 2.4, 0); o.scale.setScalar(0.75 + (i % 7) * 0.1); }, { color: i => ['#ffffff', '#e8cfae', '#c9a27c'][i % 3] });
    }
  };
}
function tuft() {
  const pos = [], uv = [], nor = [], n = 3, w = 0.62, h = 0.3;
  for (let i = 0; i < n; i++) { const a = i * PI / n + 0.3, x = cos(a) * w / 2, z = sin(a) * w / 2, u = i / n * 0.5, q = [[-x, 0, -z, u, 0], [x, 0, z, u + 0.5, 0], [x * 1.1, h, z * 1.1, u + 0.5, 1], [-x * 1.1, h, -z * 1.1, u, 1]]; for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(...q[k].slice(0, 3)); uv.push(...q[k].slice(3)); nor.push(0, 1, 0); } }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return onto(g, GRASS);
}
function curled() {
  const g = new THREE.PlaneGeometry(0.13, 0.13, 2, 2).rotateX(-PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 0.065, z = p.getZ(i) / 0.065; p.setY(i, 0.014 * z * z + 0.01 * x * x); }
  g.computeVertexNormals();
  return g;
}
