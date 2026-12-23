// Parts of the pump shotgun for the Objects view (format in engine/3d/weapons.js). `id` is the name of the node in models/pump-shotgun.gltf.json, made by tools/blender/shotgun.py.
// Metres, muzzle to -Z, up +Y, shooter's right +X. Zero is on the bore axis at the back of the chamber. How they move is in mechanics.js.
// - action_bars with the forend and bolt slide along Z, trigger, hammer and lifter turn about X in their origins
// - shells stand on the empty nodes mag_round_01 (the next one) to mag_round_06 along the tube, the one in the hand is round_load, made by the engine
const base = new URL('../../models/', import.meta.url).href;
const part = (id, group, name, note, away, more) => ({ id, group, name, note, away, ...more });

export const pumpShotgun = {
  id: 'pump-shotgun', name: 'Remington 870',
  model: base + 'pump-shotgun.gltf.json', round: base + 'shell-12.gltf.json',
  width: 0.023,
  groups: { receiver: 'Receiver', action: 'Pump and bolt', barrel: 'Barrel', magazine: 'Magazine tube', wood: 'Stock' },
  parts: [
    part('receiver', 'receiver', 'Receiver', 'Milled from one block of steel. Hulls fly out on the right, shells go in from below.'),
    part('trigger_guard', 'receiver', 'Trigger guard', 'The whole trigger group comes out with it after two pins.', [0, -0.06, 0.01], { whole: true }),
    part('trigger', 'receiver', 'Trigger', 'Lets the hammer go. It must come back forward before the next shot.', [0, -0.03, -0.02], { whole: true }),
    part('hammer', 'receiver', 'Hammer', 'Hits the firing pin. The bolt cocks it on its way back.', [0, 0.07, 0.03], { whole: true }),
    part('safety', 'receiver', 'Safety', 'A button across the guard.', [0.05, 0, 0], { whole: true }),
    part('slide_release', 'receiver', 'Action release', 'Opens the action without a shot.', [-0.05, 0, 0], { whole: true }),
    part('action_bars', 'action', 'Action bars', 'Two bars tie the forend to the bolt, so it does not twist.', [0, -0.09, 0], { whole: true }),
    part('forend', 'action', 'Forend', 'The left hand pulls it back and pushes it forward. Ribs keep a wet glove from slipping.', [0, -0.05, 0]),
    part('bolt', 'action', 'Bolt', 'A block inside of it locks into the barrel. Its claw pulls the hull out.', [0, 0.08, 0.02], { whole: true }),
    part('lifter', 'action', 'Lifter', 'Brings a shell from the tube up in front of the bolt and closes the port below.', [0, -0.11, 0.02], { whole: true }),
    part('barrel', 'barrel', 'Barrel', 'Smooth inside, 444 mm long. The ring holds it on the tube.', [0, 0.05, -0.12]),
    part('front_sight', 'barrel', 'Sight', 'All there is to aim with, over the flat top of the receiver.', [0, 0.02, 0]),
    part('bead', 'barrel', 'Brass bead', 'Easy to find in a hurry.', [0, 0.035, 0], { whole: true }),
    part('magazine', 'magazine', 'Magazine tube', 'Six shells one behind another.', [0, -0.05, -0.12]),
    part('mag_tube', 'magazine', 'Tube', 'Longer than on a hunting gun.'),
    part('mag_cap', 'magazine', 'Cap', 'Unscrew it and the barrel comes off.', [0, 0, -0.05]),
    part('mag_follower', 'magazine', 'Follower', 'Orange, so that an empty tube is seen at once.', undefined, { whole: true }),
    part('mag_spring', 'magazine', 'Magazine spring', 'Pushes shells back to the lifter.', undefined, { whole: true }),
    part('stock', 'wood', 'Stock', 'Oiled walnut with pressed diamonds where the hand is.', [0, 0, 0.09]),
    part('recoil_pad', 'wood', 'Recoil pad', 'Rubber. It is needed.', [0, 0, 0.13]),
    part('markings_receiver', 'receiver', 'Writing on the receiver', '', undefined, { layer: 'markings' })
  ]
};

export const shell12 = {
  id: 'shell-12', name: '12 gauge shell, Remington 870', model: pumpShotgun.round, without: ['case_fired'], width: 0.011, side: 'Right',
  groups: { round: 'Parts' },
  parts: [
    part('case', 'round', 'Hull', 'Plastic in a brass base, folded shut in front.', [0, 0, 0]),
    part('primer', 'round', 'Primer', 'The firing pin hits it and it lights the powder.', [0, 0, 0.016]),
    part('bullet', 'round', 'Pellet', 'Nine of these fly out at once.', [0, 0, -0.05])
  ]
};
export const firedShell12 = { id: 'case-12', name: '12 gauge fired hull, Remington 870', model: pumpShotgun.round, only: 'case_fired', width: 0.011, side: 'Right' };
