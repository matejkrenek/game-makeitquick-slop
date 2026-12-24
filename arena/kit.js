// What a place to fight in is built from: puts things into the scene and remembers what stops people, what bullets hit there and what hides somebody.
//   const { m, add } = createKit(stage); add(box(1, 1, 1), m.wood, 3, 0.5, -2, { solid: true });
import * as THREE from 'three';
import { createSurfaces, namesOf } from '../range/surfaces.js';

export function createKit(stage) {
  const { scene, person } = stage, m = createSurfaces(), names = namesOf(m), things = [], veils = [];
  const vectors = ({ min, max }) => ({ min: new THREE.Vector3(...min), max: new THREE.Vector3(...max) });
  return {
    scene, m, things,
    veils,   // boxes that hide but do not stop
    // Any other material: what bullets and cases find in it, a name from marks.js, gunfire.js and bodies.js of the engine. Returns the material
    known(material, surface) { names.set(material, surface); return material; },
    // solid = stops people and hides them, as the box around it along the axes of the world. hit = false: bullets fly through, for things small or far away. cast = false: no shadow
    add(geo, mat, x, y, z, { solid = false, hit = true, cast = true, turn = 0, parent = scene } = {}) {
      const o = new THREE.Mesh(geo, mat);
      o.position.set(x, y, z); o.rotation.y = turn; o.castShadow = cast; o.receiveShadow = true;
      parent.add(o); o.updateWorldMatrix(true, false);
      if (hit) things.push(o);
      if (solid) person.solid(o, names.get(mat));
      return o;
    },
    // Stops people without a thing of its own: { min: [x, y, z], max: [x, y, z], surface: 'metal' }, surface = what steps on it sound like
    solid(b) { person.solid(b); },
    // Only hides from the opponent, such as branches of a tree. Without it he sees through everything that is not solid
    hide(b) { veils.push(vectors(b)); },
    // What bullets and cases of a weapon hit here
    surround(gun) {
      for (const o of things) {
        const surface = names.get(o.material);
        if (!surface) continue;
        gun.target(o, surface);
        if (o.position.y < 3 || o.parent !== scene) gun.solid(o, surface);
      }
    }
  };
}
