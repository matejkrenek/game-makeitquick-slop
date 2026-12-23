// Parts of the Glock 19 model for the Objects view (format in engine/3d/weapons.js). `id` is the name of the node in models/glock-19.gltf.json, made by tools/blender/glock19.py.
// Metres, muzzle to -Z, up +Y, shooter's right +X. Zero is on the bore axis at the back of the chamber. Every node has its origin where the part turns or slides from:
// - slide, striker, trigger_bar and recoil_sleeve slide along Z, striker_safety, mag_follower and slide_lock along Y, mag_catch along X
// - barrel turns about X on its lower lug, trigger and slide_stop about X on their pin, trigger_safety about X, extractor about Y, connector about Z
// - recoil_spring and striker_spring shorten by scale Z from their rear end, mag_spring by scale Y from its bottom
// - magazine leans with the grip and slides along its own Y. The rounds stand on the empty nodes mag_round_01 (top) to mag_round_15
// - empty nodes socket_muzzle, socket_chamber, socket_eject, socket_mag are places for effects and hands
import { magazinePose } from 'engine';
import { mechanics } from './mechanics.js';

const base = new URL('../../models/', import.meta.url).href;
const part = (id, group, name, note, away, more) => ({ id, group, name, note, away, ...more });

export const glock19 = {
  id: 'glock-19', name: 'Glock 19 Gen5',
  model: base + 'glock-19.gltf.json', round: base + 'round-9mm.gltf.json',
  width: 0.0155,
  groups: { slide: 'Slide', barrel: 'Barrel and recoil spring', frame: 'Frame', trigger: 'Trigger and lock', magazine: 'Magazine' },
  parts: [
    part('slide', 'slide', 'Slide', 'Runs back after every shot, throws out the empty case and takes the next round on its way forward.', [0, 0.062, 0]),
    part('front_sight', 'slide', 'Front sight', 'Its white dot belongs into the white outline of the rear sight.', [0, 0.022, 0]),
    part('rear_sight', 'slide', 'Rear sight', 'The notch the front sight is seen through.', [0, 0.022, 0]),
    part('extractor', 'slide', 'Extractor', 'A claw that holds the case by its rim and pulls it out of the barrel.', [0.03, 0, 0]),
    part('back_plate', 'slide', 'Back plate', 'Closes the back of the slide and keeps the striker in.', [0, 0, 0.115]),
    part('striker', 'slide', 'Striker', 'Hits the primer. The slide sets it halfway, the trigger does the rest.', [0, 0, 0.1], { whole: true }),
    part('striker_spring', 'slide', 'Striker spring', 'Throws the striker forward.', [0, 0.016, 0.1], { whole: true }),
    part('striker_safety', 'slide', 'Striker safety', 'A plunger in the way of the striker. The trigger bar lifts it just before the shot.', [0, -0.022, 0], { whole: true }),
    part('barrel', 'barrel', 'Barrel', 'Goes back a little with the slide, then its rear drops and lets the slide go on alone.', [0, 0.031, -0.03]),
    part('recoil_rod', 'barrel', 'Guide rod', 'Leads the recoil spring and leans on the barrel.', [0, 0.017, -0.04], { whole: true }),
    part('recoil_sleeve', 'barrel', 'Front sleeve', 'The end of the spring that moves with the slide.', [0, 0.017, -0.075], { whole: true }),
    part('recoil_spring', 'barrel', 'Recoil spring', 'Slows the slide down and pushes it forward again.', [0, 0.004, -0.04], { whole: true }),
    part('frame', 'frame', 'Frame', 'Polymer body with the grip, the trigger guard and a rail for a light.'),
    part('rails', 'frame', 'Rails', 'Steel edges the slide runs on.', [0, 0.024, 0.02], { whole: true }),
    part('locking_block', 'frame', 'Locking block', 'Steers the barrel down and up and carries the front rails.', [0, 0.018, 0], { whole: true }),
    part('slide_lock', 'frame', 'Slide lock', 'Pulled down on both sides it lets the slide off the frame.', [0.045, 0, -0.01], { whole: true }),
    part('slide_stop', 'frame', 'Slide stop', 'Holds the slide open after the last round. On both sides on the Gen5.', [0.06, 0, 0], { whole: true }),
    part('mag_catch', 'frame', 'Magazine catch', 'Holds the magazine until it is pressed.', [-0.035, 0, 0], { whole: true }),
    part('pins', 'frame', 'Housing pin', 'Holds the trigger housing in the frame.', [0.05, 0, 0], { whole: true }),
    part('serial_plate', 'frame', 'Number plate', 'A steel plate under the front of the frame.', [0, -0.015, 0]),
    part('trigger', 'trigger', 'Trigger', 'Pulls the trigger bar back.', [0, -0.012, -0.085], { whole: true }),
    part('trigger_safety', 'trigger', 'Trigger safety', 'The blade in the trigger. Without a finger on it the trigger does not move.', [0, 0, -0.022], { whole: true }),
    part('trigger_bar', 'trigger', 'Trigger bar', 'Draws the striker back and lets it go.', [0.035, 0.012, 0.03], { whole: true }),
    part('connector', 'trigger', 'Connector', 'Pushes the trigger bar down so that it lets the striker go.', [0.045, 0.006, 0.055], { whole: true }),
    part('ejector', 'trigger', 'Ejector', 'The case runs into it and flies out to the right.', [-0.02, 0.026, 0.045], { whole: true }),
    part('trigger_housing', 'trigger', 'Trigger housing', 'Holds the ejector and the connector.', [0, 0.008, 0.06], { whole: true }),
    part('magazine', 'magazine', 'Magazine', 'Fifteen rounds in two columns that meet at the top.', [0, -0.09, 0.036]),
    part('mag_body', 'magazine', 'Magazine body', 'A steel box covered in polymer, with a hole for every round from the fourth on. The lowest one with brass in it says how many are left.'),
    part('mag_numbers', 'magazine', 'Numbers of the holes', ''),
    part('mag_follower', 'magazine', 'Follower', 'Lifts the rounds. After the last one it raises the slide stop.', [0, 0.04, 0], { whole: true }),
    part('mag_spring', 'magazine', 'Magazine spring', 'Pushes the follower up, harder with every round.', undefined, { whole: true }),
    part('mag_floor', 'magazine', 'Floor plate', 'Closes the magazine at the bottom.', [0, -0.018, 0]),
    part('markings_slide', 'slide', 'Writing on the slide', '', undefined, { layer: 'markings' }),
    part('markings_frame', 'frame', 'Sign on the grip', '', undefined, { layer: 'markings' }),
    part('markings_barrel', 'barrel', 'Writing on the barrel', '', undefined, { layer: 'markings' })
  ]
};

// The same things on their own
const inside = glock19.parts.filter(p => p.group === 'magazine' && p.id !== 'magazine');
export const magazine = {
  id: 'glock-19-magazine', name: 'Glock 19 magazine', model: glock19.model, round: glock19.round, only: 'magazine', width: 0.0145, side: 'Right',
  groups: { magazine: 'Parts' }, parts: inside,
  fill: {
    name: 'Rounds', max: 15, start: 15,
    pose: n => magazinePose(mechanics, { rounds: Array.from({ length: n }, () => ({ kind: 'live' })), hand: null, rise: 0 })
  }
};
export const round = {
  id: 'round-9mm', name: '9 mm round', model: glock19.round, without: ['case_fired'], width: 0.005, side: 'Right',
  groups: { round: 'Parts' },
  parts: [
    part('case', 'round', 'Case', 'Brass. It holds the powder and seals the barrel during the shot.', [0, 0, 0]),
    part('primer', 'round', 'Primer', 'The striker hits it and it lights the powder.', [0, 0, 0.012]),
    part('bullet', 'round', 'Bullet', 'A lead core in a copper jacket. The only part that flies out of the barrel.', [0, 0, -0.016])
  ]
};
export const firedCase = { id: 'case-9mm', name: '9 mm fired case', model: glock19.round, only: 'case_fired', width: 0.005, side: 'Right' };
