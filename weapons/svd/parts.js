// Parts of the Dragunov SVD model for the Objects view (format in engine/3d/weapons.js). `id` is the name of the node in models/svd.gltf.json, made by tools/blender/svd.py.
// Metres, muzzle to -Z, up +Y, shooter's right +X. Zero is on the bore axis at the back of the chamber. How they move is in mechanics.js.
// - bolt_carrier, bolt and recoil_spring slide along Z, trigger, hammer, mag_catch and rear_sight turn about X in their origins
// - rounds stand on the empty nodes mag_round_01 (top) to mag_round_10, one to the left, one to the right
// - scope holds everything of the scope and its mount, the middle of its rear lens is `sight` in shooting.js
const base = new URL('../../models/', import.meta.url).href;
const part = (id, group, name, note, away, more) => ({ id, group, name, note, away, ...more });
export const ROUNDS = 10;
const filled = n => Object.fromEntries(Array.from({ length: ROUNDS }, (_, i) => [`mag_round_${String(i + 1).padStart(2, '0')}`, { pos: [0, 0, 0], rot: [0, 0, 0], scale: [1, 1, 1], visible: i < n, kind: 'live' }]));
const fill = { name: 'Rounds', max: ROUNDS, start: ROUNDS, pose: filled };

export const svd = {
  id: 'svd', name: 'Dragunov SVD',
  model: base + 'svd.gltf.json', round: base + 'round-762r.gltf.json',
  width: 0.02, fill,
  groups: { receiver: 'Receiver', bolt: 'Bolt and spring', barrel: 'Barrel and gas', wood: 'Stock', scope: 'Scope', magazine: 'Magazine' },
  parts: [
    part('receiver', 'receiver', 'Receiver', 'Milled from one block of steel. The rail on its left side carries the scope.'),
    part('dust_cover', 'receiver', 'Dust cover', 'Steel lid over the moving parts. Cases fly out through its opening.', [0, 0.045, 0.02]),
    part('selector', 'receiver', 'Safety', 'Up it is safe and closes the opening, down it fires. There is no automatic fire.', [0.06, 0, 0], { whole: true }),
    part('pins', 'receiver', 'Pins', 'The trigger and the hammer turn on them.', [0.05, 0, 0], { whole: true }),
    part('trigger', 'receiver', 'Trigger', 'Lets the hammer go, one shot for each pull.', [0, -0.03, -0.01], { whole: true }),
    part('hammer', 'receiver', 'Hammer', 'Swings forward and hits the firing pin. The bolt carrier cocks it again.', [0, 0.03, 0.01], { whole: true }),
    part('trigger_guard', 'receiver', 'Trigger guard', 'Large enough for a winter glove. It also holds the magazine catch.', [0, -0.05, 0], { whole: true }),
    part('mag_catch', 'receiver', 'Magazine catch', 'Pushed forward it lets the magazine swing out.', [0, -0.07, -0.01], { whole: true }),
    part('bolt_carrier', 'bolt', 'Bolt carrier', 'A short push of the piston throws it back and it turns the bolt open.', [0, 0.025, 0.02], { whole: true }),
    part('bolt', 'bolt', 'Bolt', 'Three lugs lock it behind the round.', [0, 0.012, 0.04], { whole: true }),
    part('recoil_guide', 'bolt', 'Spring guide', 'Its end holds the cover.', [0, 0.025, 0.15], { whole: true }),
    part('recoil_spring', 'bolt', 'Recoil spring', 'Returns the bolt carrier forward.', [0, 0.025, 0.12], { whole: true }),
    part('barrel', 'barrel', 'Barrel', 'Long and slim, lined with chrome.', [0, 0, -0.12]),
    part('flash_hider', 'barrel', 'Flash hider', 'Long slots around it hide the fire. None is below, so that no dust rises.', [0, 0, -0.06]),
    part('front_base', 'barrel', 'Front sight base', 'The small lug under it is for a bayonet.', [0, 0, -0.025]),
    part('front_sight', 'barrel', 'Front sight', 'A post in a tube, for when the scope breaks.', [0, 0.03, -0.025]),
    part('gas_block', 'barrel', 'Gas block', 'Takes a little gas from the barrel. A ring on it lets in more when it is dirty.', [0, 0.03, -0.02]),
    part('gas_tube', 'barrel', 'Piston and its tube', 'A light piston that only taps the carrier, so that the barrel stays still.', [0, 0.06, -0.02]),
    part('rear_block', 'barrel', 'Rear sight base', 'It holds the wood at the back.', [0, 0.012, 0]),
    part('rear_sight', 'barrel', 'Rear sight', 'Its slider goes up to 1200 metres.', [0, 0.03, 0], { whole: true }),
    part('front_cap', 'barrel', 'Front cap', 'It holds the wood in front.', [0, 0, -0.03]),
    part('handguard', 'wood', 'Handguard', 'Air goes through its openings and cools the barrel.', [0, -0.045, 0]),
    part('stock', 'wood', 'Stock', 'One piece with the grip, the thumb goes through it. The holes save weight.', [0, 0, 0.08]),
    part('butt_pad', 'wood', 'Butt pad', 'Ribbed rubber against the shoulder.', [0, 0, 0.04], { whole: true }),
    part('cheek_rest', 'wood', 'Cheek rest', 'Leather. It comes off when the iron sights are used.', [0, 0.04, 0], { whole: true }),
    part('scope_body', 'scope', 'Scope', 'Shows things four times closer. Chevrons in it are for far targets, the curve on the left measures distance.', [0, 0.09, 0]),
    part('scope_zoom', 'scope', 'Ocular', 'Ribbed rubber.', [0, 0.09, 0.03], { whole: true }),
    part('scope_cup', 'scope', 'Eyecup', 'Keeps the light out and the eye where it should be.', [0, 0.09, 0.06], { whole: true }),
    part('scope_elevation', 'scope', 'Distance drum', 'Turned to the distance of the target.', [0, 0.13, 0], { whole: true }),
    part('scope_windage', 'scope', 'Side drum', 'Moves the chevron to the sides.', [0.04, 0.09, 0], { whole: true }),
    part('scope_lamp', 'scope', 'Battery', 'Lights the chevrons at dusk.', [-0.03, 0.08, 0], { whole: true }),
    part('scope_mount', 'scope', 'Side mount', 'Clamped to the rail of the receiver by a lever, it comes off in a second.', [-0.05, 0.05, 0], { whole: true }),
    part('scope_glass', 'scope', 'Lenses', 'Coated, that is why they shine amber.', [0, 0.09, 0], { whole: true }),
    part('magazine', 'magazine', 'Magazine', 'Ten rounds, one to the left, one to the right.', [0, -0.11, 0]),
    part('mag_body', 'magazine', 'Magazine body', 'Stamped steel, the ribs make it stiff.'),
    part('mag_follower', 'magazine', 'Follower', 'Lifts the rounds.', undefined, { whole: true }),
    part('mag_spring', 'magazine', 'Magazine spring', 'Pushes the follower up.', undefined, { whole: true }),
    part('mag_floor', 'magazine', 'Floor plate', 'Slides off when the magazine is cleaned.', [0, -0.03, 0]),
    part('markings_receiver', 'receiver', 'Writing on the receiver', '', undefined, { layer: 'markings' })
  ]
};

// The same things on their own
export const svdMagazine = {
  id: 'svd-magazine', name: 'SVD magazine', model: svd.model, round: svd.round, only: 'magazine', width: 0.0145, side: 'Left', fill,
  groups: { magazine: 'Parts' }, parts: svd.parts.filter(p => p.group === 'magazine' && p.id !== 'magazine')
};
export const round762r = {
  id: 'round-762r', name: '7.62 mm round with a rim', model: svd.round, without: ['case_fired'], width: 0.0065, side: 'Right',
  groups: { round: 'Parts' },
  parts: [
    part('case', 'round', 'Case', 'Steel under green lacquer. Its rim is wider than the rest, a very old design.', [0, 0, 0]),
    part('primer', 'round', 'Primer', 'The firing pin hits it and it lights the powder.', [0, 0, 0.018]),
    part('bullet', 'round', 'Bullet', 'Long and heavy, with a steel core.', [0, 0, -0.035])
  ]
};
export const firedCase762r = { id: 'case-762r', name: '7.62 mm fired case with a rim', model: svd.round, only: 'case_fired', width: 0.0065, side: 'Right' };
