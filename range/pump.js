// What hands do with a pump shotgun: pumping, shells into the tube one by one, unloading and looking it over. Only numbers, runs in Node. The format of the moves is described in moves.js, more here:
// `shell` = a shell in the left hand at the belt, `feed` = [mm that are left to its place in the tube, mm/s], `breath` = here the player may break the loading off by the trigger, see `finish` in weapons.js
import { loosely, pick } from './reloads.js';

const FULL = 6, BACK = 95, NONE = [0, 0, 0];
const later = (moves, by) => moves.map(([t, ...rest]) => [t + by, ...rest]);
// Times and speeds are never quite the same: tempo 1 = as written, more = slower
const lived = (moves, tempo) => moves.map(([t, what, value]) => [t * tempo, what, what === 'drag' || what === 'feed' ? [value[0], value[1] / tempo] : value]);

// One pump: the hand starts slowly, pulls to the end, there it turns around at once and pushes. The weapon goes a little the other way than the hand
const PUMP = [
  [0, 'grab'], [0, 'drag', [22, 620]], [0, 'tilt', [0.045, 0.025, 0.05]], [0.034, 'drag', [BACK, 1180]],
  [0.13, 'tilt', [-0.03, -0.02, -0.05]], [0.135, 'drag', [74, 640]], [0.166, 'drag', [0, 1150]], [0.25, 'let'], [0.26, 'tilt', NONE]
];
const LENGTH = 0.27;
// `ways` for pumping after a shot, wait = s after it, when the weapon comes back down
const PUMPS = {
  brisk: { name: 'Pumped at once', often: 3, wait: 0.17, tempo: 1 },
  slam: { name: 'Pumped hard', often: 2, wait: 0.14, tempo: 0.88 },
  steady: { name: 'Pumped on the way down', often: 2, wait: 0.22, tempo: 1.14 }
};
let last = '';
export const pumping = ({ style } = {}, random = Math.random) => {
  last = PUMPS[style] ? style : pick(PUMPS, last, random);
  const { wait, tempo } = PUMPS[last];
  return later(lived(PUMP, tempo * (0.95 + 0.1 * random())), wait * (0.93 + 0.14 * random()));
};

// The left hand comes back to the forend. With an empty chamber it pumps at once
export const finishing = ({ open }, random = Math.random) => {
  // First away from under the weapon while that turns back, otherwise the elbow would swing before the eyes
  const back = [[0, 'work', false], [0, 'tilt', NONE], [0, 'hand', ['pouch', 0.2, true]], [0.13, 'hand', ['support', 0.3, true]], [0.4, 'grip', 0.4]];
  return loosely(open ? [...back, ...later(lived(PUMP, 1.02 + 0.12 * random()), 0.42)] : back, random, 0.6);
};
// One shell: from the belt to the port, a push of the thumb into the tube, and back to the belt
const SHELL = [
  [0, 'shell'], [0, 'hand', ['shell', 0.09, true]], [0.02, 'grip', 0.3], [0.03, 'feed', [120, 1080]], [0.2, 'feed', [62, 520]], [0.21, 'tilt', [0.02, 0.02, -0.06]],
  [0.325, 'feed', [0, 560]], [0.33, 'tilt', [-0.05, -0.02, 0.05]], [0.45, 'breath']
], NEXT = [0.455, 'hand', ['pouch', 0.17, true]], EACH = 0.63;
export const reloadingShells = ({ rounds = 0, open, spare = Infinity }, random = Math.random) => {
  const list = [[0, 'work', true], [0, 'hand', ['pouch', 0.3, true]], [0.06, 'tilt', [0.05, 0, -0.05]]], left = Math.min(FULL - rounds, spare);
  if (left <= 0) return open ? pumping({ style: 'steady' }, random) : [];
  let t = 0.3;
  for (let i = 0; i < left; i++) {
    const tempo = 0.95 + 0.17 * random() + (random() < 0.15 ? 0.14 : 0);   // now and then one does not go so well
    list.push(...later(lived(i < left - 1 ? [...SHELL, NEXT] : SHELL, tempo), t));
    t += (i < left - 1 ? EACH : 0.46) * tempo;
  }
  return [...loosely(list, random, 0.8), ...later(finishing({ open }, random), t)];
};
// Without a shot the action is opened and closed until nothing comes out
export const unloadingShells = ({ rounds = 0, open }, random = Math.random) => {
  const list = [[0, 'work', true], [0, 'tilt', [-0.1, -0.1, 0.75]]], times = rounds + (open ? 0 : 1);
  let t = 0.3;
  for (let i = 0; i < times; i++) { const tempo = 1.3 + 0.2 * random(); list.push(...later(lived(PUMP.filter(m => m[1] !== 'tilt'), tempo), t)); t += (LENGTH + 0.07) * tempo; }
  return loosely([...list, [t + 0.1, 'tilt', NONE], [t + 0.14, 'work', false]], random, 0.6);
};

const LOOKS = {
  sides: { name: 'Both sides', often: 1, moves: [
    [0, 'work', true], [0.05, 'tilt', [0.05, -0.35, 0.95]], [1.15, 'tilt', [0.12, 0.3, 0.1]], [1.4, 'grip', 0.25], [1.5, 'tilt', [0.05, 0.45, -0.35]], [2.5, 'tilt', NONE], [2.55, 'work', false]
  ] },
  // The action opened only so far that the brass of the shell is seen
  chamber: { name: 'Shell in the chamber', often: 1, moves: [
    [0, 'work', true], [0.05, 'tilt', [0.06, 0.25, 1.35]], [0.55, 'grab'], [0.56, 'drag', [36, 170]], [0.9, 'tilt', [0.12, 0.35, 1.5]], [1.7, 'grip', 0.3], [1.75, 'drag', [0, 420]], [1.9, 'let'], [1.95, 'tilt', NONE], [2, 'work', false]
  ] }
};
let looked = '';
export const inspectingPump = Object.assign(({ style } = {}, random = Math.random) => {
  looked = LOOKS[style] ? style : pick(LOOKS, looked, random);
  return loosely(lived(LOOKS[looked].moves, 0.95 + 0.12 * random()), random, 0.8);
}, { ways: LOOKS });
