// How the M79 moves, as data for createRevolver of the engine (format in engine/README.md, Weapons): a revolver with one chamber, whose crane is the whole barrel. Lengths in mm, degrees, s.
// The thumb pushes the latch, the barrel falls open around the hinge, a jerk throws the case out, the left hand pushes the next grenade in and closes it. One pull, one shot.
// Tuned so that it looks and feels right in the game, it is not a description of the real parts
export const OPEN = 48;              // how far the barrel falls, degrees
const HINGE = [-40, -45], WAY = 330, NOSE = 102;   // the pin [up, back], the same as in the model, the way of the hand with a grenade, where the grenade meets the barrel
const rad = Math.PI / 180, sin = Math.sin(OPEN * rad), cos = Math.cos(OPEN * rad);
// The middle of the back of the open barrel [up, back], and the way out of it
const BACK = [HINGE[0] - HINGE[0] * cos - HINGE[1] * sin, HINGE[1] + HINGE[0] * sin - HINGE[1] * cos];
const on = (s, right = 0, up = 0, back = 0) => [right, BACK[0] + s * sin + up, BACK[1] + s * cos + back];

// The way of a grenade in the hand: mm that are left, where its base is [right, up, back] in mm, how its nose is turned up, to the left and how it is rolled, in degrees. Straight along the barrel, then down to the belt
const PATH = [
  [0, on(0), [-OPEN, 0, 0]], [30, on(30), [-OPEN, 0, 0]], [66, on(66), [-OPEN, 0, 0]], [NOSE, on(NOSE, -1), [-OPEN + 1, 0, 6]], [126, on(120, -8, -4, 4), [-OPEN + 8, -6, 14]],
  [170, on(114, -58, -42, -6), [-OPEN + 26, -18, 26]], [240, on(94, -112, -150, 26), [-6, -26, 34]], [WAY, on(74, -146, -280, 66), [8, -30, 40]]
];
function smooth(path, pick, per = 5) {
  const out = [], p = path.map(([t, at, turn]) => [t, pick(at, turn)]), slope = i => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)]; return i ? (b[1] - a[1]) / (b[0] - a[0]) : (p[1][1] - p[0][1]) / p[1][0]; };
  for (let i = 1; i < p.length; i++) for (let k = i > 1 ? 1 : 0; k <= per; k++) {
    const [a, from] = p[i - 1], [b, to] = p[i], h = b - a, s = k / per;
    out.push([a + h * s, (1 + 2 * s) * (1 - s) ** 2 * from + s * (1 - s) ** 2 * h * slope(i - 1) + s * s * (3 - 2 * s) * to + s * s * (s - 1) * h * slope(i)]);
  }
  return out;
}
const axis = i => [0, 1, 2].map(k => +(k === i));

export const mechanics = {
  cylinder: { chambers: 1, pull: [[0.05, 0], [0.5, 1]], fast: 9000, free: 1100, friction: 260, drag: 0.9 },
  hammer: { fall: 0.006, high: 1, fast: 12, pull: [[0.5, 0], [5.5, 1]] },
  crane: { fast: 9 },
  rod: { travel: 12, back: 160, hand: 200, quick: 150, fast: 600 },
  loader: { part: 'loader', round: () => 'load_round_01', way: WAY, nose: NOSE, free: 112, hand: 500, fast: 700, bare: true },
  // The hammer is inside and no thumb cocks it, so `single` and `light` are never used
  trigger: { travel: 8, wall: 3, break: 5.6, reset: 2.2, single: 3, light: 5.6, blocked: 2, pull: 130, back: 420, fast: 250 },
  barrel: { part: 'barrel', length: 356 },
  bullet: { speed: 45000 },   // the real one flies at 76 m/s. Slower it is seen and has to be thrown over things
  magazine: { part: 'crane', round: () => 'mag_round_01', rounds: 1, pitch: 0, length: 99, hand: 500, fast: 900, cling: 0, rise: 0 },
  units: {}, strip: [],
  // Nothing turns in it, so what a cylinder says is not heard
  sounds: {
    fire: 'grenade-fire', 'dry-fire': 'hammer-fall', 'trigger-dead': 'hammer-trigger-dead', 'sear-break': 'shotgun-sear-break', 'trigger-reset': 'revolver-trigger-reset',
    'cylinder-start': '', 'cylinder-lock': '', 'cylinder-tick': '', 'cylinder-latch': 'grenade-latch', 'cylinder-out': 'grenade-unlock', 'cylinder-open': 'grenade-open', 'cylinder-shut': 'grenade-shut',
    'rod-end': '', 'rod-back': '', 'rounds-out': 'grenade-case-out', 'loader-start': 'grenade-start', 'loader-seat': 'grenade-seat', 'rounds-in': '', 'magazine-out': 'grenade-drop', 'case-hit': 'grenade-case-hit'
  },
  moves: [
    { part: 'trigger', by: 'trigger', turn: [1, 0, 0], curve: [[0, 0], [8, -17]] },
    { part: 'latch', by: 'catch', turn: [0, 1, 0], curve: [[0, 0], [1, 15]] },
    { part: 'hammer', by: 'hammer', turn: [1, 0, 0], curve: [[0, 0], [1, 24]] },
    { part: 'crane', by: 'crane', turn: [1, 0, 0], curve: [[0, 0], [1, -OPEN]] },
    // The barrel lifts the case a little while it opens, a jerk does the rest
    ...['extractor', 'mag_round_01'].flatMap(part => [{ part, by: 'crane', move: [0, 0, 1], curve: [[0, 0], [0.3, 0], [1, 5]] }]),
    { part: 'mag_round_01', by: 'rod', move: [0, 0, 1], curve: [[0, 0], [12, 12]] },
    ...[0, 1, 2].flatMap(i => [{ part: 'loader', by: 'load', move: axis(i), curve: smooth(PATH, at => at[i]) }, { part: 'loader', by: 'load', turn: axis(i), curve: smooth(PATH, (at, turn) => turn[i]) }])
  ],
  demos: [
    { id: 'shot', name: 'Shot', quick: 'Shoot', set: { rounds: 1 }, length: 0.5, script: [[0.01, 'pull', 8, 130], [0.2, 'free']] },
    { id: 'reload', name: 'Reload', set: { rounds: 0 }, length: 2.4, script: [
      [0.05, 'catch', true], [0.12, 'swing', 1, 7], [0.32, 'rod', 12, 600], [0.36, 'catch', false], [0.4, 'let'], [0.6, 'loader', 1], [0.61, 'feed', 104, 700], [1.0, 'feed', 0, 420], [1.35, 'release'], [1.4, 'feed', 130, 600], [1.65, 'toss'], [1.75, 'swing', 0, 8]] },
    { id: 'unload', name: 'Unload', set: { rounds: 1 }, length: 1.2, script: [[0.05, 'catch', true], [0.12, 'swing', 1, 6], [0.35, 'rod', 12, 600], [0.4, 'catch', false], [0.45, 'let'], [0.75, 'swing', 0, 7]] }
  ]
};
