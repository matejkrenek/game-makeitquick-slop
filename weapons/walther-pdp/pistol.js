// The Walther PDP Compact, see weapons/glock-19/family.js. Its looks are in tools/blender/walther_pdp.py
// How it shoots is in feel.js
import { likeGlock } from '../glock-19/family.js';
import { mechanics, shooting } from './feel.js';

export const { pistol: waltherPdp, magazine: waltherMagazine } = likeGlock({
  id: 'walther-pdp', name: 'Walther PDP', mechanics, shooting,
  notes: {
    slide: 'Runs back after every shot. The broad ribs stand out of it, so fingers do not slip.',
    front_sight: 'Its white dot belongs between the two dots of the rear sight.',
    frame: 'Green polymer with fine points all over the grip and a rail with three slots.',
    slide_stop: 'Holds the slide open after the last round. A long lever on both sides.',
    mag_catch: 'A round button. Holds the magazine until it is pressed.',
    trigger: 'A strong hook. Pulls the trigger bar back.'
  }
});
