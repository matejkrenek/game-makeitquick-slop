// Parts of the Colt 1911 model for the Objects view (format in engine/3d/weapons.js). `id` is the name of the node in models/colt-1911.gltf.json, made by tools/blender/colt1911.py.
// Metres, muzzle to -Z, up +Y, shooter's right +X. Zero is on the bore axis at the back of the chamber. How they move is in mechanics.js.
// - slide and trigger slide along Z, barrel, link, hammer, sear, slide_stop and grip_safety turn about X in their origins, the model has the hammer down
// - magazine leans with the grip and slides along its own Y. The rounds stand on the empty nodes mag_round_01 (top) to mag_round_07
// - empty nodes socket_muzzle, socket_chamber, socket_eject, socket_mag are places for effects and hands
import { magazinePose } from 'engine';
import { mechanics } from './mechanics.js';

const base = new URL('../../models/', import.meta.url).href;
const part = (id, group, name, note, away, more) => ({ id, group, name, note, away, ...more });

export const colt1911 = {
  id: 'colt-1911', name: 'Colt 1911',
  model: base + 'colt-1911.gltf.json', round: base + 'round-45.gltf.json',
  width: 0.0175,
  groups: { slide: 'Slide', barrel: 'Barrel and recoil spring', frame: 'Frame', lock: 'Trigger and hammer', magazine: 'Magazine' },
  parts: [
    part('slide', 'slide', 'Slide', 'Runs back after every shot, throws out the empty case and cocks the hammer on its way.', [0, 0.062, 0]),
    part('front_sight', 'slide', 'Front sight', 'A small blade.', [0, 0.022, 0]),
    part('rear_sight', 'slide', 'Rear sight', 'The notch the front sight is seen through.', [0, 0.022, 0]),
    part('extractor', 'slide', 'Extractor', 'One long springy piece of steel with a claw that holds the case.', [0.035, 0, 0], { whole: true }),
    part('firing_pin', 'slide', 'Firing pin', 'The hammer hits it and it hits the primer.', [0, 0, 0.1], { whole: true }),
    part('firing_pin_spring', 'slide', 'Firing pin spring', 'Pulls the firing pin back in.', [0, 0.014, 0.1], { whole: true }),
    part('firing_pin_stop', 'slide', 'Firing pin stop', 'A plate that keeps the firing pin in the slide.', [0, 0, 0.05], { whole: true }),
    part('bushing', 'slide', 'Barrel bushing', 'Holds the front of the barrel and keeps the spring in.', [0, 0, -0.045]),
    part('recoil_plug', 'slide', 'Recoil spring plug', 'The front end of the recoil spring.', [0, -0.012, -0.075]),
    part('barrel', 'barrel', 'Barrel', 'Ribs on its top hold it in the slide during the shot, then its rear drops.', [0, 0.031, -0.03]),
    part('link', 'barrel', 'Link', 'Swings on the pin of the slide stop and pulls the barrel down.', [0, -0.012, 0], { whole: true }),
    part('recoil_guide', 'barrel', 'Spring guide', 'The rear end of the recoil spring leans on it.', [0, 0.017, -0.02], { whole: true }),
    part('recoil_spring', 'barrel', 'Recoil spring', 'Slows the slide down and pushes it forward again.', [0, 0.017, -0.045], { whole: true }),
    part('frame', 'frame', 'Frame', 'One piece of steel with the grip and the trigger guard.'),
    part('grips', 'frame', 'Grips', 'Two brown plates with cut diamonds, so that the hand does not slip.', undefined),
    part('grip_screws', 'frame', 'Grip screws', 'Two on each side.', undefined, { whole: true }),
    part('grip_safety', 'frame', 'Grip safety', 'Without a hand on the grip the trigger does not move.', [0, 0.006, 0.04]),
    part('mainspring_housing', 'frame', 'Mainspring housing', 'The arched back of the grip, the spring of the hammer is behind it.', [0, -0.01, 0.045]),
    part('lanyard_loop', 'frame', 'Lanyard loop', 'For a cord.', [0, -0.025, 0.045], { whole: true }),
    part('thumb_safety', 'frame', 'Thumb safety', 'Pushed up it locks the cocked hammer and the slide. Here it is down, ready to shoot.', [-0.045, 0.004, 0.01], { whole: true }),
    part('slide_stop', 'frame', 'Slide stop', 'Holds the slide open after the last round. Its pin holds the barrel in the frame.', [-0.055, 0, 0], { whole: true }),
    part('plunger_tube', 'frame', 'Plunger tube', 'A small spring in it holds both levers where they are.', [-0.03, 0.004, 0], { whole: true }),
    part('mag_catch', 'frame', 'Magazine catch', 'Holds the magazine until it is pressed.', [-0.035, 0, 0], { whole: true }),
    part('trigger', 'lock', 'Trigger', 'It does not turn, it slides straight back on a bow around the magazine.', [0, -0.012, -0.085], { whole: true }),
    part('hammer', 'lock', 'Hammer', 'Hits the firing pin. The slide cocks it again after every shot.', [0, 0.03, 0.045], { whole: true }),
    part('sear', 'lock', 'Sear and its spring', 'Holds the hammer back until the trigger pushes it aside.', [0, 0.012, 0.085], { whole: true }),
    part('disconnector', 'lock', 'Disconnector', 'The slide pushes it down, so one pull is only one shot.', [0, 0.034, 0.012], { whole: true }),
    part('ejector', 'lock', 'Ejector', 'The case runs into it and flies out to the right.', [-0.02, 0.03, 0.01], { whole: true }),
    part('main_spring', 'lock', 'Main spring', 'Throws the hammer forward.', [0, -0.005, 0.085], { whole: true }),
    part('magazine', 'magazine', 'Magazine', 'Seven thick rounds in one column.', [0, -0.1, 0.03]),
    part('mag_body', 'magazine', 'Magazine body', 'Folded from steel sheet, with holes to count the rounds.'),
    part('mag_follower', 'magazine', 'Follower', 'Lifts the rounds. After the last one it raises the slide stop.', [0, 0.04, 0], { whole: true }),
    part('mag_spring', 'magazine', 'Magazine spring', 'Pushes the follower up, harder with every round.', undefined, { whole: true }),
    part('mag_floor', 'magazine', 'Floor plate', 'Closes the magazine at the bottom.', [0, -0.018, 0]),
    part('markings_slide', 'slide', 'Writing on the slide', '', undefined, { layer: 'markings' }),
    part('markings_frame', 'frame', 'Number on the frame', '', undefined, { layer: 'markings' })
  ]
};

// The same things on their own
export const coltMagazine = {
  id: 'colt-1911-magazine', name: 'Colt 1911 magazine', model: colt1911.model, round: colt1911.round, only: 'magazine', width: 0.0085, side: 'Right',
  groups: { magazine: 'Parts' }, parts: colt1911.parts.filter(p => p.group === 'magazine' && p.id !== 'magazine'),
  fill: { name: 'Rounds', max: 7, start: 7, pose: n => magazinePose(mechanics, { rounds: Array.from({ length: n }, () => ({ kind: 'live' })), hand: null, rise: 0 }) }
};
export const round45 = {
  id: 'round-45', name: '.45 round', model: colt1911.round, without: ['case_fired'], width: 0.006, side: 'Right',
  groups: { round: 'Parts' },
  parts: [
    part('case', 'round', 'Case', 'Brass. It holds the powder and seals the barrel during the shot.', [0, 0, 0]),
    part('primer', 'round', 'Primer', 'The firing pin hits it and it lights the powder.', [0, 0, 0.013]),
    part('bullet', 'round', 'Bullet', 'Round, thick and heavy, almost twice the weight of a 9 mm one, but slower.', [0, 0, -0.018])
  ]
};
export const firedCase45 = { id: 'case-45', name: '.45 fired case', model: colt1911.round, only: 'case_fired', width: 0.006, side: 'Right' };
