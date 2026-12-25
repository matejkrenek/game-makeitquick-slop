// Things that are screwed on the end of a barrel, as options for `muzzles` in range/weapons.js and for `attachments` in project.js. What they do to a shot is in devices.js, see "Things on the muzzle" in the README.
// The models are in one file by tools/blender/muzzle.py, one group for each. Zero is the middle of the end of the barrel, muzzle to -Z, up +Y. They hang on the barrel, so they tilt and go back a little with it at every shot
import { loadModel } from 'engine';
import { Group } from 'three';
import { STATS } from '../stats.js';
import { DEVICES } from './devices.js';

const MODEL = new URL('../../models/muzzle.gltf.json', import.meta.url).href;
const REACH = 0.17;   // m, how long the Glock is without it, for the pose

// id = the group in the model and the name in DEVICES, sound = id of the shot through it, none = that of the weapon, also = a sound heard with it,
// grip = grip of the left hand that turns it, its part is `muzzle_hand`, turns = how many turns it takes, model = its own file, at = the middle of the end of the barrel from the zero of the part `barrel`, reach = m, how long the weapon is without it
export function screwed({ id, name, sound, also, grip = 'muzzle-short', turns = 3, model = MODEL, at = [0, 0.0145, -0.0917], reach = REACH }) {
  const device = DEVICES[id];
  return {
    id, name, parent: 'barrel', at, device, stats: STATS[id], muzzle: id + '_front', sound, also, grip, turns, files: [model], pose: { length: reach + device.long },
    // The end of the barrel stays where it is, the group `body` is what is screwed on it. The hand holds the empty group `muzzle_hand`, so that it can let go and turn back, see range/fitting.js
    async build() {
      const file = await loadModel(model), root = new Group(), body = new Group(), hand = new Group();
      body.name = 'body'; hand.name = 'muzzle_hand';
      body.add(file.part(id));
      root.add(file.part('muzzle_thread'), body, hand);
      return root;
    }
  };
}
// All of them for one weapon, place = { at, reach } when they are not those of the Glock
const muzzlesOf = place => [
  screwed({ id: 'suppressor', name: 'Suppressor', sound: 'quiet-fire', grip: 'suppressor', turns: 4, ...place }),
  screwed({ id: 'compensator', name: 'Compensator', sound: 'compensator-fire', ...place }),
  screwed({ id: 'brake', name: 'Muzzle brake', sound: 'brake-fire', ...place }),
  screwed({ id: 'weight', name: 'Match weight', sound: 'weight-fire', ...place })
];
export const pistolMuzzles = muzzlesOf(), coltMuzzles = muzzlesOf({ at: [0, 0.013, -0.1146], reach: 0.19 }), macMuzzles = muzzlesOf({ at: [0, 0, -0.146], reach: 0.17 });

// The Objects view
const part = (id, name, note, away, more) => ({ id, name, note, away, group: 'parts', ...more });
const alone = (id, name, parts) => ({ id, name, row: { table: 'attachments', id: 'muzzle-' + id }, model: MODEL, only: id, width: 0.0145, side: 'Left', groups: { parts: 'Parts' }, parts });
const writing = id => part('markings_' + id, 'Writing', '', undefined, { layer: 'markings' });
export const muzzleObjects = [
  alone('suppressor', 'Suppressor', [
    part('suppressor_mount', 'Mount', 'The ribbed ring the fingers turn. It is screwed on the end of the barrel.', [0, 0, 0.03]),
    part('suppressor_tube', 'Tube', 'The gas has room to grow and cool down here, so it leaves slowly and quietly. It gets hot quickly.'),
    part('suppressor_inside', 'Walls inside', 'They break the gas up on its way. The bullet flies through the middle and touches nothing.', [0, -0.045, 0]),
    part('suppressor_cap', 'Front cap', 'Closes the tube.', [0, 0, -0.03]),
    writing('suppressor')
  ]),
  alone('compensator', 'Compensator', [part('compensator_body', 'Body', 'Gas goes out through the holes on the top and pushes the muzzle down, so it climbs less.'), writing('compensator')]),
  alone('brake', 'Muzzle brake', [part('brake_body', 'Body', 'Gas hits its walls and goes to the sides. That pushes the weapon forward, so it kicks back less, but it is very loud.'), writing('brake')]),
  alone('weight', 'Match weight', [
    part('weight_body', 'Body', 'Heavy metal. The hands shake less with it and bullets go closer together, but the weapon is slower.'),
    part('weight_bands', 'Bands', 'Brass, only for looks.', [0, 0.03, 0])
  ])
];
