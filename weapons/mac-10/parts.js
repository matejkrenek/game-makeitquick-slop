// Parts of the MAC-10 model for the Objects view (format in engine/3d/weapons.js). `id` is the name of the node in models/mac-10.gltf.json, made by tools/blender/mac10.py.
// Metres, muzzle to -Z, up +Y, shooter's right +X. Zero is on the bore axis at the back of the chamber. How they move is in mechanics.js.
// - bolt slides along Z and the cocking knob with it, recoil_spring shortens by scale Z from its rear end, trigger, sear, selector and mag_catch turn about X in their origins. The model has the bolt in front
// - magazine goes straight up into the grip. The rounds stand on the empty nodes mag_round_01 (top) to mag_round_30 in two columns
// - empty nodes socket_muzzle, socket_chamber, socket_eject, socket_mag are places for effects and hands
import { magazinePose } from 'engine';
import { mechanics } from './mechanics.js';

const base = new URL('../../models/', import.meta.url).href;
const part = (id, group, name, note, away, more) => ({ id, group, name, note, away, ...more });

export const mac10 = {
  id: 'mac-10', name: 'MAC-10',
  model: base + 'mac-10.gltf.json', round: base + 'round-45.gltf.json',
  width: 0.024,
  groups: { receiver: 'Receiver', bolt: 'Bolt and barrel', lock: 'Trigger and levers', magazine: 'Magazine' },
  parts: [
    part('upper_receiver', 'receiver', 'Upper receiver', 'A box folded from steel sheet. The bolt runs inside it, the cases fly out of its window.', [0, 0.09, 0]),
    part('front_sight', 'receiver', 'Front sight', 'A post between two ears.', [0, 0.025, 0]),
    part('rear_sight', 'receiver', 'Rear sight', 'A plate with a hole to look through.', [0, 0.025, 0]),
    part('lower_receiver', 'receiver', 'Lower receiver', 'One piece with the grip. The magazine goes through the grip, that makes the weapon so short.'),
    part('trigger_guard', 'receiver', 'Trigger guard', 'A bent strap.', [0, -0.03, -0.01]),
    part('grip_back', 'receiver', 'Back of the grip', 'Black plastic that fills the palm.', [0, -0.005, 0.05]),
    part('end_plate', 'receiver', 'End plate', 'Closes the box where a wire stock would be.', [0, 0, 0.05]),
    part('pins', 'receiver', 'Pins', 'Hold both halves together and the levers in them.', undefined, { whole: true }),
    part('bolt', 'bolt', 'Bolt', 'A heavy block that goes around the back of the barrel. It waits at the back, a pull of the trigger throws it forward and it fires the round as it closes.', [0, 0.05, 0], { whole: true }),
    part('cocking_knob', 'bolt', 'Cocking knob', 'The hand pulls the bolt back by it. The eye looks through its notch over the sights.', [0, 0.065, 0], { whole: true }),
    part('barrel', 'bolt', 'Barrel', 'It stands still. The thread at its end takes a suppressor.', [0, 0, -0.12]),
    part('recoil_spring', 'bolt', 'Recoil spring', 'Throws the bolt forward.', [0, 0.02, 0.1], { whole: true }),
    part('recoil_guide', 'bolt', 'Spring guide', 'Keeps the spring straight.', [0, 0.02, 0.15], { whole: true }),
    part('trigger', 'lock', 'Trigger', 'Pushes the sear down.', [0, -0.035, -0.03], { whole: true }),
    part('sear', 'lock', 'Sear', 'Holds the bolt back until the trigger lets it go.', [-0.05, 0.01, 0], { whole: true }),
    part('selector', 'lock', 'Fire selector', 'Single shots or automatic fire.', [-0.035, 0, 0], { whole: true }),
    part('safety', 'lock', 'Safety', 'A slide in front of the trigger. Here it is forward, ready to shoot.', [0, -0.02, -0.04], { whole: true }),
    part('mag_catch', 'lock', 'Magazine catch', 'A lever at the heel of the grip.', [0, -0.015, 0.045], { whole: true }),
    part('magazine', 'magazine', 'Magazine', 'Thirty thick rounds in two columns.', [0, -0.16, 0]),
    part('mag_body', 'magazine', 'Magazine body', 'Steel sheet with long presses, holes at the back to count the rounds.'),
    part('mag_follower', 'magazine', 'Follower', 'Lifts the rounds.', [0, 0.04, 0], { whole: true }),
    part('mag_spring', 'magazine', 'Magazine spring', 'Pushes the follower up, harder with every round.', undefined, { whole: true }),
    part('mag_floor', 'magazine', 'Floor plate', 'Closes the magazine at the bottom.', [0, -0.022, 0]),
    part('markings_receiver', 'receiver', 'Writing on the receiver', '', undefined, { layer: 'markings' })
  ]
};

// The same thing on its own. The round and its case are those of the Colt
export const mac10Magazine = {
  id: 'mac-10-magazine', name: 'MAC-10 magazine', model: mac10.model, round: mac10.round, only: 'magazine', width: 0.014, side: 'Right',
  groups: { magazine: 'Parts' }, parts: mac10.parts.filter(p => p.group === 'magazine' && p.id !== 'magazine'),
  fill: { name: 'Rounds', max: 30, start: 30, pose: n => magazinePose(mechanics, { rounds: Array.from({ length: n }, () => ({ kind: 'live' })), hand: null, rise: 0 }) }
};
