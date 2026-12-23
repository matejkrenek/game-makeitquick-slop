// Sets of recordings in sound/takes/, one file each, made by tools/sound/takes.py. Where a take is in its file says cuts.js. Exact sources are in sources.md
import { cuts } from './cuts.js';

const FREE = 'The Free Firearm Sound Library by Ben Jaszczak, CC0', KENNEY = 'Kenney, CC0', OCULUS = 'Oculus Audio Pack 1 by Oculus VR, CC BY, cut', CASES = OCULUS + ' into single hits';
const set = (id, name, source) => { const file = new URL(`./takes/${id}.wav`, import.meta.url).href; return [id, { name, source, files: cuts[id].length > 1 ? cuts[id].map(span => file + '#t=' + span) : [file] }]; };

export const takes = Object.fromEntries([
  set('shot', '9 mm pistol', FREE),
  set('shot-body', '.45 pistol', FREE),
  set('shot-low', 'Shotgun, for its weight', FREE),
  set('shot-open', 'Echo outdoors', FREE),
  set('rifle', '7.62 × 39 mm rifle', FREE),
  set('rifle-body', '.308 rifle, for its boom', FREE),
  set('rifle-open', 'Rifle echo outdoors', FREE),
  set('magnum', '.38 and .357 revolver', FREE),
  set('magnum-body', '.300 and .338 rifle, for its boom', FREE),
  set('magnum-open', 'Revolver echo outdoors', FREE),
  set('colt', '.45 pistol, close', FREE),
  set('quiet', 'Pistol with a suppressor', FREE),
  set('carrier-front', 'Bolt carrier closing', FREE),
  set('slide-rear', 'Slide at the back', FREE),
  set('slide-front', 'Slide closing', FREE),
  set('slide-catch', 'Slide caught', FREE),
  set('mag-click', 'Magazine click', FREE),
  set('mag-seat', 'Magazine pushed in', FREE),
  set('mag-knock', 'Magazine in the grip', FREE),
  set('mag-release', 'Magazine let go', FREE),
  set('click', 'Small click', FREE),
  set('striker', 'Dry click of a lock', FREE),
  set('hammer', 'Heavier steel click', FREE),
  set('brass', 'Brass', FREE),
  set('round-seat', 'Round pushed in', FREE),
  set('steel', 'Steel part', 'rubberduck, CC0'),
  set('mat', 'Soft knock', KENNEY),
  set('polymer', 'Dull knock', KENNEY),
  set('glove', 'Glove', KENNEY),
  set('cloth', 'Clothes', OCULUS),
  set('gear', 'Jacket', KENNEY),
  set('step', 'Sole, heel and toe', KENNEY),
  set('step-floor', 'Step on concrete', OCULUS),
  set('cloth-rub', 'Cloth rubbed for longer', OCULUS),
  set('knee', 'Dull hit through cloth', 'gobbe57, JonasTisell, KoimeMatsuchiya and trinitrotoluenedev on freesound, CC0'),
  set('drag', 'Dragged over concrete', KENNEY),
  set('case-concrete', 'Case on concrete', CASES),
  set('case-metal', 'Case on metal', CASES),
  set('rub-steel', 'Steel on steel', FREE),
  set('rub-mag', 'Magazine in the grip, sliding', FREE)
]);
