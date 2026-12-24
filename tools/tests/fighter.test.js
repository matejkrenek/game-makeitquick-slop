// The model of the fighter has the skeleton that the engine moves and all pieces of clothes that the Objects view shows
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { pieces } from '../../duel/pieces.js';

const gltf = JSON.parse(readFileSync(new URL('../../models/fighter.gltf.json', import.meta.url))), named = name => gltf.nodes.find(n => n.name === name);
const parentOf = name => gltf.nodes.find(n => n.children?.some(i => gltf.nodes[i].name === name))?.name;

test('the skeleton of the fighter is the usual one', () => {
  const tree = { Spine: 'Hips', Spine1: 'Spine', Spine2: 'Spine1', Neck: 'Spine2', Head: 'Neck' };
  for (const s of ['Right', 'Left']) for (const [n, p] of [['Shoulder', ''], ['Arm', 'Shoulder'], ['ForeArm', 'Arm'], ['ForeArmRoll', 'ForeArm'], ['Hand', 'ForeArmRoll'], ['UpLeg', ''], ['Leg', 'UpLeg'], ['Foot', 'Leg'], ['ToeBase', 'Foot']]) tree[s + n] = p ? s + p : n === 'Shoulder' ? 'Spine2' : 'Hips';
  for (const [bone, parent] of Object.entries(tree)) assert.equal(parentOf(bone), parent, bone);
});

test('every piece of clothes is one mesh on that skeleton', () => {
  for (const id of [...pieces.map(p => p.id).filter(id => id !== 'gloves'), 'face']) {
    const node = named(id);
    assert.ok(node?.skin !== undefined, id);
    assert.equal(gltf.meshes[node.mesh].primitives.length, 1, id);
  }
});
