// Parts of the M4 model for the Objects view (format in engine/3d/weapons.js). `id` is the name of the node in models/m4.gltf.json, made by tools/blender/m4.py.
// Metres, muzzle to -Z, up +Y, shooter's right +X. Zero is on the bore axis at the back of the chamber. How they move is in mechanics.js.
// - bolt_carrier, bolt, recoil_buffer, recoil_spring and charging_handle slide along Z, trigger, hammer and selector turn about X in their origins, bolt_catch about Z
// - rounds stand on the empty nodes mag_round_01 (top) to mag_round_30 along the curve of the magazine
// - empty nodes socket_muzzle, socket_chamber, socket_eject, socket_mag are places for effects and hands. socket_sight is on the top of the rail for other sights, then hide rear_sight and front_sight
const base = new URL('../../models/', import.meta.url).href;
const part = (id, group, name, note, away, more) => ({ id, group, name, note, away, ...more });
const ROUNDS = 30;
const filled = n => Object.fromEntries(Array.from({ length: ROUNDS }, (_, i) => [`mag_round_${String(i + 1).padStart(2, '0')}`, { pos: [0, 0, 0], rot: [0, 0, 0], scale: [1, 1, 1], visible: i < n, kind: 'live' }]));
// An emptier magazine is shown with rounds missing at the bottom, the follower stays
const fill = { name: 'Rounds', max: ROUNDS, start: ROUNDS, pose: filled };

export const m4 = {
  id: 'm4', name: 'M4',
  model: base + 'm4.gltf.json', round: base + 'round-556.gltf.json',
  width: 0.02, fill,
  groups: { receiver: 'Receiver', bolt: 'Bolt and spring', barrel: 'Barrel and gas', furniture: 'Handguard and stock', magazine: 'Magazine' },
  parts: [
    part('upper', 'receiver', 'Upper receiver', 'Light alloy with a rail along its top. The bolt moves in it.', [0, 0.09, 0]),
    part('receiver', 'receiver', 'Lower receiver', 'Two pins hold it to the upper one.'),
    part('port_cover', 'receiver', 'Port cover', 'Keeps dust out. The first shot opens it.', [0.03, 0.09, 0], { whole: true }),
    part('charging_handle', 'receiver', 'Charging handle', 'Pulls the bolt back. A shot does not move it.', [0, 0.115, 0.06], { whole: true }),
    part('rear_sight', 'receiver', 'Rear sight', 'A ring that folds down.', [0, 0.12, 0], { whole: true }),
    part('selector', 'receiver', 'Selector', 'Forward is safe, up is single shots, back is automatic.', [-0.05, 0, 0], { whole: true }),
    part('bolt_catch', 'receiver', 'Bolt catch', 'Holds the bolt open after the last round. A slap on it closes the bolt.', [-0.05, 0, 0], { whole: true }),
    part('mag_catch', 'receiver', 'Magazine catch', 'The finger pushes its button and the magazine falls out.', [0.05, 0, 0], { whole: true }),
    part('pins', 'receiver', 'Pins', 'Two hold both receivers together, the trigger and the hammer turn on the others.', [0.035, 0, 0], { whole: true }),
    part('trigger', 'receiver', 'Trigger', 'Lets the hammer go.', [0, -0.03, -0.01], { whole: true }),
    part('hammer', 'receiver', 'Hammer', 'Swings forward and hits the firing pin. The bolt carrier cocks it again.', [0, 0.04, 0.01], { whole: true }),
    part('bolt_carrier', 'bolt', 'Bolt carrier', 'Gas from the barrel blows it back and it turns the bolt open.', [0, 0.05, 0.03], { whole: true }),
    part('bolt', 'bolt', 'Bolt', 'Seven small lugs lock it in the barrel. Its claw pulls the case out.', [0, 0.05, -0.02], { whole: true }),
    part('recoil_buffer', 'bolt', 'Buffer', 'A weight behind the carrier, so that it does not bounce.', [0, 0.05, 0.08], { whole: true }),
    part('recoil_spring', 'bolt', 'Recoil spring', 'Lies in the tube of the stock and returns the bolt forward.', [0, 0.05, 0.14], { whole: true }),
    part('barrel', 'barrel', 'Barrel', '368 mm long.', [0, 0, -0.14]),
    part('flash_hider', 'barrel', 'Flash hider', 'Its slots break the flame. There is none below, so it does not raise dust.', [0, 0, -0.04]),
    part('gas_block', 'barrel', 'Front sight base', 'Takes a little gas from the barrel into the tube.', [0, 0, 0]),
    part('front_sight', 'barrel', 'Front sight', 'A post between two ears that protect it.', [0, 0.025, 0]),
    part('gas_tube', 'barrel', 'Gas tube', 'Leads the gas back to the bolt carrier.', [0, 0.035, 0], { whole: true }),
    part('sling_loop', 'barrel', 'Sling loop', '', [0, -0.02, 0], { whole: true }),
    part('handguard_lower', 'furniture', 'Handguard', 'Four rails, the holes let the heat out.', [0, -0.07, -0.06]),
    part('handguard_panels', 'furniture', 'Rail covers', 'So that the hand does not hold sharp edges.', [0, -0.03, 0]),
    part('grip', 'furniture', 'Grip', 'Plastic, one long screw holds it.', [0, -0.05, 0.015]),
    part('buffer_tube', 'furniture', 'Stock tube', 'The buffer and its spring move in it.', [0, 0, 0.09]),
    part('stock', 'furniture', 'Stock', 'Slides on the tube, shorter or longer.', [0, 0, 0.09]),
    part('stock_metal', 'furniture', 'Butt pad and lever', 'The lever lets the stock slide.', [0, 0, 0.115], { whole: true }),
    part('magazine', 'magazine', 'Magazine', 'Thirty rounds in two columns.', [0, -0.12, 0]),
    part('mag_body', 'magazine', 'Magazine body', 'Pressed from light alloy, the ribs make it stiff.'),
    part('mag_follower', 'magazine', 'Follower', 'Lifts the rounds. Under the last one it pushes the bolt catch up.', undefined, { whole: true }),
    part('mag_spring', 'magazine', 'Magazine spring', 'Pushes the follower up.', undefined, { whole: true }),
    part('mag_floor', 'magazine', 'Floor plate', 'Slides off when the magazine is cleaned.', [0, -0.02, -0.004]),
    part('markings_receiver', 'receiver', 'Writing on the receiver', '', undefined, { layer: 'markings' })
  ]
};

// The same things on their own
export const m4Magazine = {
  id: 'm4-magazine', name: 'M4 magazine', model: m4.model, round: m4.round, only: 'magazine', width: 0.0125, side: 'Left', fill,
  groups: { magazine: 'Parts' }, parts: m4.parts.filter(p => p.group === 'magazine' && p.id !== 'magazine')
};
export const round556 = {
  id: 'round-556', name: '5.56 mm round', model: m4.round, without: ['case_fired'], width: 0.005, side: 'Right',
  groups: { round: 'Parts' },
  parts: [
    part('case', 'round', 'Case', 'Brass. It gets narrow in front, the bullet is much thinner than the case.', [0, 0, 0]),
    part('primer', 'round', 'Primer', 'The firing pin hits it and it lights the powder.', [0, 0, 0.016]),
    part('bullet', 'round', 'Bullet', 'Small and light, but very fast.', [0, 0, -0.03])
  ]
};
export const firedCase556 = { id: 'case-556', name: '5.56 mm fired case', model: m4.round, only: 'case_fired', width: 0.005, side: 'Right' };
