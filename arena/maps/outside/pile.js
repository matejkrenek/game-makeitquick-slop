// Shapes of the city outside of the hospital, see ../outside.js. All of them go into plain lists, merged as they come.
// Every corner has data for the shader, what it means is written there: tint = colour and kind, data = four numbers
import * as THREE from 'three';

const { max, round } = Math;

// How many windows are next to each other on a wall
export const columns = (long, one) => max(1, round(long / one));

export function createPile() {
  const at = [], normal = [], tint = [], data = [], index = [], c = new THREE.Color(), v = new THREE.Vector3(), n = new THREE.Vector3(), turned = new THREE.Matrix3();
  let frame = new THREE.Matrix4();
  const corner = (x, y, z, a, b, d, color, kind, q) => { at.push(x, y, z); normal.push(a, b, d); tint.push(color.r, color.g, color.b, kind); data.push(q[0] ?? 0, q[1] ?? 0, q[2] ?? 0, q[3] ?? 0); return at.length / 3 - 1; };
  const pile = {
    flat: false,   // true: boxes have no back, they stand at a wall
    get size() { return index.length / 3; },
    within(place, turn, fn) { const old = frame; frame = old.clone().multiply(new THREE.Matrix4().compose(v.set(...place).clone(), new THREE.Quaternion().setFromEuler(Array.isArray(turn) ? new THREE.Euler(...turn, 'YXZ') : new THREE.Euler(0, turn, 0)), new THREE.Vector3(1, 1, 1))); fn(); frame = old; },
    quad(points, color, kind = 0, datas = []) {   // four points against the clock, seen from outside
      c.set(color);
      const p = points.map(o => new THREE.Vector3(...o).applyMatrix4(frame));
      n.crossVectors(v.subVectors(p[1], p[0]), new THREE.Vector3().subVectors(p[2], p[0])).normalize();
      const o = at.length / 3;
      p.forEach((q, i) => corner(q.x, q.y, q.z, n.x, n.y, n.z, c, kind, datas[i] ?? datas[0] ?? []));
      index.push(o, o + 1, o + 2, o, o + 2, o + 3);
    },
    // A box, at = the middle of its bottom. walls = [number, style, m of a window with the wall around it] makes its sides walls with windows, a whole number of them on every side, see houses.js
    box(w, h, d, [x, y, z], color, { kind = 0, data = [], walls = null, top = color, small = 1, base = 0 } = {}) {   // small = how much of it is left at its top
      const a = w / 2, b = d / 2, k = a * small, q = b * small, y1 = y + h, sides = [[[-a, b], [a, b], [k, q], [-k, q], w], [[a, b], [a, -b], [k, -q], [k, q], d], [[a, -b], [-a, -b], [-k, -q], [k, -q], w], [[-a, -b], [-a, b], [-k, q], [-k, -q], d]];
      sides.forEach(([p0, p1, p2, p3, long], i) => {
        if (i === 2 && pile.flat) return;
        const points = [[x + p0[0], y, z + p0[1]], [x + p1[0], y, z + p1[1]], [x + p2[0], y1, z + p2[1]], [x + p3[0], y1, z + p3[1]]];
        if (walls) { const n = columns(long, walls[2]), one = long / n, u = i * 40 * one, more = [walls[0], walls[1] + (one - 1) / 4]; pile.quad(points, color, 1, [[u, base, ...more], [u + long, base, ...more], [u + long, base + h, ...more], [u, base + h, ...more]]); } else pile.quad(points, color, kind, [data]);
      });
      pile.quad([[x - k, y1, z + q], [x + k, y1, z + q], [x + k, y1, z - q], [x - k, y1, z - q]], top, kind === 3 ? 3 : 0, [data]);
    },
    // Any shape of three.js, `put` of a kit as far as bareTree() needs it. turn = [x, y, z]
    put(_, geo, place, { tint: color = '#fff', shine = 0, turn = null, kind = 0, each = null, tints = null } = {}) {   // each, tints = data and colours of every corner
      const P = geo.attributes.position, N = geo.attributes.normal, o = at.length / 3, m = frame.clone().multiply(new THREE.Matrix4().makeTranslation(...place));
      if (turn) m.multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...turn, 'YXZ')));
      turned.getNormalMatrix(m); c.set(color);
      for (let i = 0; i < P.count; i++) { if (tints) c.setRGB(...tints[i]); v.fromBufferAttribute(P, i).applyMatrix4(m); n.fromBufferAttribute(N, i).applyMatrix3(turned).normalize(); corner(v.x, v.y, v.z, n.x, n.y, n.z, c, kind, each ? each[i] : [shine]); }
      if (geo.index) for (const i of geo.index.array) index.push(o + i); else for (let i = 0; i < P.count; i++) index.push(o + i);
    },
    // Something round that stands, from r at its bottom to top
    round(r, h, place, color, { top = r, seg = 8, shine = 0 } = {}) { pile.put('', new THREE.CylinderGeometry(top, r, h, seg), [place[0], place[1] + h / 2, place[2]], { tint: color, shine }); },
    // Everything put here since `from` (a `corners` of before) gives its own light: light(x, y, z, normal) = how much of it falls on a corner, [r, g, b]
    get corners() { return at.length / 3; },
    glow(from, light, more = [1]) {
      for (let i = from; i < at.length / 3; i++) { if (tint[i * 4 + 3] === 3) continue; const k = light(at[i * 3], at[i * 3 + 1], at[i * 3 + 2], normal.slice(i * 3, i * 3 + 3)); for (let j = 0; j < 3; j++) tint[i * 4 + j] *= k[j]; tint[i * 4 + 3] = 3; for (let j = 0; j < 4; j++) data[i * 4 + j] = more[j] ?? 0; }
    },
    shape() {
      const g = new THREE.BufferGeometry();
      for (const [name, list, n] of [['position', at, 3], ['normal', normal, 3], ['tint', tint, 4], ['data', data, 4]]) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(list), n));
      g.setIndex(new THREE.BufferAttribute(at.length / 3 > 65535 ? new Uint32Array(index) : new Uint16Array(index), 1));
      g.computeBoundingSphere(); g.computeBoundingBox();
      return g;
    }
  };
  return pile;
}
export function createGlows() {
  const at = [], tint = [], data = [], corners = [], index = [], c = new THREE.Color();
  return {
    // half = [width, height]
    add(kind, [x, y, z], half, color, { phase = 0, blinks = 0, power = 1 } = {}) {
      const [w, h] = Array.isArray(half) ? half : [half, half], n = at.length / 3;
      c.set(color).multiplyScalar(power);
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { at.push(x, y, z); tint.push(c.r, c.g, c.b); data.push(kind, w, phase, blinks); corners.push(a, b, h); }
      index.push(n, n + 1, n + 2, n, n + 2, n + 3);
    },
    shape() {
      const g = new THREE.BufferGeometry();
      for (const [name, list, n] of [['position', at, 3], ['tint', tint, 3], ['data', data, 4], ['corner', corners, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
      g.setIndex(index); g.computeBoundingSphere();
      return g;
    }
  };
}
