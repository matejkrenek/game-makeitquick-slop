// Parts inside of a weapon that are not drawn (weapons/inside.js, made by tools/inside.mjs) belong to the model as it is now
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import * as THREE from 'three';
import { applyPose, createWeapon, openness, poseOf, watchOpen } from '../../engine/weapon/index.js';
import { mechanics } from '../../weapons/glock-19/mechanics.js';
import { inside } from '../../weapons/inside.js';

const ids = readFileSync(new URL('../../range/weapons.js', import.meta.url), 'utf8').match(/IN_GAME = \[(.*?)\]/)[1].replace(/[' ]/g, '').split(',');

test('every weapon in the game has been measured, and all it names is in its model', () => {
  for (const id of ids) {
    const list = inside[id], names = new Set(JSON.parse(readFileSync(new URL(`../../models/${id}.gltf.json`, import.meta.url), 'utf8')).nodes.map(n => n.name));
    assert.ok(list, `${id}: run node tools/inside.mjs ${id}`);
    for (const [part, [shut, open]] of Object.entries(list)) assert.ok((names.has(part) || /^round_/.test(part)) && shut >= 0 && open >= shut, `${id} ${part}`);
  }
});
test('it opens with the slide and without the magazine, whoever moves them', () => {
  const nodes = Object.fromEntries(['slide', 'barrel', 'magazine', 'trigger', 'mag_follower'].map(n => [n, new THREE.Object3D()])), open = watchOpen(mechanics, nodes), w = createWeapon(mechanics).set({ rounds: 15, chamber: true });
  const see = () => { applyPose(nodes, poseOf(mechanics, w.state)); return [openness(mechanics, w.state), open()]; };
  assert.deepEqual(see(), [0, 0]);
  w.pull(); let most = 0;
  for (let i = 0; i < 100; i++) { w.update(0.002); const [a, b] = see(); assert.equal(a, b); most = Math.max(most, a); }
  assert.equal(most, 1);
  nodes.magazine.visible = false;
  assert.equal(open(), 2);
});
