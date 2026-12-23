// Parts of the AK-47 model for the Objects view (format in engine/3d/weapons.js). `id` is the name of the node in models/ak-47.gltf.json, made by tools/blender/ak47.py.
// Metres, muzzle to -Z, up +Y, shooter's right +X. Zero is on the bore axis at the back of the chamber. It is only a model so far, nothing moves by itself.
// - bolt_carrier, bolt and recoil_spring slide along Z, trigger, hammer, selector, mag_catch and rear_sight turn about X in their origins
// - rounds stand on the empty nodes mag_round_01 (top) to mag_round_30 along the curve of the magazine
// - empty nodes socket_muzzle, socket_chamber, socket_eject, socket_mag are places for effects and hands. socket_sight is on the top of the dust cover for other sights, then hide rear_sight and front_sight
const base = new URL('../../models/', import.meta.url).href;
const part = (id, group, name, note, away, more) => ({ id, group, name, note, away, ...more });
const ROUNDS = 30;
const filled = n => Object.fromEntries(Array.from({ length: ROUNDS }, (_, i) => [`mag_round_${String(i + 1).padStart(2, '0')}`, { pos: [0, 0, 0], rot: [0, 0, 0], scale: [1, 1, 1], visible: i < n, kind: 'live' }]));
// An emptier magazine is shown with rounds missing at the bottom, the follower stays
const fill = { name: 'Rounds', max: ROUNDS, start: ROUNDS, pose: filled };

export const ak47 = {
  id: 'ak-47', name: 'AK-47',
  model: base + 'ak-47.gltf.json', round: base + 'round-762.gltf.json',
  width: 0.02, fill,
  groups: { receiver: 'Receiver', bolt: 'Bolt and spring', barrel: 'Barrel and gas', wood: 'Wood', magazine: 'Magazine' },
  parts: [
    part('receiver', 'receiver', 'Receiver', 'Milled from one block of steel. The hollow on its side only saves weight.'),
    part('dust_cover', 'receiver', 'Dust cover', 'Thin steel lid over the moving parts. The case flies out through its opening.', [0, 0.11, 0.03]),
    part('selector', 'receiver', 'Selector', 'Up is safe, the middle is automatic, down is single shots.', [0.06, 0, 0], { whole: true }),
    part('pins', 'receiver', 'Pins', 'The trigger and the hammer turn on them.', [-0.05, 0, 0], { whole: true }),
    part('trigger', 'receiver', 'Trigger', 'Lets the hammer go.', [0, -0.03, -0.02], { whole: true }),
    part('hammer', 'receiver', 'Hammer', 'Swings forward and hits the firing pin. The bolt carrier cocks it again.', [0, 0.05, 0.02], { whole: true }),
    part('trigger_guard', 'receiver', 'Trigger guard', 'Also holds the magazine catch.', [0, -0.045, -0.01], { whole: true }),
    part('mag_catch', 'receiver', 'Magazine catch', 'Pushed forward it lets the magazine swing out.', [0, -0.07, -0.02], { whole: true }),
    part('rear_block', 'receiver', 'Rear sight block', 'Carries the rear sight and locks the gas tube with a small lever.', [0, 0.06, -0.02]),
    part('rear_sight', 'receiver', 'Rear sight', 'The slider sets the distance.', [0, 0.03, 0], { whole: true }),
    part('bolt_carrier', 'bolt', 'Bolt carrier and piston', 'Gas from the barrel pushes the long piston back and the carrier turns the bolt open.', [0, 0.055, 0.02], { whole: true }),
    part('bolt', 'bolt', 'Bolt', 'Two lugs lock it behind the round. Its claw pulls the case out.', [0, 0.027, 0.04], { whole: true }),
    part('recoil_guide', 'bolt', 'Spring guide', 'Its end sticks out at the back and holds the cover.', [0, 0.055, 0.15], { whole: true }),
    part('recoil_spring', 'bolt', 'Recoil spring', 'Returns the bolt carrier forward.', [0, 0.055, 0.12], { whole: true }),
    part('barrel', 'barrel', 'Barrel', 'Four grooves, 415 mm long.', [0, 0, -0.12]),
    part('muzzle_nut', 'barrel', 'Muzzle nut', 'Covers the thread for a blank firing device.', [0, 0, -0.05]),
    part('front_base', 'barrel', 'Front sight base', 'Pinned on the barrel, it also holds the cleaning rod.', [0, 0, -0.025]),
    part('front_sight', 'barrel', 'Front sight', 'A post between two ears that protect it.', [0, 0.03, -0.025]),
    part('gas_block', 'barrel', 'Gas block', 'Takes a little gas from the barrel to the piston.', [0, 0.012, 0]),
    part('gas_tube', 'barrel', 'Gas tube', 'The piston moves in it, openings let the gas out.', [0, 0.085, -0.09]),
    part('cleaning_rod', 'barrel', 'Cleaning rod', 'Stored under the barrel.', [0, -0.055, 0], { whole: true }),
    part('bands', 'barrel', 'Steel caps', 'Hold the wood in place.', [0, 0, 0]),
    part('handguard_lower', 'wood', 'Lower handguard', 'The left hand holds it.', [0, -0.05, 0.02]),
    part('handguard_upper', 'wood', 'Upper handguard', 'Covers the hot gas tube.', [0, 0.04, 0]),
    part('grip', 'wood', 'Grip', 'One piece of wood on a long screw.', [0, -0.05, 0.015]),
    part('stock', 'wood', 'Stock', 'Solid wood, lower than the barrel.', [0, 0, 0.09]),
    part('stock_metal', 'wood', 'Stock fittings', 'The tang, the sling loop and the steel butt plate.', [0, 0, 0.05], { whole: true }),
    part('magazine', 'magazine', 'Magazine', 'Thirty rounds in two columns. It is curved because the cases are tapered.', [0, -0.11, -0.015]),
    part('mag_body', 'magazine', 'Magazine body', 'Stamped steel, the ribs make it stiff.'),
    part('mag_follower', 'magazine', 'Follower', 'Lifts the rounds.', undefined, { whole: true }),
    part('mag_spring', 'magazine', 'Magazine spring', 'Pushes the follower up.', undefined, { whole: true }),
    part('mag_floor', 'magazine', 'Floor plate', 'Slides off when the magazine is cleaned.', [0, -0.02, -0.012]),
    part('markings_receiver', 'receiver', 'Writing on the receiver', '', undefined, { layer: 'markings' })
  ]
};

// The same things on their own
export const ak47Magazine = {
  id: 'ak-47-magazine', name: 'AK-47 magazine', model: ak47.model, round: ak47.round, only: 'magazine', width: 0.0145, side: 'Left', fill,
  groups: { magazine: 'Parts' }, parts: ak47.parts.filter(p => p.group === 'magazine' && p.id !== 'magazine')
};
export const round762 = {
  id: 'round-762', name: '7.62 mm round', model: ak47.round, without: ['case_fired'], width: 0.006, side: 'Right',
  groups: { round: 'Parts' },
  parts: [
    part('case', 'round', 'Case', 'Steel under green lacquer. It gets narrower to the front.', [0, 0, 0]),
    part('primer', 'round', 'Primer', 'The firing pin hits it and it lights the powder.', [0, 0, 0.016]),
    part('bullet', 'round', 'Bullet', 'Copper jacket. The only part that flies out of the barrel.', [0, 0, -0.03])
  ]
};
export const firedCase762 = { id: 'case-762', name: '7.62 mm fired case', model: ak47.round, only: 'case_fired', width: 0.006, side: 'Right' };
