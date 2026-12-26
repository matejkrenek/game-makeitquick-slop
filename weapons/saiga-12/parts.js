// Parts of the Saiga-12 for the Objects view (format in engine/3d/weapons.js). `id` is the name of the node in models/saiga-12.gltf.json, made by tools/blender/saiga12.py.
// Metres, muzzle to -Z, up +Y, shooter's right +X. Zero is on the bore axis at the back of the chamber. Parts, their origins and axes are those of the AK-47, how they move is in mechanics.js.
// - shells stand on the empty nodes mag_round_01 (top) to mag_round_08 along the curve of the magazine, they are those of the pump shotgun
import { pumpShotgun } from '../pump-shotgun/parts.js';
import { ROUNDS } from './mechanics.js';

const base = new URL('../../models/', import.meta.url).href;
const part = (id, group, name, note, away, more) => ({ id, group, name, note, away, ...more });
const filled = n => Object.fromEntries(Array.from({ length: ROUNDS }, (_, i) => [`mag_round_${String(i + 1).padStart(2, '0')}`, { pos: [0, 0, 0], rot: [0, 0, 0], scale: [1, 1, 1], visible: i < n, kind: 'live' }]));
// An emptier magazine is shown with shells missing at the bottom, the follower stays
const fill = { name: 'Shells', max: ROUNDS, start: ROUNDS, pose: filled };

export const saiga12 = {
  id: 'saiga-12', name: 'Saiga-12',
  model: base + 'saiga-12.gltf.json', round: pumpShotgun.round,
  width: 0.023, fill,
  groups: { receiver: 'Receiver', bolt: 'Bolt and spring', barrel: 'Barrel and gas', polymer: 'Polymer', magazine: 'Magazine' },
  parts: [
    part('receiver', 'receiver', 'Receiver', 'That of the AK, cut open wider for a whole shell.'),
    part('dust_cover', 'receiver', 'Dust cover', 'Thin steel with pressed ribs. The hull flies out through its long opening.', [0, 0.11, 0.03]),
    part('selector', 'receiver', 'Safety', 'Up is safe, down it shoots.', [0.06, 0, 0], { whole: true }),
    part('pins', 'receiver', 'Pins', 'The trigger and the hammer turn on them.', [-0.05, 0, 0], { whole: true }),
    part('trigger', 'receiver', 'Trigger', 'One shell for each pull.', [0, -0.03, -0.02], { whole: true }),
    part('hammer', 'receiver', 'Hammer', 'Swings forward and hits the firing pin. The bolt carrier cocks it again.', [0, 0.05, 0.02], { whole: true }),
    part('trigger_guard', 'receiver', 'Trigger guard', 'Also holds the magazine catch.', [0, -0.045, -0.01], { whole: true }),
    part('mag_catch', 'receiver', 'Magazine catch', 'Pushed forward it lets the magazine swing out.', [0, -0.07, -0.02], { whole: true }),
    part('rear_block', 'receiver', 'Rear sight block', 'Carries the rear sight and locks the gas tube.', [0, 0.06, -0.02]),
    part('rear_sight', 'receiver', 'Rear sight', 'The slider sets the distance.', [0, 0.03, 0], { whole: true }),
    part('bolt_carrier', 'bolt', 'Bolt carrier and piston', 'Gas from the barrel pushes it back and it turns the bolt open.', [0, 0.055, 0.02], { whole: true }),
    part('bolt', 'bolt', 'Bolt', 'Two lugs lock it behind the shell. Its wide claw pulls the hull out.', [0, 0.027, 0.04], { whole: true }),
    part('recoil_guide', 'bolt', 'Spring guide', 'Its end sticks out at the back and holds the cover.', [0, 0.055, 0.15], { whole: true }),
    part('recoil_spring', 'bolt', 'Recoil spring', 'Returns the bolt carrier forward.', [0, 0.055, 0.12], { whole: true }),
    part('barrel', 'barrel', 'Barrel', 'Smooth inside, 430 mm long.', [0, 0, -0.12]),
    part('muzzle_nut', 'barrel', 'Muzzle ring', 'Covers the thread for a choke.', [0, 0, -0.05]),
    part('front_base', 'barrel', 'Front sight base', 'Sits on the end of the barrel.', [0, 0, -0.025]),
    part('front_sight', 'barrel', 'Front sight', 'A post between two ears that protect it.', [0, 0.03, -0.025]),
    part('gas_block', 'barrel', 'Gas block', 'The knob in front is turned for light or heavy shells.', [0, 0.012, 0]),
    part('gas_tube', 'barrel', 'Gas tube', 'The piston moves in it, openings let the gas out.', [0, 0.085, -0.09]),
    part('bands', 'barrel', 'Steel caps', 'Hold the handguard in place.', [0, 0, 0]),
    part('handguard_lower', 'polymer', 'Lower handguard', 'The left hand holds it. The grooves keep it from slipping.', [0, -0.05, 0.02]),
    part('handguard_upper', 'polymer', 'Upper handguard', 'Covers the hot gas tube.', [0, 0.04, 0]),
    part('grip', 'polymer', 'Grip', 'Black polymer on a long screw.', [0, -0.05, 0.015]),
    part('stock', 'polymer', 'Stock', 'Hollow and light.', [0, 0, 0.09]),
    part('stock_metal', 'polymer', 'Hinge', 'Holds the stock on the receiver.', [0, 0, 0.05], { whole: true }),
    part('recoil_pad', 'polymer', 'Recoil pad', 'Rubber. It is needed even more than on a pump.', [0, 0, 0.13]),
    part('magazine', 'magazine', 'Magazine', 'Eight shells one over another.', [0, -0.13, -0.015]),
    part('mag_body', 'magazine', 'Magazine body', 'Polymer with long ribs. A little curved, because the brass is wider than the plastic.'),
    part('mag_follower', 'magazine', 'Follower', 'Lifts the shells. Orange, so that an empty one is seen at once.', undefined, { whole: true }),
    part('mag_spring', 'magazine', 'Magazine spring', 'Pushes the follower up.', undefined, { whole: true }),
    part('mag_floor', 'magazine', 'Floor plate', 'Slides off when the magazine is cleaned.', [0, -0.02, -0.004]),
    part('markings_receiver', 'receiver', 'Writing on the receiver', '', undefined, { layer: 'markings' })
  ]
};

export const saigaMagazine = {
  id: 'saiga-12-magazine', name: 'Saiga-12 magazine', model: saiga12.model, round: saiga12.round, only: 'magazine', width: 0.0155, side: 'Left', fill,
  groups: { magazine: 'Parts' }, parts: saiga12.parts.filter(p => p.group === 'magazine' && p.id !== 'magazine')
};
