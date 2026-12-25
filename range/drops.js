// Things that fell out of the hand and stay on the ground, such as an empty magazine or the weapon of somebody who fell: they fall, turn over, bounce a little and lie down on their side.
// Once one lies there it is swapped for a shape with far fewer triangles in a few pieces (lighten() of the engine), so a floor full of them is cheap. The work is done a little in every picture
//   const drops = createDrops(stage, solids); drops.add(node, velocity, spin, onLand); drops.update(dt);
import * as THREE from 'three';
import { disposeLight, lighten } from 'engine';
import { landing } from './moves.js';

const MOST = 40, SPEND = 0.7;   // the oldest one goes when there are more, ms of one picture
const G = 9.81, BLEND = 0.3, soft = k => k * k * (3 - 2 * k), UP = new THREE.Vector3(0, 1, 0);

// solids = boxes from createBodies, flat = the axis of the thing that is upright when it lies
export function createDrops({ scene, person, picture }, solids, { flat = 'x' } = {}) {
  const list = [], light = [];
  let work = null;   // { b, steps }, light = groups that were made
  // Rounds and springs inside of something larger are not seen
  const unseen = (o, inside) => inside && /round|spring|follower/.test(o.material.name + o.name);
  function ease() {
    if (!picture) return;   // it is only looked at from near, in the Objects view
    if (!work) {
      const b = list.find(b => b.still && b.age > BLEND && !b.light);
      if (!b) return;
      work = { b, steps: lighten(b.root, { skip: unseen }) }; b.light = true;
    }
    const end = performance.now() + SPEND;
    do {
      const { done, value } = work.steps.next();
      if (!done) continue;
      work.b.root.clear(); work.b.root.add(value); light.push(value); work = null;
    } while (work && performance.now() < end);
  }
  const v = new THREE.Vector3(), q = new THREE.Quaternion(), axis = new THREE.Vector3();
  return {
    list,
    // A copy of what the hand holds now goes on alone from the same place. onLand(place, landing) at the first touch
    add(node, velocity, spin, onLand = () => {}) {
      node.updateWorldMatrix(true, true);
      const root = new THREE.Group(), copy = node.clone(true), box = new THREE.Box3(), part = new THREE.Box3(), inverse = node.matrixWorld.clone().invert(), m = new THREE.Matrix4();
      node.traverse(o => { if (!o.isMesh || !o.visible) return; o.geometry.computeBoundingBox(); box.union(part.copy(o.geometry.boundingBox).applyMatrix4(m.multiplyMatrices(inverse, o.matrixWorld))); });
      const middle = box.getCenter(new THREE.Vector3());
      copy.position.copy(middle).negate(); copy.quaternion.identity(); copy.scale.setScalar(1);
      copy.traverse(o => { o.layers.set(0); if (o.isMesh) o.castShadow = o.receiveShadow = true; });
      root.add(copy); scene.add(root);
      const at = middle.applyMatrix4(node.matrixWorld);
      list.push({ root, at, velocity: velocity.clone(), spin: spin.clone(), turn: node.getWorldQuaternion(new THREE.Quaternion()), half: (box.max[flat] - box.min[flat]) / 2, age: 0, hits: 0, still: false, lie: null, onLand });
      if (list.length > MOST) list.shift().root.removeFromParent();
    },
    clear() { for (const b of list) b.root.removeFromParent(); for (const g of light) disposeLight(g); list.length = light.length = 0; work = null; },
    update(dt) {
      ease();
      for (const b of list) {
        if (b.still && b.age > BLEND) continue;
        if (b.still) b.age += dt;   // laid down so gently that it lies before it is all in the picture of the world
        for (let left = b.still ? 0 : dt; left > 1e-6; left -= 1 / 240) {
          const d = Math.min(left, 1 / 240), ground = landing(b.at.toArray(), solids);
          b.age += d;
          b.velocity.y -= G * d;
          b.at.addScaledVector(b.velocity, d);
          const speed = b.spin.length();
          if (speed > 1e-4) b.turn.premultiply(q.setFromAxisAngle(axis.copy(b.spin).divideScalar(speed), speed * d));
          // On an edge the middle is higher than when it lies
          const low = b.at.y - ground.y - (b.lie ? b.half : 0.03);
          if (low < 0 && b.velocity.y < 0) {
            if (!b.hits++) b.onLand(b.at.clone().setY(ground.y), ground);
            b.at.y -= low;
            b.velocity.y *= b.hits < 3 ? -0.24 : 0;
            b.velocity.x *= 0.55; b.velocity.z *= 0.55; b.spin.multiplyScalar(0.25);
            const side = axis.set(0, 0, 0); side[flat] = 1; side.applyQuaternion(b.turn);
            b.lie = q.setFromUnitVectors(side, v.copy(UP).multiplyScalar(side.y < 0 ? -1 : 1)).clone().multiply(b.turn);
          }
          if (b.lie) {
            b.spin.multiplyScalar(Math.exp(-d * 14));
            b.turn.slerp(b.lie, 1 - Math.exp(-d * 13));
            if (b.hits > 2 && b.velocity.lengthSq() < 0.002 && b.turn.angleTo(b.lie) < 0.01) { b.still = true; b.at.y = ground.y + b.half; }
            if (b.hits > 2) { b.velocity.x *= Math.exp(-d * 9); b.velocity.z *= Math.exp(-d * 9); }
          }
        }
        // It leaves the picture of the hand, which has another angle, without a jump
        const k = soft(Math.max(0, 1 - b.age / BLEND));
        b.root.position.copy(b.at);
        if (k) b.root.position.lerp(person.seen(v.copy(b.at)), k);
        b.root.scale.setScalar(person.larger ** k);
        b.root.quaternion.copy(b.turn);
      }
    }
  };
}
