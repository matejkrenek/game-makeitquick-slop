// One piece of the clothes of the fighter alone, for the Objects view: it stands on the ground as it is worn. The mask, the hats, the trousers, the boots and the gloves have the same choices as in the game
import { createArms, dye, loadModel } from 'engine';
import { Box3, Group, Mesh, Quaternion, Vector3 } from 'three';
import { hands, skins } from '../weapons/glock-19/grips.js';
import { LISTS, settings } from '../ui/settings.js';
import { bootColours, boots } from './boots.js';
import { hats } from './hats.js';
import { masks } from './masks.js';
import { FIGHTER } from './opponent.js';
import { TROUSER_SPOTS, trousers } from './trousers.js';
import { coloursOf } from './wardrobe.js';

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

// A pair of boots side by side, not as far apart as the feet of somebody who stands
function together(worn) {
  const geometry = worn.clone(), at = geometry.attributes.position;
  let inner = Infinity;
  for (let i = 0; i < at.count; i++) inner = Math.min(inner, Math.abs(at.getX(i)));
  for (let i = 0; i < at.count; i++) at.setX(i, at.getX(i) - Math.sign(at.getX(i)) * (inner - 0.015));
  return geometry;
}

// What has models of its own with skins, those that can be dyed in the colour of the player: list = { id, name, dyed, model }, part = its mesh, key = the setting with the colour, size = room for the largest one, m.
// spots = its picture of camouflage, shape(geometry) = how it lies here, dress(material, skin, colour) = how it is dyed when that is not all
async function skinned(list, part, key, size, { spots, shape = g => g, dress = (material, skin, colour) => dye(material, skin.dyed ? coloursOf(colour) : null, spots) } = {}) {
  const root = new Group();
  let now = list[0], mesh = null, turn = 0;
  const paint = () => dress(mesh.material, now, settings.now[key]);
  async function put(id) {
    now = list.find(o => o.id === id) ?? list[0];
    const mine = ++turn, { geometry, material } = (await loadModel(now.model)).part(part);
    if (mine !== turn) return;
    mesh?.removeFromParent(); mesh?.material.dispose();
    mesh = new Mesh(shape(geometry), material.clone());
    mesh.castShadow = mesh.receiveShadow = true;
    const box = new Box3().setFromBufferAttribute(mesh.geometry.attributes.position), middle = box.getCenter(new Vector3());
    mesh.position.set(-middle.x, -box.min.y, -middle.z); root.add(mesh);
    paint();
  }
  await put(now.id);
  settings.on(paint);
  return still(root, size, [
    { name: 'Skin', options: list, get: () => now.id, pick: put },
    { name: 'Colour', options: Object.entries(LISTS[key]).map(([id, name]) => ({ id, name })), get: () => settings.now[key], pick: id => settings.set(key, id) }
  ]);
}

export async function createPiece(id) {
  if (id === 'gloves') return gloves();
  if (id === 'mask') return skinned(masks, 'mask', 'hood', [0.24, 0.38, 0.28]);
  if (id === 'cap') return skinned(hats, 'cap', 'cap', [0.34, 0.24, 0.36]);
  if (id === 'trousers') return skinned(trousers, 'trousers', 'trousers', [0.6, 0.95, 0.4], { spots: TROUSER_SPOTS });
  if (id === 'boots') return skinned(boots, 'boots', 'boots', [0.27, 0.28, 0.36], { shape: together, dress: (material, pair, colour) => dye(material, bootColours(pair, colour), pair.spots) });
  const root = new Group(), worn = (await loadModel(FIGHTER.model)).part(id), mesh = new Mesh(worn.geometry, worn.material.clone());   // without the skeleton it keeps the shape in which it was made
  const tint = FIGHTER.tint[id];
  if (tint) dye(mesh.material, tint, FIGHTER.spots[id]);
  mesh.castShadow = mesh.receiveShadow = true;
  const box = new Box3().setFromBufferAttribute(mesh.geometry.attributes.position), middle = box.getCenter(new Vector3());
  mesh.position.set(-middle.x, -box.min.y, -middle.z);
  root.add(mesh);
  return still(root, box.getSize(new Vector3()).multiplyScalar(1.15).toArray());   // with some air around it in the picture
}
