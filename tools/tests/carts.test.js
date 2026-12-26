// The carts of the sand map: light enough, inside the place a map keeps for them, and only out of what the map has
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { cart, CARTS } from '../../duel/maps/sand/cart.js';

const OF_THE_MAP = ['wood', 'iron', 'rope', 'sack', 'jar', 'fruit', 'dry', 'carpet', 'red', 'blue'];
const dice = s => { const next = () => (s = (s * 16807) % 2147483647) / 2147483647; next.pick = list => list[Math.floor(next() * list.length)]; return next; };
const matrix = ([x, y, z], turn = 0, scale = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(Array.isArray(turn) ? new THREE.Euler(...turn, 'YXZ') : new THREE.Euler(0, turn, 0)), Array.isArray(scale) ? new THREE.Vector3(...scale) : new THREE.Vector3(scale, scale, scale));
// Only what a cart asks a kit for. The real one needs the engine, and that a browser
function count() {
  const all = { triangles: 0, stops: 0, box: new THREE.Box3() };
  let frame = new THREE.Matrix4();
  const kit = {
    within(at, turn, fn) { const old = frame; frame = old.clone().multiply(matrix(at, turn)); fn(); frame = old; },
    put(name, geo, at, { turn, scale, tint } = {}) {
      assert.ok(OF_THE_MAP.includes(name), `${name} is not a material of the map`);
      const g = geo.clone().applyMatrix4(frame.clone().multiply(matrix(at, turn, scale)));
      assert.ok(g.attributes.position.array.every(Number.isFinite) && (!tint || Number.isFinite(new THREE.Color(tint).r)), `a corner of ${name} is nowhere`);
      g.computeBoundingBox(); all.box.union(g.boundingBox); all.triangles += (g.index ?? g.attributes.position).count / 3;
    },
    box(name, w, h, d, [x, y, z], o) { kit.put(name, new THREE.BoxGeometry(w, h, d), [x, y + h / 2, z], o); },
    solid() { all.stops++; }
  };
  return { all, kit };
}

for (const kind of CARTS) test(`cart: ${kind}`, () => {
  for (const seed of [5, 77, 4711]) {
    const { all, kit } = count(), { box } = all;
    cart(kit, dice(seed), { kind });
    assert.ok(all.triangles < 6100, `${all.triangles} triangles`);
    assert.ok(box.min.x > -1.25 && box.max.x < 2.45 && box.min.z > -0.95 && box.max.z < 0.98 && box.max.y < 1.4, JSON.stringify(box));
    assert.ok(box.min.y > -0.06, `${box.min.y} m under the ground`);
    assert.equal(all.stops, 2);
  }
});
