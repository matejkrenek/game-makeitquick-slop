// Parts of the M249 model for the Objects view (format in engine/3d/weapons.js). `id` is the name of the node in models/m249.gltf.json, made by tools/blender/m249.py.
// Metres, muzzle to -Z, up +Y, shooter's right +X. Zero is on the bore axis at the front of the closed bolt. How they move is in mechanics.js.
// - bolt and recoil_spring slide along Z, and so does charging_handle, alone and only with a hand. feed_cover opens about X in its hinge, trigger, sear and mag_catch turn about X in their origins
// - magazine is the box with the belt. Rounds stand on the empty nodes mag_round_01 (in the tray under the cover) to mag_round_14 (in the mouth of the box), mag_loose_01 to 14 are the same rounds when the belt hangs out of the box
// - empty nodes socket_muzzle, socket_chamber, socket_eject (cases), socket_link (links), socket_mag are places for effects and hands. socket_sight is on the rail of the feed cover for other sights, then hide rear_sight and front_sight
import { ROUNDS } from './mechanics.js';

const base = new URL('../../models/', import.meta.url).href;
const part = (id, group, name, note, away, more) => ({ id, group, name, note, away, ...more });
const SHOWN = 14;
const filled = n => Object.fromEntries(Array.from({ length: SHOWN }, (_, i) => [`mag_round_${String(i + 1).padStart(2, '0')}`, { pos: [0, 0, 0], rot: [0, 0, 0], scale: [1, 1, 1], visible: i < n, kind: 'live' }]));
// Only the end of the belt is seen, the rest is folded in the box
const fill = { name: 'Rounds', max: ROUNDS, start: ROUNDS, pose: filled };

export const m249 = {
  id: 'm249', name: 'M249',
  model: base + 'm249.gltf.json', round: base + 'round-556-link.gltf.json',
  width: 0.02, fill,
  groups: { receiver: 'Receiver', bolt: 'Bolt and spring', barrel: 'Barrel and gas', furniture: 'Grips and stock', magazine: 'Belt and box' },
  parts: [
    part('receiver', 'receiver', 'Receiver', 'Folded from sheet steel, so that it is not even heavier.'),
    part('feed_cover', 'receiver', 'Feed cover', 'Its claws pull the belt to the left by one round with every shot. It opens up when a new belt is laid in.', [0, 0.14, 0.02]),
    part('cover_rail', 'receiver', 'Rail', 'For a sight.', [0, 0.02, 0], { whole: true }),
    part('rear_sight', 'receiver', 'Rear sight', 'A hole to look through, two drums move it.', [0, 0.05, 0.02], { whole: true }),
    part('feed_tray', 'receiver', 'Feed tray', 'The belt lies on it. The bolt pushes a round down through its slot.', [0, 0.075, 0], { whole: true }),
    part('mag_well', 'receiver', 'Magazine well', 'In need it takes a magazine of a rifle instead of a belt.', [-0.05, 0, 0], { whole: true }),
    part('safety', 'receiver', 'Safety', 'A button through the receiver.', [0.05, 0, 0], { whole: true }),
    part('trigger', 'receiver', 'Trigger', 'Draws the sear down for as long as it is held. There are no single shots.', [0, -0.03, -0.02], { whole: true }),
    part('sear', 'receiver', 'Sear', 'Holds the bolt at the back.', [0, -0.02, -0.06], { whole: true }),
    part('trigger_guard', 'receiver', 'Trigger guard', 'Wide enough for a glove.', [0, -0.05, -0.01], { whole: true }),
    part('mag_catch', 'receiver', 'Box catch', 'Lets the box go down.', [0, -0.05, -0.05], { whole: true }),
    part('pins', 'receiver', 'Pins', 'Pushed out by hand when it is taken apart.', [0.06, 0, 0.02], { whole: true }),
    part('bolt', 'bolt', 'Bolt and piston', 'One long piece: gas pushes the piston, the bolt turns open and throws the case down to the right.', [0, 0.055, 0.02], { whole: true }),
    part('charging_handle', 'bolt', 'Charging handle', 'Draws the bolt back to its sear. It stays in front when the weapon shoots.', [0.07, 0, 0], { whole: true }),
    part('recoil_guide', 'bolt', 'Spring guide', 'Holds the spring straight.', [0, 0.055, 0.15], { whole: true }),
    part('recoil_spring', 'bolt', 'Recoil spring', 'Pushes the bolt forward, over the next round of the belt.', [0, 0.055, 0.12], { whole: true }),
    part('barrel', 'barrel', 'Barrel', 'Heavy, because it gets very hot. It comes out in a few seconds.', [0, 0, -0.12]),
    part('flash_hider', 'barrel', 'Flash hider', 'Slots around it make the fire smaller.', [0, 0, -0.05]),
    part('carry_handle', 'barrel', 'Carrying handle', 'Folds to the side. A hot barrel is changed by it.', [0.05, 0.03, 0]),
    part('carry_grip', 'barrel', 'Handle cover', 'Plastic, so that it does not burn the hand.', [0.03, 0, 0]),
    part('heat_shield', 'barrel', 'Heat shield', 'Keeps the hand off the barrel.', [0, 0.06, -0.03]),
    part('gas_tube', 'barrel', 'Gas tube', 'The piston moves in it.', [0, -0.085, -0.1]),
    part('gas_regulator', 'barrel', 'Gas regulator', 'Turned when the weapon is dirty and needs more gas.', [0, 0, -0.03]),
    part('gas_block', 'barrel', 'Gas block', 'Takes a little gas from the barrel to the piston.', [0, 0.03, 0]),
    part('front_sight', 'barrel', 'Front sight', 'A post between two ears that protect it.', [0, 0.03, 0]),
    part('bipod', 'barrel', 'Bipod', 'Folded under the handguard.', [0, -0.05, 0]),
    part('handguard', 'furniture', 'Handguard', 'The left hand holds it.', [0, -0.05, -0.04]),
    part('grip', 'furniture', 'Grip', 'Hollow, there is oil in it.', [0, -0.05, 0.015]),
    part('stock', 'furniture', 'Stock', 'Plastic with a buffer inside.', [0, 0, 0.09]),
    part('butt_plate', 'furniture', 'Butt plate', 'Its upper end lies on the shoulder.', [0, 0, 0.04], { whole: true }),
    part('magazine', 'magazine', 'Box with the belt', 'A hundred rounds in one belt.', [0, -0.11, 0]),
    part('mag_body', 'magazine', 'Box', 'Olive plastic. The belt lies in it in folds.'),
    part('mag_lid', 'magazine', 'Lid', 'The belt comes out on its left side.', [0, 0.02, 0]),
    part('mag_hooks', 'magazine', 'Hooks', 'Hang the box under the receiver.', [0, 0.035, 0], { whole: true }),
    part('markings_receiver', 'receiver', 'Writing on the receiver', '', undefined, { layer: 'markings' }),
    part('markings_box', 'magazine', 'Writing on the box', '', undefined, { layer: 'markings' })
  ]
};

// The same things on their own
export const m249Magazine = {
  id: 'm249-magazine', name: 'M249 belt in a box', model: m249.model, round: m249.round, only: 'magazine', width: 0.0145, side: 'Left', fill,
  groups: { magazine: 'Parts' }, parts: m249.parts.filter(p => p.group === 'magazine' && p.id !== 'magazine')
};
export const round556Link = {
  id: 'round-556-link', name: '5.56 mm round in a link', model: m249.round, without: ['case_fired'], width: 0.006, side: 'Right',
  groups: { round: 'Parts' },
  parts: [
    part('case', 'round', 'Case', 'Brass with a bottle neck.', [0, 0, 0]),
    part('link', 'round', 'Link', 'Steel. It holds two rounds together and falls away when one of them is gone.', [-0.02, 0, 0]),
    part('primer', 'round', 'Primer', 'The firing pin hits it and it lights the powder.', [0, 0, 0.016]),
    part('bullet', 'round', 'Bullet', 'Small and very fast, with a steel tip in copper.', [0, 0, -0.03])
  ]
};
