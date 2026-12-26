// The doors of the lift and its signs, what moves on a floor. The cabin itself is cabin() of hospital-things.js, who rides in it is up to arena/journey.js
//   const doors = createDoors(scene, materials, kit);  doors.open = 0 to 1;  doors.call(true) = green, one may go in;  doors.inside(position), doors.between(position)
import * as THREE from 'three';
import { LIFT, SOUTH, T } from './plan.js';

const AWAY = -60, { abs } = Math;   // m under the ground, where a wall is that is not there now
export function createDoors(scene, m, kit) {
  const w = LIFT.door / 2, light = new THREE.PointLight('#fff1d8', 1, 5.5, 2), wall = kit.solid(LIFT.door, LIFT.high, 0.1, [0, 0, SOUTH], 'metal', { shot: false, cases: false }).walls[0];
  const mesh = (geo, material, x, y, z) => { const o = new THREE.Mesh(geo, material); o.position.set(x, y, z); o.updateMatrix(); o.matrixAutoUpdate = false; o.raycast = () => {}; scene.add(o); return o; };
  // Each leaf is a sheet with two pressed panels, colours and pictures as the kit makes them
  const leaves = [-1, 1].map(s => {
    const parts = [[w, LIFT.high, 0.05, 0, 0, 0.3], [w - 0.16, 0.9, 0.064, 0, -0.56, 0.2], [w - 0.16, 0.9, 0.064, 0, 0.5, 0.2]].map(([a, b, c, x, y, k]) => { const g = new THREE.BoxGeometry(a, b, c).translate(x, y, 0).toNonIndexed(), n = g.attributes.position.count, p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < n; i++) uv.setXY(i, p.getX(i), p.getY(i)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(k), 3)); return g; });
    const geo = new THREE.BufferGeometry();
    for (const key of ['position', 'normal', 'uv', 'color']) { const all = parts.map(g => g.attributes[key]), out = new Float32Array(all.reduce((n, a) => n + a.array.length, 0)); let from = 0; for (const a of all) { out.set(a.array, from); from += a.array.length; } geo.setAttribute(key, new THREE.BufferAttribute(out, all[0].itemSize)); }
    const o = new THREE.Mesh(geo, m.steel);
    o.position.set(s * w / 2, LIFT.high / 2, SOUTH); o.receiveShadow = true; o.userData.side = s;
    scene.add(o);
    return o;
  });
  light.position.set(0, 2.3, SOUTH + T / 2 + LIFT.deep / 2); scene.add(light); scene.userData.lamps?.add(light);
  const sign = [-0.42, 0.42].map(x => mesh(new THREE.SphereGeometry(0.05, 14, 8, 0, 2 * Math.PI, 0, Math.PI / 2).rotateX(-Math.PI / 2), m.lampRed, x, 2.68, SOUTH - T / 2));
  for (const [z, turn, y] of [[SOUTH - T / 2 - 0.012, Math.PI, 2.68], [SOUTH + T / 2 + 0.004, 0, 2.42]]) mesh(new THREE.PlaneGeometry(0.42, 0.24).rotateY(turn), m.number, 0, y, z);
  const { y: low } = wall.min, { y: high } = wall.max;
  let open = 1;
  const doors = {
    wall, leaves, light, dim: 6,
    get open() { return open; },
    set open(k) {
      open = k;
      for (const o of leaves) { o.position.x = o.userData.side * w * (0.5 + 0.98 * k); o.updateMatrixWorld(); }
      const shut = k < 0.75; wall.min.y = shut ? low : AWAY - 1; wall.max.y = shut ? high : AWAY;
      light.intensity = 6 + 4 * k;
    },
    call(go) { for (const o of sign) o.material = go ? m.lampGreen : m.lampRed; },
    // Somebody who stands well in it, and somebody where the doors would hit
    inside: ({ x, z }) => abs(x) < LIFT.wide / 2 + 0.1 && z > SOUTH + 0.5,
    between: ({ x, z }) => abs(x) < LIFT.door / 2 + 0.3 && abs(z - SOUTH) < 0.55,
    surround(gun) { for (const o of leaves) gun.target(o, 'metal', { still: false }); }
  };
  doors.open = 1;
  return doors;
}
