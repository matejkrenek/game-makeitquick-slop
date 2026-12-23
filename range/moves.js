// What the body of the player does and how strong it is, for the weapon and for the sound. Only numbers, runs in Node
const { min, max, hypot, exp, sqrt } = Math, G = 9.81;

// Reloading: [time in s, what, value, needs]. `grip` = the sound of a glove taking hold, `hand` = [where the left hand goes, how long it takes, free = it lets the part go],
// `carry` = a full magazine comes from the belt to the grip in that time, the rest are actions of the weapon, `needs` = only then.
// About 2.2 s from the magazine catch to the slide, as a calm shooter does it
const RELOAD = [
  [0, 'catch', true, 'had'], [0.24, 'catch', false, 'had'],
  [0.05, 'hand', ['pouch', 0.42]],
  [0.56, 'hand', ['magazine', 0]], [0.57, 'carry', 0.5],
  [0.62, 'grip', 0.5],                          // a full magazine out of the pouch
  [1.1, 'insert', 15], [1.13, 'push', [9, 420]], // up into the grip
  [1.16, 'hand', ['magazine-push', 0.2]],       // fingers would hit the grip, so the palm goes under it
  [1.52, 'push', [0, 1050]],                    // the palm drives it in
  [1.62, 'hand', ['slide', 0.32], 'open'], [1.62, 'hand', ['support', 0.32], 'closed'],
  [1.95, 'grip', 0.25, 'open'], [1.96, 'grab', undefined, 'open'], [2.02, 'drag', 42, 'open'], [2.09, 'let', undefined, 'open'],
  [2.09, 'hand', ['support', 0.34, true], 'open']
];
// had = a magazine is in the weapon, open = the slide is held open. The pauses are never quite the same
export function reloading({ had, open }, random = Math.random) {
  const has = { had, open, closed: !open }, list = RELOAD.filter(([, , , needs]) => !needs || has[needs]);
  let t = 0, before = list[0][0];
  return list.map(([at, what, value]) => { t += (at - before) * (0.92 + 0.16 * random()); before = at; return [t, what, value]; });
}

// How hard a foot lands: 0.3 slowly while aiming, 0.5 walking, 0.8 in a hurry
export const stepForce = speed => max(0.15, min(1, 0.12 + speed * 0.223));

// Sleeves rub when the arms turn, with the view or thrown by a shot. Returns 0 to 1. dt = real time, yaw, pitch and kick in radians
export function createSleeve() {
  let last = null, seen = 0;
  return (dt, ...angles) => {
    const speed = last && dt > 0 ? hypot(...angles.map((a, i) => a - last[i])) / dt : 0;
    last = angles;
    seen += (min(1, speed / 6) - seen) * (1 - exp(-dt * (speed / 6 > seen ? 30 : 12)));
    return seen < 0.01 ? 0 : seen;
  };
}

// A magazine that fell out at [x, y, z]: when it lands, on what and how hard. solids = boxes from createBodies
export function landing([x, y, z], solids) {
  let top = 0, surface = 'concrete';
  for (const { min: lo, max: hi, surface: s } of solids) if (x > lo.x && x < hi.x && z > lo.z && z < hi.z && hi.y < y && hi.y > top) { top = hi.y; surface = s; }
  const fall = max(0, y - top);
  return { time: sqrt(2 * fall / G), y: top, surface, force: min(1, sqrt(2 * G * fall) / 7) };
}
