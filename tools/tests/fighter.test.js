// The model of the fighter has the skeleton that the engine moves and all pieces of clothes that the Objects view shows
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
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

test('the head has bones for the eyes, lids and brows, see 3d/eyes.js of the engine', () => {
  for (const s of ['Right', 'Left']) for (const n of ['Eye', 'EyelidUpper', 'EyelidLower', 'Brow']) assert.equal(parentOf(s + n), 'Head', s + n);
});

test('everything that has a colour of its own is a mesh that can be painted, and shirt and trousers share the places of the spots', () => {
  for (const name of ['shirt', 'trousers', 'boots', 'mask', 'cap', 'face', 'eyes']) assert.ok(named(name), name);
  const material = id => gltf.meshes[named(id).mesh].primitives[0].material;
  assert.equal(material('shirt'), material('trousers'));
  for (const name of ['fighter-spots', 'arm-spots']) assert.ok(existsSync(new URL(`../../models/${name}.webp`, import.meta.url)));
});
