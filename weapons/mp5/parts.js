// Parts of the MP5 model for the Objects view (format in engine/3d/weapons.js). `id` is the name of the node in models/mp5.gltf.json, made by tools/blender/mp5.py.
// Metres, muzzle to -Z, up +Y, shooter's right +X. Zero is on the bore axis at the back of the chamber. How they move is in mechanics.js.
// - bolt_carrier, bolt and recoil_spring slide along Z and nobody sees more of them than what the port shows. cocking_handle slides too, but only with a hand, and turns about Z into its notch
// - trigger, hammer, selector and mag_catch turn about X in their origins
// - the magazine is curved and leaves along its curve, the rounds stand on the empty nodes mag_round_01 (top) to mag_round_30
// - empty nodes socket_muzzle, socket_chamber, socket_eject, socket_mag are places for effects and hands, socket_sight is on the top of the receiver for other sights
import { magazinePose } from 'engine';
import { mechanics } from './mechanics.js';

const base = new URL('../../models/', import.meta.url).href;
const part = (id, group, name, note, away, more) => ({ id, group, name, note, away, ...more });

export const mp5 = {
  id: 'mp5', name: 'MP5',
  model: base + 'mp5.gltf.json', round: base + 'round-9mm.gltf.json',
  width: 0.02,
  groups: { receiver: 'Receiver', bolt: 'Bolt and barrel', lock: 'Trigger and levers', plastic: 'Plastic', magazine: 'Magazine' },
  parts: [
    part('receiver', 'receiver', 'Receiver', 'Pressed from one steel sheet. The long presses on its sides guide the bolt.'),
    part('cocking_tube', 'receiver', 'Cocking tube', 'The handle runs in its slot. The notch at the back of the slot holds the bolt open.', [0, 0.04, -0.03]),
    part('cocking_handle', 'receiver', 'Cocking handle', 'It moves only with a hand. Hung in its notch, one slap sends it home.', [-0.06, 0.04, 0], { whole: true }),
    part('front_base', 'receiver', 'Front sight base', 'Holds the end of the cocking tube on the barrel.', [0, 0, -0.06]),
    part('front_sight', 'receiver', 'Front sight', 'A post in a round hood. The hood sits in the ring of the rear sight, so the eye centres it by itself.', [0, 0.03, 0]),
    part('rear_sight', 'receiver', 'Rear sight', 'A drum with holes of several sizes.', [0, 0.05, 0]),
    part('pins', 'receiver', 'Pins', 'Pushed out by hand, then it falls into its halves.', [0.05, 0, 0], { whole: true }),
    part('bolt_carrier', 'bolt', 'Bolt carrier', 'The heavy part. Its long tube reaches over the barrel to the cocking handle.', [0, 0.1, 0], { whole: true }),
    part('bolt', 'bolt', 'Bolt head', 'Two rollers in it hold back until the bullet is gone, that is why it shoots so calmly.', [0, 0.1, -0.04], { whole: true }),
    part('recoil_spring', 'bolt', 'Recoil spring', 'Returns the bolt forward.', [0, 0.1, 0.07], { whole: true }),
    part('recoil_guide', 'bolt', 'Spring guide', 'Keeps the spring straight.', [0, 0.1, 0.12], { whole: true }),
    part('barrel', 'bolt', 'Barrel', '225 mm long. Three lugs at its end take a suppressor.', [0, 0, -0.13]),
    part('trigger', 'lock', 'Trigger', 'Lets the hammer go.', [0, -0.05, -0.01], { whole: true }),
    part('hammer', 'lock', 'Hammer', 'Hits the firing pin, the bolt cocks it again.', [0, 0.07, 0.03], { whole: true }),
    part('selector', 'lock', 'Selector', 'Safe, single shots, automatic fire. There is a lever for each thumb.', [-0.05, 0, 0], { whole: true }),
    part('mag_catch', 'lock', 'Magazine catch', 'A paddle behind the magazine, the thumb pushes it forward.', [0, -0.05, -0.01], { whole: true }),
    part('grip', 'plastic', 'Trigger housing', 'One piece with the grip and the guard. The whole lock is in it.', [0, -0.06, 0.02]),
    part('handguard', 'plastic', 'Handguard', 'Wide, so that it stays cool and fills the hand.', [0, -0.05, -0.02]),
    part('front_cap', 'plastic', 'Handguard cap', 'Holds the front of the handguard.', [0, -0.03, -0.05]),
    part('stock', 'plastic', 'Stock', 'Fixed. Without it the spring would fly out.', [0, 0, 0.09]),
    part('butt_pad', 'plastic', 'Butt pad', 'Rubber that does not slip on the shoulder.', [0, 0, 0.13]),
    part('magazine', 'magazine', 'Magazine', 'Thirty rounds in two columns. The curve helps tapered cases up.', [0, -0.13, -0.02]),
    part('mag_body', 'magazine', 'Magazine body', 'Steel sheet with one wide press along it.'),
    part('mag_follower', 'magazine', 'Follower', 'Lifts the rounds.', undefined, { whole: true }),
    part('mag_spring', 'magazine', 'Magazine spring', 'Pushes the follower up.', undefined, { whole: true }),
    part('mag_floor', 'magazine', 'Floor plate', 'Closes the magazine at the bottom.', [0, -0.02, -0.01]),
    part('markings_receiver', 'receiver', 'Writing on the receiver', '', undefined, { layer: 'markings' }),
    part('markings_safe', 'plastic', 'White letter', '', undefined, { layer: 'markings' }),
    part('markings_fire', 'plastic', 'Red letters', '', undefined, { layer: 'markings' })
  ]
};

// The same thing on its own. The round and its case are those of the Glock
export const mp5Magazine = {
  id: 'mp5-magazine', name: 'MP5 magazine', model: mp5.model, round: mp5.round, only: 'magazine', width: 0.0145, side: 'Right',
  groups: { magazine: 'Parts' }, parts: mp5.parts.filter(p => p.group === 'magazine' && p.id !== 'magazine'),
  fill: { name: 'Rounds', max: 30, start: 30, pose: n => magazinePose(mechanics, { rounds: Array.from({ length: n }, () => ({ kind: 'live' })), hand: null, rise: 0 }) }
};
