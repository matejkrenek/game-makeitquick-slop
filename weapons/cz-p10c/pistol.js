// The CZ P-10 C, see weapons/glock-19/family.js. Its looks are in tools/blender/cz_p10c.py
// How it shoots is in feel.js
import { likeGlock } from '../glock-19/family.js';
import { mechanics, shooting } from './feel.js';

export const { pistol: czP10c, magazine: czMagazine } = likeGlock({
  id: 'cz-p10c', name: 'CZ P-10 C', mechanics, shooting,
  notes: {
    front_sight: 'Its white dot belongs between the two dots of the rear sight.',
    rear_sight: 'The notch the front sight is seen through, with a step in front of it.',
    extractor: 'A long claw that holds the case by its rim and pulls it out of the barrel.',
    frame: 'Sand coloured polymer with studs where fingers lie and a square trigger guard.',
    slide_stop: 'Holds the slide open after the last round. A thick block on both sides.',
    trigger: 'Almost straight. Pulls the trigger bar back.'
  }
});
