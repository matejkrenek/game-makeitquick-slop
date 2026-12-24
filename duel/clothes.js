// One piece of the clothes of the fighter alone, for the Objects view: it stands on the ground as it is worn. The mask and the gloves have the same choices as in the game
import { createArms, loadModel } from 'engine';
import { Box3, Group, Mesh, Quaternion, Vector3 } from 'three';
import { hands, skins } from '../weapons/glock-19/grips.js';
import { LISTS, settings } from '../ui/settings.js';
import { FIGHTER } from './opponent.js';

const LYING = { thumb: [6, 8, 6, 0, 0], index: [8, 10, 6, 0, 0], middle: [9, 12, 6, 0, 0], ring: [10, 13, 7, 0, 0], little: [11, 14, 8, 0, 0] };   // fingers of an empty glove

// What does not move by itself, in the shape the Objects view takes, see 3d/weapons.js of the engine
function still(root, size, choices = []) {
  return { root, size, at: new Vector3(), moves: [{ id: 'still', name: 'Still' }], choices, play() {}, update() {} };
}

async function gloves() {
  const root = new Group(), arms = await createArms(hands.model);
  let now = skins[0];
  const lie = () => { for (const arm of [arms.right, arms.left]) for (const o of arm.meshes) if (o.name === 'sleeve') o.visible = false; };
  root.add(arms.root);
  [[arms.right, 1], [arms.left, -1]].forEach(([arm, side]) => arm.set({ at: new Vector3(0.085 * side, 0.036, 0.09), turn: new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -0.12 * side), fingers: LYING }));
  lie();
  return still(root, [0.36, 0.08, 0.3], [{ name: 'Gloves', options: skins, get: () => now.id, pick(id) { now = skins.find(s => s.id === id); arms.wear(now.model).then(lie); } }]);
}

export async function createPiece(id) {
  if (id === 'gloves') return gloves();
  const root = new Group(), worn = (await loadModel(FIGHTER.model)).part(id), mesh = new Mesh(worn.geometry, id === 'mask' ? worn.material.clone() : worn.material);   // without the skeleton it keeps the shape in which it was made
  mesh.castShadow = mesh.receiveShadow = true;
  const box = new Box3().setFromBufferAttribute(mesh.geometry.attributes.position), middle = box.getCenter(new Vector3());
  mesh.position.set(-middle.x, -box.min.y, -middle.z);
  root.add(mesh);
  if (id !== 'mask') return still(root, box.getSize(new Vector3()).toArray());
  settings.on(now => mesh.material.color.set(now.hood));
  return still(root, box.getSize(new Vector3()).toArray(), [{ name: 'Colour', options: Object.entries(LISTS.hood).map(([id, name]) => ({ id, name })), get: () => settings.now.hood, pick: id => settings.set('hood', id) }]);
}
