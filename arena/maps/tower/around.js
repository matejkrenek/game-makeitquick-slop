// What stands close around the skyscraper: two more towers that nobody finished (towers.js), a helicopter that still looks for somebody. The city far below is ../outside.js
//   const around = await createAround(scene, materials, person);   around.rise(h) = we are h m up;   around.update(dt)
// The towers look the same every LOOP metres, so they go by however long the hoist rides
import * as THREE from 'three';
import { createKit } from '../../../duel/maps/large/kit.js';
import { pipe } from '../things.js';
import { cyl } from './site.js';
import { LOOP, createTowers } from './towers.js';

const { PI, sin, cos } = Math;
function helicopter(m, person) {
  const all = new THREE.Group(), kit = createKit({ scene: all, person }, m, null, { cell: 60 }), o = { far: true, tint: '#2b3138' };
  kit.put('painted', new THREE.SphereGeometry(1, 18, 12), [0, 0, 0], { ...o, scale: [1.25, 1.2, 2.3] }); kit.put('sheen', new THREE.SphereGeometry(1, 16, 10), [0, 0.15, 0.75], { ...o, scale: [1.12, 0.95, 1.7], tint: '#1b2a33' }); kit.put('painted', new THREE.CylinderGeometry(0.16, 0.5, 5.4, 10).rotateX(-PI / 2), [0, 0.35, -4.2], o); kit.box('painted', 0.12, 1.9, 0.9, [0, 0.2, -6.7], { ...o, edge: 0 }); kit.box('painted', 0.8, 0.5, 1.7, [0, 1, -0.4], { ...o, edge: 0.1 });
  for (const s of [-1, 1]) { kit.put('iron', pipe([[s * 1.1, -1.6, -2], [s * 1.1, -1.6, 1.6], [s * 1.1, -1.3, 2.1]], 0.06, 6, 10), [0, 0, 0], o); for (const v of [-1, 0.9]) kit.put('iron', pipe([[s * 0.7, -0.8, v], [s * 1.1, -1.6, v]], 0.05, 5, 4), [0, 0, 0], o); }
  cyl(kit, 'iron', 0.1, 0.7, [0, 1.75, -0.4], o); kit.put('flood', new THREE.SphereGeometry(0.2, 10, 8), [0, -1.15, 1.5], { far: true, uv: 'own' });
  return { all, kit };
}
export async function createAround(scene, m, person) {
  const towers = new THREE.Group(), heli = helicopter(m, person), quiet = o => o.traverse(x => { x.raycast = () => {}; x.castShadow = false; });
  const near = await createTowers(towers, m, person); await heli.kit.finish();
  // Blades, a light that blinks, a beam that looks for somebody
  const blades = new THREE.Group(), thin = new THREE.BufferGeometry(); thin.copy(new THREE.BoxGeometry(0.28, 0.03, 10.4).toNonIndexed()); thin.setAttribute('color', new THREE.BufferAttribute(new Float32Array(thin.attributes.position.count * 3).fill(0.03), 3));
  for (const t of [0, PI / 2]) { const o = new THREE.Mesh(thin, m.painted); o.rotation.y = t; blades.add(o); }
  blades.position.set(0, 2.1, -0.4);
  const LONG = 60, cone = new THREE.CylinderGeometry(0.2, 6.5, LONG, 28, 1, true).translate(0, -LONG / 2, 0), fade = new Float32Array(cone.attributes.position.count * 3); for (let i = 0; i < fade.length / 3; i++) { const k = 0.075 * (1 + cone.attributes.position.getY(i) / LONG); fade.set([k * 0.85, k * 0.93, k], i * 3); }
  cone.setAttribute('color', new THREE.BufferAttribute(fade, 3));
  const beam = new THREE.Mesh(cone, m.beam), blink = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), m.warn); beam.position.set(0, -1.2, 1.5); blink.position.set(0, -1.3, -1.4);
  heli.all.add(blades, beam, blink); quiet(towers); quiet(heli.all); scene.add(towers, heli.all);
  let t = 0;
  const around = {
    rise(h) { const y = -(h % LOOP); if (towers.position.y === y) return; towers.position.y = y; towers.updateMatrixWorld(true); },
    update(dt) {
      t = (t + dt) % 6000; near.update(dt);
      const a = t * 0.075 + 0.6, r = 62 + 9 * sin(t * 0.11);
      heli.all.position.set(sin(a) * r, 9 + 4 * sin(t * 0.17), 3 - cos(a) * r); heli.all.rotation.set(0.1, -a - PI / 2, 0.16 * sin(t * 0.3), 'YXZ');
      blades.rotation.y = t * 31; blink.visible = t % 1.1 < 0.14; beam.rotation.set(0.35 * sin(t * 0.43) + 0.5, 0, 0.4 * cos(t * 0.31));
    }
  };
  around.update(0);
  return around;
}
