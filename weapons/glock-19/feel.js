// How a pistol made on the inside of the Glock shoots: only what differs from the Glock is said. Only numbers, runs in Node. Used by feel.js of those pistols, see family.js.
//   export const { mechanics, shooting } = feel({ sounds: { event: id from sound/cues.js },
//     slide, trigger, striker: numbers over those of mechanics.js, pose, finger, spread, loose, bloom, climb, felt: over those of shooting.js,
//     recoil: { wrist, arms, head: springs, flip: how much stronger the muzzle climbs, roll, push: the same to the side and to the shoulder, nod: how much the closing slide dips it } })
import { mechanics as glock } from './mechanics.js';
import { shooting as shoots } from './shooting.js';

const times = (list, by) => list.map((v, i) => v * by[i]);

export function feel({ sounds = {}, slide, trigger, striker, pose, finger, spread = shoots.spread, loose = shoots.loose, bloom = shoots.bloom, climb, felt, recoil: { flip = 1, roll = 1, push = 1, nod = 1, ...springs } = {} }) {
  const kicks = { ...shoots.recoil.kicks };
  for (const [event, up, back] of [['fire', flip, push], ['slide-rear', flip, push], ['slide-front', nod, nod]]) {
    const { wrist, arms } = kicks[event];
    kicks[event] = { ...kicks[event], wrist: times(wrist, [up, roll, roll]), arms: times(arms, [back, back, back]) };
  }
  return {
    mechanics: { ...glock, sounds, slide: { ...glock.slide, ...slide }, trigger: { ...glock.trigger, ...trigger }, striker: { ...glock.striker, ...striker } },
    shooting: { ...shoots, spread, loose, bloom, climb: { ...shoots.climb, ...climb }, pose: { ...shoots.pose, ...pose }, finger: { ...shoots.finger, ...finger }, felt: { ...shoots.felt, ...felt }, recoil: { ...shoots.recoil, ...springs, kicks } }
  };
}
