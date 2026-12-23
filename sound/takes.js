// Sets of recordings in sound/takes/, made by tools/sound/takes.py. Files are <set>-<number>.wav. Exact sources are in sources.md
const FREE = 'The Free Firearm Sound Library by Ben Jaszczak, CC0', KENNEY = 'Kenney, CC0', OCULUS = 'Oculus Audio Pack 1 by Oculus VR, CC BY, cut', CASES = OCULUS + ' into single hits';
const set = (id, name, count, source) => [id, { name, source, files: Array.from({ length: count }, (_, i) => new URL(`./takes/${id}${count > 1 ? '-' + (i + 1) : ''}.wav`, import.meta.url).href) }];

export const takes = Object.fromEntries([
  set('shot', '9 mm pistol', 6, FREE),
  set('shot-body', '.45 pistol', 5, FREE),
  set('shot-low', 'Shotgun, for its weight', 6, FREE),
  set('shot-open', 'Echo outdoors', 4, FREE),
  set('rifle', '7.62 × 39 mm rifle', 12, FREE),
  set('rifle-body', '.308 rifle, for its boom', 6, FREE),
  set('rifle-open', 'Rifle echo outdoors', 3, FREE),
  set('magnum', '.38 and .357 revolver', 4, FREE),
  set('magnum-body', '.300 and .338 rifle, for its boom', 7, FREE),
  set('magnum-open', 'Revolver echo outdoors', 4, FREE),
  set('carrier-front', 'Bolt carrier closing', 5, FREE),
  set('slide-rear', 'Slide at the back', 6, FREE),
  set('slide-front', 'Slide closing', 9, FREE),
  set('slide-catch', 'Slide caught', 5, FREE),
  set('mag-click', 'Magazine click', 5, FREE),
  set('mag-seat', 'Magazine pushed in', 7, FREE),
  set('mag-knock', 'Magazine in the grip', 6, FREE),
  set('mag-release', 'Magazine let go', 6, FREE),
  set('click', 'Small click', 5, FREE),
  set('brass', 'Brass', 6, FREE),
  set('round-seat', 'Round pushed in', 9, FREE),
  set('steel', 'Steel part', 5, 'rubberduck, CC0'),
  set('mat', 'Soft knock', 5, KENNEY),
  set('polymer', 'Dull knock', 5, KENNEY),
  set('glove', 'Glove', 5, KENNEY),
  set('cloth', 'Clothes', 4, OCULUS),
  set('gear', 'Jacket', 4, KENNEY),
  set('step', 'Sole, heel and toe', 10, KENNEY),
  set('step-floor', 'Step on concrete', 5, OCULUS),
  set('case-concrete', 'Case on concrete', 6, CASES),
  set('case-metal', 'Case on metal', 6, CASES),
  set('rub-steel', 'Steel on steel', 1, FREE),
  set('rub-mag', 'Magazine in the grip, sliding', 1, FREE)
]);
