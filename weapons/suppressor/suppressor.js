// The suppressor for the Glock 19. Model by tools/blender/suppressor.py, what it does to a shot is worked out by 3d/suppressor.js of the engine from the numbers here and `body` in shooting.js of the weapon.
// Zero is the middle of the end of the barrel, muzzle to -Z, up +Y. It hangs on the barrel, so it tilts and goes back a little with it at every shot
import { loadModel } from 'engine';
import { Group } from 'three';

const model = new URL('../../models/suppressor.gltf.json', import.meta.url).href;
const part = (id, name, note, away, more) => ({ id, name, note, away, group: 'parts', ...more });
const MUZZLE = [0, 0.0145, -0.0917];   // from the zero of the barrel
export const LONG = 0.138;

export const spec = {
  mass: 0.23, reach: 0.275,   // kg, m from the wrist to its middle
  quiet: 30,                  // dB
  keeps: 0.7, gain: 0.01,     // of the push of the gas and of the speed of the bullet
  sag: 0.0006,                // rad: hits lie 6 mm lower at 10 m
  back: 2.2, warm: 40
};
// The end of the barrel stays where it is, the group `body` is what is screwed on it. The hand holds the empty group `suppressor_hand`, so that it can let go and turn back, see range/fitting.js
async function build() {
  const { root } = await loadModel(model), body = new Group(), hand = new Group();
  body.name = 'body'; hand.name = 'suppressor_hand';
  body.add(...root.children.filter(o => o.name !== 'suppressor_thread'));
  root.add(body, hand);
  return root;
}
export const glockSuppressors = [{
  id: 'quiet', name: 'Suppressor', parent: 'barrel', at: MUZZLE, build,
  suppressor: spec, muzzle: 'socket_front', sound: 'quiet-fire', pose: { length: 0.17 + LONG }
}];

// The Objects view
export const suppressorObject = {
  id: 'suppressor', name: 'Suppressor', model, width: 0.0145, side: 'Left', groups: { parts: 'Parts' },
  parts: [
    part('suppressor_mount', 'Mount', 'The ribbed ring the fingers turn. It is screwed on the end of the barrel.', [0, 0, 0.03]),
    part('suppressor_tube', 'Tube', 'The gas has room to grow and cool down here, so it leaves slowly and quietly. It gets hot quickly.'),
    part('suppressor_inside', 'Walls inside', 'They break the gas up on its way. The bullet flies through the middle and touches nothing.', [0, -0.045, 0]),
    part('suppressor_cap', 'Front cap', 'Closes the tube.', [0, 0, -0.03]),
    part('suppressor_thread', 'End of the barrel', 'Belongs to the barrel. Seen only while the suppressor is not on.', [0, 0, 0.06]),
    part('markings_suppressor', 'Writing', '', undefined, { layer: 'markings' })
  ]
};
