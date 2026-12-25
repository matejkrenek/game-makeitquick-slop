// What more of the maps of the zombie mode use: dark rooms from which they come, lamps that warn of them, and a few things. Everything goes into a kit of duel/maps/large/kit.js
import * as THREE from 'three';
import { outlineForm } from 'engine';
import { upright } from '../../duel/maps/large/kit.js';

const { PI, sin, cos, max, min, hypot } = Math;

// ---- Where they come from ----
// A gate of kind 'door' is a hole in the outer wall with a room behind it that is wider than the hole. They begin beside the hole, so nobody sees them appear.
// { at: [x, z] the middle of the hole on the line of the wall, turn: where the room lies: 0 = north of it (-z), PI / 2 = west, PI = south, -PI / 2 = east, side: 1 or -1 = on which side of the hole they begin }
export const ROOM = { wide: 4.8, deep: 2.8, high: 2.7 };
const turned2 = ([x, z], t) => [x * cos(t) + z * sin(t), -x * sin(t) + z * cos(t)], tidy = v => Math.round(v * 1000) / 1000 + 0;
export function doorGate({ at, turn, side = 1 }) {
  const [x, z] = turned2([-side * 1.6, -ROOM.deep / 2 - 0.25], turn), [u, v] = turned2([side, 0], turn);
  return { kind: 'door', at: [tidy(at[0] + x), tidy(at[1] + z)], way: [tidy(u), tidy(v)], wide: 0.45 };
}
// A gate of kind 'window': they stand outside and climb in over the sill. at and turn as above, the wall and the hole are of the map, for the player it stays shut
export const SILL = 0.95;
export function windowGate({ at, turn }) {
  const [x, z] = turned2([0, -0.55], turn), [u, v] = turned2([0, 1], turn);
  return { kind: 'window', at: [tidy(at[0] + x), tidy(at[1] + z)], way: [tidy(u), tidy(v)], wide: 0.35, into: 1.3 };
}
// The rectangle on the ground that such a room takes: [x0, z0, x1, z1, top], for sheltered() and for the area
export function roomOf({ at, turn }) {
  const a = turned2([-ROOM.wide / 2, 0], turn), b = turned2([ROOM.wide / 2, -ROOM.deep - 0.3], turn);
  return [at[0] + min(a[0], b[0]), at[1] + min(a[1], b[1]), at[0] + max(a[0], b[0]), at[1] + max(a[1], b[1]), ROOM.high];
}
// Its floor, walls and ceiling. thick = of the wall with the hole, which the map builds itself
export function darkRoom(kit, { at, turn }, name, { thick = 0.4, surface = 'concrete', tint = '#3a3835' } = {}) {
  const { wide: W, deep: D, high: H } = ROOM, back = -thick / 2;
  kit.within([at[0], 0, at[1]], turn, () => {
    for (const s of [-1, 1]) kit.block(name, 0.3, H, D, [s * (W / 2 + 0.15), 0, back - D / 2], surface, { edge: 0, tint });
    kit.block(name, W + 0.6, H, 0.3, [0, 0, back - D - 0.15], surface, { edge: 0, tint });
    kit.block(name, W + 0.6, 0.25, D + 0.3, [0, H, back - D / 2 - 0.15], surface, { edge: 0, tint });
    kit.box(name, W, 0.012, D + thick, [0, 0, back - D / 2 + thick / 2], { edge: 0, tint });
  });
}
// A small light that warns: calm most of the time, wild for `s` seconds after alarm(s). All of them of a map are made at once: const lights = signals(scene, [{ at, shape, calm, wild, gate }]); lights.update(dt)
export function signals(scene, list) {
  const all = list.map(({ at, shape, turn = 0, calm = [0.5, 0.05, 0.02], wild = [16, 1.6, 0.7], gate }) => {
    const mesh = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ color: new THREE.Color(...calm) })), one = { mesh, calm, wild, left: 0, time: 0 };
    mesh.position.set(...at); mesh.rotation.y = turn; mesh.updateMatrix(); mesh.matrixAutoUpdate = false; mesh.raycast = () => {};
    scene.add(mesh);
    if (gate) gate.alarm = (s = 1.6) => { one.left = max(one.left, s); };
    return one;
  });
  return { update(dt) {
    for (const o of all) {
      if (!o.left && !o.time) continue;
      o.left = max(0, o.left - dt); o.time = o.left ? o.time + dt : 0;
      const k = o.left ? 0.5 + 0.5 * sin(o.time * 15) : 0, c = o.mesh.material.color;
      c.setRGB(o.calm[0] + (o.wild[0] - o.calm[0]) * k, o.calm[1] + (o.wild[1] - o.calm[1]) * k, o.calm[2] + (o.wild[2] - o.calm[2]) * k);
    }
  } };
}
// Lamps that are dying: most of the time they burn, now and then they stutter. list = lights, glow = material that goes with the first one
export function flicker(list, { seed = 1, glow = null } = {}) {
  const full = list.map(l => l.intensity), color = glow?.color.clone();
  let time = seed * 3.7;
  return dt => {
    time += dt;
    const slow = sin(time * 0.9) + sin(time * 2.3 + seed), k = slow > 0.9 ? (sin(time * 47) + sin(time * 31) > -0.2 ? 1 : 0.12) : 1;
    list.forEach((l, i) => { l.intensity = full[i] * k; });
    if (glow) glow.color.copy(color).multiplyScalar(k);
  };
}

// Lamps of an alarm: they swell and fade, each a bit later than the one before
export function pulse(list, { every = 2.2 } = {}) {
  const full = list.map(l => l.intensity);
  let time = 0;
  return dt => { time += dt; list.forEach((l, i) => { const k = 0.5 + 0.5 * sin(time * 2 * PI / every + i * 1.3); l.intensity = full[i] * (0.12 + 0.88 * k * k); }); };
}

// ---- Shapes ----
// A flat outline [[x, y], ...] made `deep` thick, its middle on z 0
export function slab(points, deep, bevel = 0.012) {
  const s = new THREE.Shape(points.map(p => new THREE.Vector2(...p)));
  return new THREE.ExtrudeGeometry(s, { depth: deep - 2 * bevel, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 1, curveSegments: 10 }).translate(0, 0, -deep / 2 + bevel);
}
export const arc = (r, from, to, n, x = 0, y = 0) => Array.from({ length: n + 1 }, (_, i) => { const a = from + (to - from) * i / n; return [x + cos(a) * r, y + sin(a) * r]; });
// A pointed arch, w wide, its straight part h high
export function pointed(w, h, n = 8) { const r = w * 1.05, x = r - w / 2, top = Math.acos(x / r); return [[-w / 2, 0], [w / 2, 0], ...arc(r, 0, top, n, -x, h), ...arc(r, PI - top, PI, n, x, h)]; }
export const formOf = outlineForm;
// A pipe through points
export function pipe(points, r, seg = 8, n = 0) { return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), false, 'catmullrom', 0.2), n || points.length * 4, r, seg, false); }
// A straight bar between two points
export function bar(kit, name, a, b, r, o = {}) {
  const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), long = p.distanceTo(q), g = new THREE.CylinderGeometry(r, r, long, o.seg ?? 8);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().sub(p).normalize()));
  kit.put(name, g, p.add(q).multiplyScalar(0.5).toArray(), o);
}
// Seen exactly, met by people as a plain box: a thing whose drawn parts carry `hit`. h may be lower than what is seen
// Nobody gets there, not even by jumping from wall to wall: over a roof [x0, z0, x1, z1] from `y` up, and over the edges of a map half X x Z with the rooms behind them
export const above = (kit, [x0, z0, x1, z1], y) => kit.solid(x1 - x0, 10 - y, z1 - z0, [(x0 + x1) / 2, y, (z0 + z1) / 2], 'concrete', { shot: false });
export function edges(kit, X, Z) { const out = ROOM.deep + 0.6; for (const s of [-1, 1]) { above(kit, [-X - out, s < 0 ? -Z - out : Z, X + out, s < 0 ? -Z : Z + out], ROOM.high); above(kit, [s < 0 ? -X - out : X, -Z, s < 0 ? -X : X + out, Z], ROOM.high); } }
export const stands = (kit, w, h, d, at, surface, o = {}) => kit.solid(w, h, d, at, surface, { shot: false, cases: true, ...o });

// A tree without leaves: a trunk that splits again and again
export function bareTree(kit, name, { high = 7, thick = 0.24, seed = 1, tint = '#fff', far = false }) {
  const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(seed * 7717 + 5);
  const limb = (from, way, long, r, deep) => {
    const n = 4, pts = [from];
    let w = way.clone();
    for (let i = 0; i < n; i++) { w = w.clone().add(new THREE.Vector3(rnd() - 0.5, (rnd() - 0.35) * 0.6, rnd() - 0.5).multiplyScalar(0.55)).normalize(); pts.push(pts[i].clone().addScaledVector(w, long / n)); }
    const seg = deep > 2 ? (far ? 5 : 9) : deep > 1 ? 5 : 3, curve = new THREE.CatmullRomCurve3(pts), m = deep > 2 ? 8 : 4, g = new THREE.TubeGeometry(curve, m, 1, seg), p = g.attributes.position, uv = g.attributes.uv, c = new THREE.Vector3();
    for (let i = 0; i <= m; i++) { curve.getPointAt(i / m, c); const q = r * (1 - 0.45 * i / m) * (deep === 3 && !i ? 1.5 : 1); for (let j = 0; j <= seg; j++) { const k = i * (seg + 1) + j; p.setXYZ(k, c.x + (p.getX(k) - c.x) * q, c.y + (p.getY(k) - c.y) * q, c.z + (p.getZ(k) - c.z) * q); uv.setXY(k, uv.getY(k) * 2 * PI * r, uv.getX(k) * long); } }
    kit.put(name, g, [0, 0, 0], { uv: 'own', tint, far, hit: deep > 1 && !far ? 'wood' : null });
    if (!deep) return;
    const kids = deep === 3 ? 5 : 3;
    for (let i = 0; i < kids; i++) { const k = 1 - (kids - 1 - i) * (deep === 3 ? 0.14 : 0.22), at = curve.getPointAt(max(0.2, k)), a = i * 2.4 + rnd() * 1.2, out = 0.55 + rnd() * 0.5; limb(at, new THREE.Vector3(cos(a) * out, 0.75, sin(a) * out).add(w.clone().multiplyScalar(0.35)).normalize(), long * (0.55 + rnd() * 0.25), r * (0.5 + 0.1 * rnd()), deep - 1); }
  };
  limb(new THREE.Vector3(0, -0.1, 0), new THREE.Vector3(0, 1, 0), high * 0.5, thick, 3);
}
export function barrel(kit, tint, { open = false, name = 'steel' } = {}) {
  const top = open ? [[0.88, 0.285], [0.88, 0.27], [0.2, 0.265], [0.18, 0]] : [[0.88, 0.285], [0.88, 0.27], [0.865, 0.26], [0.865, 0]];
  kit.put(name, upright([[0, 0], [0, 0.285], [0.02, 0.29], [0.29, 0.285], [0.3, 0.297], [0.32, 0.285], [0.58, 0.285], [0.6, 0.297], [0.62, 0.285], [0.86, 0.29], ...top], 24), [0, 0, 0], { tint, hit: 'metal' });
  stands(kit, 0.52, 0.88, 0.52, [0, 0, 0], 'metal');
}
// Distance of [x, z] from a line between two points, for paths on the ground
export function fromLine(x, z, [ax, az], [bx, bz]) { const dx = bx - ax, dz = bz - az, k = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return hypot(x - ax - dx * k, z - az - dz * k); }
// The same for a line of more points
export const fromPath = (x, z, points) => { let d = Infinity; for (let i = 0; i + 1 < points.length; i++) d = min(d, fromLine(x, z, points[i], points[i + 1])); return d; };

