// What the game changes on people while a replay is shown stays as the game wanted it (3d/replay.js of the engine)
import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { createReplay } from '../../engine/3d/replay.js';

function world() {
  const hand = new THREE.Group(), old = new THREE.Group(), other = new THREE.Group(), points = { chest: new THREE.Vector3(), head: new THREE.Vector3() };
  hand.add(old);
  const figure = { one: { parts: points }, body: { root: new THREE.Group() } }, camera = new THREE.PerspectiveCamera();
  const replay = createReplay({ fighters: { foe: { person: { camera, heldCamera: camera, see: () => ({ scoped: 0, glass: null }) }, figure } }, roots: () => [hand] });
  const record = () => { for (let i = 0; i < 20; i++) replay.record(1 / 60); };
  return { hand, old, other, replay, record };
}

test('hands that were changed during a replay do not come back after it', () => {
  const { hand, old, other, replay, record } = world();
  record(); replay.play(); replay.move(0.05);
  old.removeFromParent(); hand.add(other);   // another weapon with its own arms was ready
  replay.move(0.05);
  assert.equal(old.parent, hand, 'the replay still shows what was there');
  assert.equal(other.visible, false);
  replay.end();
  assert.deepEqual(hand.children, [other]);
  assert.equal(other.visible, true);
});

test('the same without another picture before the end', () => {
  const { hand, old, other, replay, record } = world();
  record(); replay.play(); old.removeFromParent(); hand.add(other); replay.end();
  assert.deepEqual(hand.children, [other]);
});

test('an older weapon is only there while the replay shows it', () => {
  const { hand, old, other, replay, record } = world();
  record(); old.removeFromParent(); hand.add(other); record();
  replay.play(); assert.equal(old.parent, hand);
  replay.end();
  assert.deepEqual(hand.children, [other]);
  assert.equal(other.visible, true);
});
