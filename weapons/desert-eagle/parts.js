// Parts of the Desert Eagle model for the Objects view (format in engine/3d/weapons.js). `id` is the name of the node in models/desert-eagle.gltf.json, made by tools/blender/deagle.py.
// Metres, muzzle to -Z, up +Y, shooter's right +X. Zero is on the bore axis at the back of the chamber. How they move is in mechanics.js.
// - slide, bolt, firing_pin and piston slide along Z, recoil_springs shorten by scale Z from their rear end, trigger, hammer, slide_stop and safety turn about X in their origins
// - magazine leans with the grip and slides along its own Y. The rounds stand on the empty nodes mag_round_01 (top) to mag_round_07
// - empty nodes socket_muzzle, socket_chamber, socket_eject, socket_mag are places for effects and hands, socket_sight is the top of the rail on the barrel
import { magazinePose } from 'engine';
import { mechanics } from './mechanics.js';

const base = new URL('../../models/', import.meta.url).href;
const part = (id, group, name, note, away, more) => ({ id, group, name, note, away, ...more });

export const deagle = {
  id: 'desert-eagle', name: 'Desert Eagle',
  model: base + 'desert-eagle.gltf.json', round: base + 'round-50ae.gltf.json',
  width: 0.0185,
  groups: { slide: 'Slide and bolt', barrel: 'Barrel and springs', frame: 'Frame', trigger: 'Trigger and hammer', magazine: 'Magazine' },
  parts: [
    part('slide', 'slide', 'Slide', 'Heavy steel, two arms of it reach along the barrel to the gas piston.', [0, 0.05, 0.05]),
    part('rear_sight', 'slide', 'Rear sight', 'The notch the front sight is seen through.', [0, 0.02, 0]),
    part('safety', 'slide', 'Safety', 'Levers on both sides. Up it shoots, down it holds the firing pin.', [0, 0.03, 0.03], { whole: true }),
    part('bolt', 'slide', 'Bolt', 'Turns by 30 degrees to lock behind the round, as in a rifle. A usual pistol lock would not hold this round.', [0, 0.05, -0.015], { whole: true }),
    part('extractor', 'slide', 'Extractor', 'A claw that pulls the case out by its rim.', [0.02, 0, 0], { whole: true }),
    part('firing_pin', 'slide', 'Firing pin', 'The hammer hits its end and it hits the primer.', [0, 0.05, 0.14], { whole: true }),
    part('piston', 'slide', 'Gas piston', 'Gas from the barrel pushes it back together with the slide.', [0, 0.02, -0.05], { whole: true }),
    part('barrel', 'barrel', 'Barrel', 'Six inches, it does not move. The rail on its top is a part of it.', [0, 0.085, -0.06]),
    part('front_sight', 'barrel', 'Front sight', 'Belongs into the middle of the rear notch, level with it.', [0, 0.02, 0]),
    part('recoil_rods', 'barrel', 'Guide rods', 'Lead the two springs under the barrel.', [0, 0.012, -0.05], { whole: true }),
    part('recoil_springs', 'barrel', 'Recoil springs', 'Two side by side, they push the slide forward again.', [0, 0.012, -0.05], { whole: true }),
    part('frame', 'frame', 'Frame', 'One piece of steel with the trigger guard and the tang over the hand.'),
    part('grips', 'frame', 'Rubber grips', 'One piece around both sides and the back.', [0, -0.012, 0.055]),
    part('slide_stop', 'frame', 'Slide stop', 'Holds the slide open after the last round.', [-0.035, 0, 0], { whole: true }),
    part('barrel_lock', 'frame', 'Barrel lock', 'Turned down it lets the barrel off without any tools.', [0.035, 0, 0], { whole: true }),
    part('mag_catch', 'frame', 'Magazine catch', 'Holds the magazine until it is pressed.', [-0.035, 0, 0], { whole: true }),
    part('pins', 'frame', 'Pins and screws', 'The trigger and the hammer turn on them.', [0.05, 0, 0], { whole: true }),
    part('trigger', 'trigger', 'Trigger', 'Only lets the hammer go, it does not cock it.', [0, -0.012, -0.07], { whole: true }),
    part('trigger_bar', 'trigger', 'Trigger bar', 'Goes along the magazine to the hammer.', [-0.03, 0, 0], { whole: true }),
    part('hammer', 'trigger', 'Hammer', 'The slide cocks it after every shot. Before the first one a thumb may do it.', [0, 0.02, 0.045], { whole: true }),
    part('magazine', 'magazine', 'Magazine', 'Seven rounds in one column.', [0, -0.11, -0.0254]),
    part('mag_body', 'magazine', 'Magazine body', 'Steel, with slots on both sides to count the rounds.'),
    part('mag_follower', 'magazine', 'Follower', 'Lifts the rounds. After the last one it raises the slide stop.', [0, 0.03, 0], { whole: true }),
    part('mag_spring', 'magazine', 'Magazine spring', 'Pushes the follower up, harder with every round.', undefined, { whole: true }),
    part('mag_floor', 'magazine', 'Floor plate', 'Closes the magazine at the bottom.', [0, -0.02, 0]),
    part('markings_slide', 'slide', 'Writing on the slide', '', undefined, { layer: 'markings' }),
    part('markings_frame', 'frame', 'Number on the frame', '', undefined, { layer: 'markings' }),
    part('markings_grips', 'frame', 'Sign on the grip', '', undefined, { layer: 'markings' })
  ]
};

// The same things on their own
export const deagleMagazine = {
  id: 'desert-eagle-magazine', name: 'Desert Eagle magazine', model: deagle.model, round: deagle.round, only: 'magazine', width: 0.0155, side: 'Right',
  groups: { magazine: 'Parts' }, parts: deagle.parts.filter(p => p.group === 'magazine' && p.id !== 'magazine'),
  fill: {
    name: 'Rounds', max: 7, start: 7,
    pose: n => magazinePose(mechanics, { rounds: Array.from({ length: n }, () => ({ kind: 'live' })), hand: null, rise: 0 })
  }
};
export const round50 = {
  id: 'round-50ae', name: '.50 AE round', model: deagle.round, without: ['case_fired'], width: 0.007, side: 'Right',
  groups: { round: 'Parts' },
  parts: [
    part('case', 'round', 'Case', 'Brass. Its rim is narrower than the case, so that it fits a smaller bolt.', [0, 0, 0]),
    part('primer', 'round', 'Primer', 'The firing pin hits it and it lights the powder.', [0, 0, 0.016]),
    part('bullet', 'round', 'Bullet', 'Half an inch wide, hollow at the tip. The only part that flies out of the barrel.', [0, 0, -0.024])
  ]
};
export const firedCase50 = { id: 'case-50ae', name: '.50 AE fired case', model: deagle.round, only: 'case_fired', width: 0.007, side: 'Right' };
