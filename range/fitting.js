// Things on the muzzle are screwed on and off by the left hand. Only numbers, runs in Node. The format of the moves is described in moves.js, new ones here:
// `fit` = 'on' | 'off': from now on it goes by fittingAt(), `say` = [id of a sound, its values]
import { loosely } from './reloads.js';

const { PI, min, max } = Math, N = [0, 0, 0], RAD = PI / 180, TURN = 78 * RAD, TURNS = 4, WRIST = [-12 * RAD, 62 * RAD];   // one turn, how many when it is not said, where the hand begins and how far it turns: less, the fingers roll it the rest
const soft = k => { k = max(0, min(1, k)); return k * k * (3 - 2 * k); };
const BRING = 0.52, PUSH = 0.1, TWIST = 0.19, BACK = 0.13;      // s: from the belt to the muzzle, onto the thread, one turn, the fingers let go and take it again
const DEEP = 0.011, NEAR = 0.034, FROM = [-0.2, -0.36, 0.2];    // m: length of the thread, how far in front of the barrel it is lined up, the belt from the muzzle
const screwing = turns => turns * TWIST + (turns - 1) * BACK;
// How long it takes, s
export const lengthOf = (turns = TURNS) => BRING + PUSH + screwing(turns);

// Where it is t seconds after `fit`: { at: metres from its place on the barrel, turn: radians [up, left, roll], hand: roll of the hand that holds it, open: 0 the fingers hold, 1 they are open, done }
export function fittingAt(way, t, turns = TURNS, belt = FROM) {
  const SCREW = screwing(turns), all = lengthOf(turns), s = way === 'on' ? t : all - t;       // off is the same the other way round
  const done = t >= all, bring = soft(s / BRING), push = soft((s - BRING) / PUSH), x = max(0, min(SCREW, s - BRING - PUSH)), n = min(turns - 1, Math.floor(x / (TWIST + BACK) + 1e-9)), into = x - n * (TWIST + BACK);
  const twist = soft(into / TWIST), back = soft((into - TWIST) / BACK), turned = n + twist;
  // Over a curve: from the belt out in front of the weapon, then straight onto the thread
  const k = bring, q = 1 - k, front = -NEAR - 0.05 * q, z = q * q * belt[2] + (1 - q * q) * front;
  const screwed = -DEEP * (1 - turned / turns), gap = k < 1 ? z : -NEAR + (NEAR - DEEP) * push + (push === 1 ? screwed + DEEP : 0);
  return {
    done, at: [q * q * belt[0] + 2 * k * q * -0.05, q * q * belt[1] + 2 * k * q * -0.12, gap],
    turn: [-0.9 * q * q, 0.5 * q * q, (turned - turns) * TURN],
    hand: WRIST[0] + (twist - back) * WRIST[1], open: Math.sin(PI * max(0, min(1, (into - TWIST) / BACK))) * (n < turns - 1 ? 1 : 0)
  };
}

const START = [[0, 'work', true], [0, 'wrist', [42, 34]]], HELD = [[0.06, 0.34, 0.24], [0.05, -0.015, 0.15], 0.6];   // the weapon comes closer and shows its muzzle to the left hand
const end = at => [[at, 'hand', ['support', 0.46, true]], [at + 0.06, 'pose', [N, N, 0.55]], [at + 0.1, 'wrist', null], [at + 0.14, 'work', false]];
const twists = (at, turns) => Array.from({ length: turns }, (_, i) => [at + i * (TWIST + BACK) + 0.01, 'say', ['muzzle-turn', { force: (i + 1) / turns }]]);
const TAKE = 0.36, on = (turns, grip, held) => [
  ...START, [0, 'hand', ['pouch', TAKE]], [0.02, 'pose', held],
  [TAKE, 'fit', 'on'], [TAKE, 'hand', [grip, 0.12, true]], [TAKE + 0.02, 'grip', 0.4],
  [TAKE + BRING + 0.04, 'say', ['muzzle-start', {}]], ...twists(TAKE + BRING + PUSH, turns),
  [TAKE + lengthOf(turns), 'say', ['muzzle-seat', {}]], ...end(TAKE + lengthOf(turns) + 0.06)
];
const off = (turns, grip, held) => [
  ...START, [0.02, 'hand', [grip, 0.44]], [0.02, 'pose', held], [0.46, 'grip', 0.35],
  [0.5, 'fit', 'off'], [0.5, 'say', ['muzzle-loose', {}]], ...twists(0.5, turns),
  [0.5 + screwing(turns), 'say', ['muzzle-start', {}]], ...end(0.5 + lengthOf(turns) + 0.02)
];
// way = 'on' | 'off', turns, grip and held from the option, see weapons/muzzle/muzzles.js. Tools are exact, so only the weapon drifts a little
export const fitting = (way, { turns = TURNS, grip = 'suppressor', held = HELD } = {}) => (now, random = Math.random) => loosely((way === 'on' ? on : off)(turns, grip, held).map(m => m.slice()).sort((a, b) => a[0] - b[0]), random, 0.5);
