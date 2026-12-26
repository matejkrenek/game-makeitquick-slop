// What stands close around the skyscraper: two more towers that nobody finished (towers.js), a helicopter that still looks for somebody. The city far below is ../outside.js
//   const around = await createAround(scene, materials, person, afar);   around.rise(h) = we are h m up;   around.update(dt)
// The towers look the same every LOOP metres, so they go by however long the hoist rides
import * as THREE from 'three';
import { createHelicopter } from './helicopter.js';
import { LOOP, createTowers } from './towers.js';

const { PI, sin, cos } = Math, ROOFS = 42;   // m over the street under which the helicopter would meet houses
export async function createAround(scene, m, person, afar) {
  const towers = new THREE.Group(), quiet = o => o.traverse(x => { x.raycast = () => {}; x.castShadow = false; });
  const near = await createTowers(towers, m, person, afar), heli = await createHelicopter(m, person);
  quiet(towers); quiet(heli.all); scene.add(towers, heli.all);
  let t = 0, up = 0;
  const around = {
    rise(h) { up = Math.max(0, ROOFS - 7.5 - h); const y = -(h % LOOP); if (towers.position.y === y) return; towers.position.y = y; towers.updateMatrixWorld(true); },
    update(dt) {
      t = (t + dt) % 6000; near.update(dt);
      // Its circle is wide around the towers next door and close on the open sides
      const a = t * 0.075 + 0.6, r = 68 + 21 * cos(a + 0.8) + 1.5 * sin(t * 0.11);
      heli.all.position.set(sin(a) * r, 7.5 + up + 3 * sin(t * 0.17), 3 - cos(a) * r); heli.all.rotation.set(0.1, PI / 2 - a, 0.05 + 0.08 * sin(t * 0.3), 'YXZ');
      heli.update(t, 0.35 * sin(t * 0.43) - 0.3, 0.4 * cos(t * 0.31) - 0.35);
    }
  };
  around.update(0);
  return around;
}
