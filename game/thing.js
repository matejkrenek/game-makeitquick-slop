// Anything from a crate in 3D, to be looked at: weapons, things for them, gloves and clothes.
//   const root = await buildThing(item)   // item of collection/items.js. Its size and place are those of the model
import * as THREE from 'three';
import { dye, loadModel, loadPicture } from 'engine';
import { bootColours, boots, bootsOf } from '../duel/boots.js';
import { together } from '../duel/clothes.js';
import { NONE, hatOf, hats } from '../duel/hats.js';
import { maskOf, masks } from '../duel/masks.js';
import { topOf, tops } from '../duel/tops.js';
import { TROUSER_SPOTS, trousers, trousersOf } from '../duel/trousers.js';
import { coloursOf } from '../duel/wardrobe.js';
import { FITS, loadout } from '../range/loadout.js';
import { carried } from '../range/weapons.js';
import { settings } from '../ui/settings.js';
import { finishOf } from '../weapons/finishes.js';
import { hands, skins } from '../weapons/glock-19/grips.js';
import { assemble } from './showcase.js';

// kind of a piece: its mesh in the model, the kind of its colour, and how it is dyed
const PIECES = {
  mask: { list: masks, find: maskOf, part: 'mask', colour: 'hood' },
  hat: { list: hats, find: id => hatOf(id === NONE ? hats[0].id : id), part: 'cap', colour: 'cap' },
  top: { list: tops, find: topOf, part: 'shirt', colour: 'shirt', dress: (m, one, c) => dye(m, one.dyed ? coloursOf(c) : null, one.spots) },
  legs: { list: trousers, find: trousersOf, part: 'trousers', colour: 'trousers', dress: (m, one, c) => dye(m, one.dyed ? coloursOf(c) : null, TROUSER_SPOTS) },
  shoes: { list: boots, find: bootsOf, part: 'boots', colour: 'boots', dress: (m, one, c) => dye(m, bootColours(one, c), one.spots) }
};

async function clothes(kind, id, colour) {
  const { find, part, dress = (m, one, c) => dye(m, one.dyed ? coloursOf(c) : null) } = PIECES[kind], one = find(id), { geometry, material } = (await loadModel(one.piece.model)).part(part);
  const mesh = new THREE.Mesh(kind === 'shoes' ? together(geometry) : geometry, material.clone());
  if (one.piece.map) mesh.material.map = await loadPicture(one.piece.map);
  dress(mesh.material, one, colour);
  mesh.rotation.y = Math.PI;   // people look to -Z, here to the one who opened it
  return new THREE.Group().add(mesh);
}
async function glove(id) {
  const { model, map } = skins.find(s => s.id === id), { root } = await loadModel(model ?? hands.model), group = new THREE.Group().add(root), colours = map && await loadPicture(map);
  root.traverse(o => { if (o.isSkinnedMesh) o.frustumCulled = false; if (o.name === 'sleeve') o.visible = false; if (colours && o.name === 'glove') o.material = Object.assign(o.material.clone(), { map: colours }); });
  root.rotation.x = 1.25;   // its back to the eyes, fingers up
  return group;
}
// Iron sights stand far apart on a weapon, here the front one comes to the rear one, as on their cards by tools/ui/gear.mjs
function near(root) {
  root.updateMatrixWorld(true);
  const all = name => { const list = []; root.traverse(o => { if (name.test(o.name) && !name.test(o.parent?.name ?? '')) list.push(o); }); return list; }, reach = list => list.reduce((b, o) => b.expandByObject(o), new THREE.Box3()), front = all(/_front(_light)?$/), rear = all(/_rear(_light)?$/);
  if (front.length && rear.length) { const by = reach(rear).min.z - reach(front).max.z - 0.004; for (const o of front) o.position.z += by; }
  return root;
}
let seen = null;   // the last weapon, its pictures are given back when there is another one
export async function buildThing({ kind, value, takes }) {
  if (kind === 'weapon' || kind === 'finish') {   // a finish is seen on the pistol of the player
    seen?.coat.dispose(); seen?.close();
    seen = await assemble(kind === 'weapon' ? carried.find(w => w.id === value) : loadout.weapon('pistol'));
    await seen.show();
    if (kind === 'finish') await seen.coat.put(finishOf(value));
    return seen.root;
  }
  if (FITS[kind]) return near(await carried.find(w => takes.includes(w.id))[FITS[kind]].find(o => o.id === value).build());
  if (kind === 'gloves') return glove(value);
  if (PIECES[kind]) return clothes(kind, value, settings.now[PIECES[kind].colour]);
  // A colour is shown on the piece the player wears, or on the first one that takes colours
  const [of, { find, list }] = Object.entries(PIECES).find(([, p]) => p.colour === kind), worn = find(settings.now[of]);
  return clothes(of, (worn.dyed ? worn : list.find(o => o.dyed)).id, value);
}
