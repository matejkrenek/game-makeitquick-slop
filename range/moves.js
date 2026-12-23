// What the body of the player does and how strong it is, for the weapon and for the sound. Only numbers, runs in Node
const { min, max, sqrt } = Math, G = 9.81;

// Reloading: [time in s, what, value, needs]. `grip` = the sound of a glove taking hold, `hand` = [where the left hand goes, how long it takes, free = it lets the part go],
// `work` = the weapon is raised in front of the eyes, `tilt` = how the right hand turns it (person.tilt), `ease` = [number that fingers follow, where it goes, how long] (gun.ease), `carry` = a full magazine comes from the belt to the grip in that time, the rest are actions of the weapon, `needs` = only then.
// About 2.3 s from the magazine catch to the slide, as a calm shooter does it
const RELOAD = [
  [0, 'work', true],
  [0.14, 'tilt', [0.06, -0.14, 0.3], 'had'], [0.44, 'tilt', [0, 0.04, -0.06]],   // a flick that helps the empty one out
  [0, 'ease', ['latch', 1, 0.24], 'had'], [0.2, 'catch', true, 'had'], [0.36, 'catch', false, 'had'], [0.34, 'ease', ['latch', 0, 0.34], 'had'],   // the thumb gets there first
  [0.3, 'hand', ['pouch', 0.29]],
  [0.6, 'carry', 0.6], [0.6, 'hand', ['magazine', 0.12, true]],
  [0.64, 'grip', 0.5],                          // a full magazine out of the pouch
  [0.84, 'tilt', [-0.1, 0.16, -0.16]], [1.16, 'tilt', [0.05, 0.02, 0.02]],   // the mouth of the grip turns to the magazine and meets it
  [1.2, 'insert', 15], [1.23, 'push', [9, 420]], // up into the grip
  [1.28, 'hand', ['magazine-push', 0.18]],      // fingers would hit the grip, so the palm goes under it
  [1.5, 'tilt', [-0.1, 0, 0.05]],               // leans against the palm
  [1.6, 'push', [0, 1050]],                     // the palm drives it in
  [1.64, 'tilt', [0, 0, 0]], [1.64, 'work', false],                         // lower again, the arm would cover the view above it
  [1.7, 'hand', ['slide', 0.32], 'open'], [1.7, 'hand', ['support', 0.36], 'closed'],
  [1.86, 'tilt', [0.05, 0.1, -0.22], 'open'], [2.2, 'tilt', [0, 0, 0], 'open'],   // rolls to the hand that pulls the slide
  [2.03, 'grip', 0.25, 'open'], [2.04, 'grab', undefined, 'open'], [2.1, 'drag', 42, 'open'], [2.17, 'let', undefined, 'open'],
  [2.17, 'hand', ['support', 0.36, true], 'open']
];
// had = a magazine is in the weapon, open = the slide is held open or the chamber is empty, so the hand has to pull it. The pauses are never quite the same
export const reloading = (now, random) => timed(RELOAD, now, random);
export const unloading = (now, random) => timed(UNLOAD, now, random);
function timed(moves, { had, open }, random = Math.random) {
  const has = { had, open, closed: !open }, list = moves.filter(([, , , needs]) => !needs || has[needs]).sort((a, b) => a[0] - b[0]);
  let t = 0, before = list[0][0];
  return list.map(([at, what, value]) => { t += (at - before) * (0.92 + 0.16 * random()); before = at; return [t, what, value]; });
}

// Unloading: the magazine falls out, the slide throws the round out of the chamber
const UNLOAD = [
  [0, 'work', true], [0.2, 'tilt', [0.06, -0.14, 0.3], 'had'], [0.06, 'ease', ['latch', 1, 0.24], 'had'], [0.26, 'catch', true, 'had'], [0.48, 'catch', false, 'had'], [0.44, 'ease', ['latch', 0, 0.34], 'had'], [0.5, 'work', false], [0.54, 'tilt', [0.05, 0.1, -0.22]],
  [0.56, 'hand', ['slide', 0.36]], [0.92, 'grip', 0.25], [0.93, 'grab'], [0.99, 'drag', 42], [1.16, 'let'], [1.18, 'tilt', [0, 0, 0]],
  [1.16, 'hand', ['support', 0.36, true]]
];
// How hard a foot lands: 0.3 slowly while aiming, 0.5 walking, 0.8 in a hurry
export const stepForce = speed => max(0.15, min(1, 0.12 + speed * 0.223));

// A magazine that fell out at [x, y, z]: when it lands, on what and how hard. solids = boxes from createBodies
export function landing([x, y, z], solids) {
  let top = 0, surface = 'concrete';
  for (const { min: lo, max: hi, surface: s } of solids) if (x > lo.x && x < hi.x && z > lo.z && z < hi.z && hi.y < y && hi.y > top) { top = hi.y; surface = s; }
  const fall = max(0, y - top);
  return { time: sqrt(2 * fall / G), y: top, surface, force: min(1, sqrt(2 * G * fall) / 7) };
}
