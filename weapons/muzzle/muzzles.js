// Things that are screwed on the end of a barrel, as options for `muzzles` in range/weapons.js and for `attachments` in project.js. What they do to a shot is in devices.js, see "Things on the muzzle" in the README.
// The models are in one file by tools/blender/muzzle.py, one group for each. Zero is the middle of the end of the barrel, muzzle to -Z, up +Y. They hang on the barrel, so they tilt and go back a little with it at every shot
import { loadModel } from 'engine';
import { Group } from 'three';
import { STATS } from '../stats.js';
import { DEVICES, LONG, STOCKED } from './devices.js';

const MODEL = new URL('../../models/muzzle.gltf.json', import.meta.url).href, LONGER = new URL('../../models/muzzle-long.gltf.json', import.meta.url).href;
const REACH = 0.17;   // m, how long the Glock is without it, for the pose

// id = the group in the model and the name in DEVICES, sound = id of the shot through it, none = that of the weapon, also = a sound heard with it,
// grip = grip of the left hand that turns it, its part is `muzzle_hand`, turns = how many turns it takes, model = its own file, at = the middle of the end of the barrel from the zero of the part `barrel`, reach = m, how long the weapon is without it,
// device = what it does, thread = the part of the model that is the end of the barrel, hide = parts of the weapon it takes the place of, held and belt = where the weapon and the thing are while the hand works, see range/fitting.js
export function screwed({ id, name, sound, also, grip = 'muzzle-short', turns = 3, model = MODEL, at = [0, 0.0145, -0.0917], reach = REACH, device = DEVICES[id], thread = 'muzzle_thread', hide, held, belt }) {
  return {
    id, name, parent: 'barrel', at, device, stats: STATS[id], muzzle: id + '_front', sound, also, grip, turns, hide, held, belt, files: [model], pose: { length: reach + device.long },
    // The end of the barrel stays where it is, the group `body` is what is screwed on it. The hand holds the empty group `muzzle_hand`, so that it can let go and turn back, see range/fitting.js
    async build() {
      const file = await loadModel(model), root = new Group(), body = new Group(), hand = new Group();
      body.name = 'body'; hand.name = 'muzzle_hand';
      body.add(file.part(id));
      root.add(file.part(thread), body, hand);
      return root;
    }
  };
}
// All of them for one weapon, place = { at, reach } when they are not those of the Glock
const muzzlesOf = ({ devices = DEVICES, ...place } = {}) => [
  screwed({ id: 'suppressor', name: 'Suppressor', sound: 'quiet-fire', device: devices.suppressor, grip: 'suppressor', turns: 4, ...place }),
  screwed({ id: 'compensator', name: 'Compensator', sound: 'compensator-fire', device: devices.compensator, ...place }),
  screwed({ id: 'brake', name: 'Muzzle brake', sound: 'brake-fire', device: devices.brake, ...place }),
  screwed({ id: 'weight', name: 'Match weight', sound: 'weight-fire', device: devices.weight, ...place })
];
export const pistolMuzzles = muzzlesOf(), coltMuzzles = muzzlesOf({ at: [0, 0.013, -0.1146], reach: 0.19 }), macMuzzles = muzzlesOf({ at: [0, 0, -0.146], reach: 0.17 });
export const mp5Muzzles = muzzlesOf({ at: [0, 0, -0.2245], reach: 0.225, devices: STOCKED, held: [[0.02, 0.62, 0.3], [0.08, -0.04, 0.12], 0.6], belt: [-0.14, -0.32, 0.35] });

// The shotgun and rifles have their own, a longer weapon comes further back to the hand. place = { at, reach }, and { hide } of a rifle: its own nut
const far = { model: LONGER, held: [[0.02, 0.62, 0.3], [0.13, -0.06, 0.3], 0.7], belt: [-0.12, -0.3, 0.5] };
export const shotgunMuzzles = place => [
  screwed({ id: 'choke', name: 'Choke', sound: 'choke-fire', device: LONG.choke, thread: 'thread_shotgun', ...far, ...place }),
  screwed({ id: 'duckbill', name: 'Duckbill', sound: 'duckbill-fire', device: LONG.duckbill, thread: 'thread_shotgun', ...far, ...place })
];
export const rifleMuzzles = place => [screwed({ id: 'brake', name: 'Muzzle brake', sound: 'brake-fire', device: LONG.brake, thread: 'thread_rifle', ...far, ...place })];
export const pumpMuzzles = shotgunMuzzles({ at: [0, 0, -0.444], reach: 0.44 }), saigaMuzzles = shotgunMuzzles({ at: [0, 0, -0.43], reach: 0.43 }), akMuzzles = rifleMuzzles({ at: [0, 0, -0.4139], reach: 0.42, hide: ['muzzle_nut'] }), m4Muzzles = rifleMuzzles({ at: [0, 0, -0.367], reach: 0.375, hide: ['flash_hider'] });

// The Objects view
const part = (id, name, note, away, more) => ({ id, name, note, away, group: 'parts', ...more });
const alone = (id, name, parts, more) => ({ id, name, row: { table: 'attachments', id: 'muzzle-' + id }, model: MODEL, only: id, width: 0.0145, side: 'Left', groups: { parts: 'Parts' }, parts, ...more });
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
  ]),
  alone('choke', 'Choke', [
    part('choke_body', 'Body', 'It gets narrower inside and presses the pellets together, so they stay close to each other much further. The holes let gas out.'),
    part('choke_band', 'Band', 'Brass, only for looks.', [0, 0.03, 0])
  ], { model: LONGER }),
  alone('duckbill', 'Duckbill', [part('duckbill_body', 'Body', 'The pellets are pressed flat between its jaws, so they go out in a wide row instead of a circle.')], { model: LONGER, width: 0.0255 }),
  { ...alone('brake', 'Rifle muzzle brake', [part('brake_body', 'Body', 'Two rooms open to the sides. Gas hits their front walls and pulls the rifle forward, so it kicks less. Very loud.')], { model: LONGER }), id: 'rifle-brake' }
];
