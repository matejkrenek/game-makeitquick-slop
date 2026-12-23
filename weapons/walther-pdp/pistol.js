// The Walther PDP Compact, see weapons/glock-19/family.js. Its looks are in tools/blender/walther_pdp.py
import { likeGlock } from '../glock-19/family.js';

export const { pistol: waltherPdp, magazine: waltherMagazine } = likeGlock({
  id: 'walther-pdp', name: 'Walther PDP', fire: 'pdp-fire', recoil: 1.06,
  notes: {
    slide: 'Runs back after every shot. The broad ribs stand out of it, so fingers do not slip.',
    front_sight: 'Its white dot belongs between the two dots of the rear sight.',
    frame: 'Green polymer with fine points all over the grip and a rail with three slots.',
    slide_stop: 'Holds the slide open after the last round. A long lever on both sides.',
    mag_catch: 'A round button. Holds the magazine until it is pressed.',
    trigger: 'A strong hook. Pulls the trigger bar back.'
  }
});
