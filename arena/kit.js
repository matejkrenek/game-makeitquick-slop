// What a place to fight in is built from: puts things into the scene and remembers what stops people, what bullets hit there and what hides somebody.
//   const { m, add } = createKit(stage); add(box(1, 1, 1), m.wood, 3, 0.5, -2, { solid: true });
import * as THREE from 'three';
import { createCrumble, createPanes } from 'engine';
import { createSurfaces, namesOf } from '../range/surfaces.js';

// For kits that merge things: `breaks` of put() with what crumble.add() of the engine wants. geo = before it was moved to `place`
export function breaksOf(breaks, geo, place) {
  if (!breaks) return null;
  geo.computeBoundingBox();
  const size = geo.boundingBox.getSize(new THREE.Vector3()).toArray(), at = geo.boundingBox.getCenter(new THREE.Vector3());
  return Object.assign(breaks === true ? {} : breaks, { size, frame: place.clone().multiply(new THREE.Matrix4().setPosition(at)) });
}
// After geometries were merged into one mesh: those with userData.breaks can break. shred = no shape of its own, it goes with what is under it
export function breakMerged(crumble, mesh, list) {
  let from = 0;
  for (const g of list) {
    const { count } = g.attributes.position, { breaks } = g.userData;
    if (breaks?.shred) crumble.shred({ mesh, from, count }); else if (breaks) crumble.add({ ...breaks, mesh, from, count });
    from += count;
  }
}

export function createKit(stage) {
  const { scene, person } = stage, m = createSurfaces(), names = namesOf(m), things = [], veils = [], crumble = createCrumble(scene, { walls: person.walls }), panes = createPanes(scene, { walls: person.walls }), breaking = new Set();
  const vectors = ({ min, max }) => ({ min: new THREE.Vector3(...min), max: new THREE.Vector3(...max) });
  return {
    scene, m, things,
    crumble,   // what breaks where it is shot, see 3d/crumble.js of the engine
    panes,   // glass that breaks as a whole, see 3d/panes.js of the engine
    veils,   // boxes that hide but do not stop
    // Any other material: what bullets and cases find in it, a name from marks.js, gunfire.js and bodies.js of the engine. Returns the material
    known(material, surface) { names.set(material, surface); return material; },
    // solid = stops people and hides them, as the box around it along the axes of the world. hit = false: bullets fly through, for things small or far away. cast = false: no shadow.
    // breaks = it is a box of something hard and its edges break off under bullets: true or { edge: m by which they are round, core: false = all of it may go, closed: sides where nothing breaks, see crumble.add() }
    add(geo, mat, x, y, z, { solid = false, hit = true, cast = true, turn = 0, parent = scene, breaks = null } = {}) {
      const o = new THREE.Mesh(geo, mat);
      o.position.set(x, y, z); o.rotation.y = turn; o.castShadow = cast; o.receiveShadow = true;
      parent.add(o); o.updateWorldMatrix(true, false);
      if (hit) things.push(o);
      scene.userData.spotter?.put((geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(o.matrixWorld), mat);
      const wall = solid ? person.solid(o, names.get(mat)) : null;
      if (breaks) {
        crumble.add({ mesh: o, target: o, walls: wall ? [wall] : [], ...breaksOf({ ...breaks }, geo, o.matrixWorld) });
        breaking.add(o);
      }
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
        gun.target(o, breaking.has(o) ? 'concrete' : surface, breaking.has(o) ? { mark: crumble.hit } : undefined);
        if (o.position.y < 3 || o.parent !== scene) gun.solid(o, surface);
      }
    }
  };
}
