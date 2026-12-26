// Long hair and loose cloth: they fall down whichever way the body is turned, keep their length, go around the body and lie on the floor
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createHangs } from '../../engine/3d/hangs.js';

const rest = { head: new THREE.Vector3(0, 1.52, 0), chest: new THREE.Vector3(0, 1.17, 0), pelvis: new THREE.Vector3(0, 0.97, 0) };
const DATA = { pieces: 6, chains: [-1, 0, 1].map((x, i) => ({ part: 'head', from: [x * 0.09, 1.64, 0.05], to: [x * 0.09, 0.94, 0.05], stiff: 0.004, around: ['skull', 'trunk'], ...(i < 2 ? { next: i + 1, wide: 2.6 } : {}) })) };
const upright = (x, y, z, over = 0) => { const turn = new THREE.Matrix4().makeRotationZ(over); return Object.fromEntries(Object.entries(rest).map(([k, p]) => [k, new THREE.Matrix4().makeTranslation(x, y, z).multiply(turn).multiply(new THREE.Matrix4().makeTranslation(p.x, p.y, p.z))])); };
const ends = (hangs, one) => [0, 1, 2].map(i => new THREE.Vector3(0, -0.7 / 6, 0).applyMatrix4(one.bones[i * 6 + 5]));

test('it hangs down from a head that is upside down, as long as it is', () => {
  const hangs = createHangs(DATA, { rest }), one = hangs.create(), frames = upright(0, 5, 0, Math.PI);
  for (let i = 0; i < 400; i++) hangs.step(one, frames, 1 / 60);
  const root = new THREE.Vector3().setFromMatrixPosition(one.bones[6]);
  for (const end of ends(hangs, one)) assert.ok(root.y - end.y > 0.5 && root.y - end.y < 0.72, `${root.y - end.y} m under its root`);
  for (const b of one.bones) assert.ok(b.elements.every(Number.isFinite));
  assert.equal(hangs.count, 18); assert.deepEqual(new Set(hangs.parts), new Set(['head']));
});
test('it is dragged behind, whatever the length of a picture', () => {
  for (const dt of [1 / 30, 1 / 60, 1 / 144]) {
    const hangs = createHangs(DATA, { rest }), one = hangs.create();
    let x = 0;
    for (let t = 0; t < 2; t += dt) { x += 3 * dt; hangs.step(one, upright(x, 0, 0), dt); }
    const behind = x - ends(hangs, one)[1].x;
    assert.ok(behind > 0.04 && behind < 0.45, `${behind} m at ${Math.round(1 / dt)} a second`);
  }
});
test('it lies on the floor and does not go through the trunk', () => {
  const hangs = createHangs(DATA, { rest, floor: () => 0 }), one = hangs.create(), frames = upright(0, -1.3, 0);
  for (let i = 0; i < 300; i++) hangs.step(one, frames, 1 / 60);
  for (const end of ends(hangs, one)) assert.ok(end.y > -0.02);
  const other = createHangs(DATA, { rest }), two = other.create();
  for (let i = 0; i < 300; i++) other.step(two, upright(0, 3, 0), 1 / 60);
  for (let k = 0; k < 18; k++) { const p = new THREE.Vector3().setFromMatrixPosition(two.bones[k]); if (p.y < 3 + 1.4 && p.y > 3 + 1.2) assert.ok(Math.hypot(p.x, p.z) > 0.1); }
});
test('a head that flies off keeps its hair without the rest of the body', () => {
  const hangs = createHangs(DATA, { rest }), one = hangs.create(), { head } = upright(0, 3, 0);
  for (let i = 0; i < 60; i++) hangs.step(one, { head }, 1 / 60);
  assert.ok(ends(hangs, one).every(e => Number.isFinite(e.y) && e.y < 4.2));
});
