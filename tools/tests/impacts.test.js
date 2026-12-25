import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { createImpacts } from '../../engine/3d/impacts.js';

const box = (x, y, z, { at = 0, visible = true } = {}) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x, y, z), new THREE.MeshStandardMaterial({ visible })); m.position.z = at; m.updateMatrixWorld(true); return m; };
// The bullet flies along -Z from z 5 and meets the front side of `object`
const hitOn = (object, z) => ({ object, surface: 'wood', point: new THREE.Vector3(0, 0, z), normal: new THREE.Vector3(0, 0, 1), way: new THREE.Vector3(0, 0, -1), distance: 5 - z, out: null });
function shoot(seen, shape, z, more = []) {
  const scene = new THREE.Scene(), map = new THREE.Scene();
  map.add(...seen);
  const impacts = createImpacts(scene, { place: () => ({ scene: map, targets: [shape, ...more] }), figures: () => [] });
  return impacts.add(hitOn(shape, z), { main: true }).map(one => [one.kind, one.gap === null ? null : Math.round(one.gap * 100)]);
}
test('a shape where something is seen is exact, further away it is told how far', () => {
  assert.deepEqual(shoot([box(2, 2, 1)], box(2, 2, 1, { visible: false }), 0.5), [['exact', 0]]);
  assert.deepEqual(shoot([box(2, 2, 1)], box(2, 2, 1.1, { visible: false }), 0.55), [['near', 5]]);
  assert.deepEqual(shoot([box(2, 2, 1)], box(2, 2, 1.4, { visible: false }), 0.7), [['off', 20]]);
  assert.deepEqual(shoot([box(2, 2, 1, { at: -9 })], box(2, 2, 1, { visible: false }), 0.5), [['off', null]]);
});
test('something seen without a shape on the way is told too', () => {
  const wall = box(2, 2, 1), board = box(1, 1, 0.1, { at: 3 });
  assert.deepEqual(shoot([wall, board], wall, 0.5), [['missed', null], ['exact', 0]]);
  assert.deepEqual(shoot([wall, board], wall, 0.5, [board]), [['exact', 0]]);   // it has one, the bullet went through it
});
test('players get a file without any of it that offers the same', () => {
  const names = file => [...readFileSync(new URL(file, import.meta.url), 'utf8').matchAll(/^export (?:const|function) (\w+)/gm)].map(m => m[1]).filter(n => n !== 'wordsOf').sort();
  assert.deepEqual(names('../../duel/impacts.players.js'), names('../../duel/impacts.js'));
});
