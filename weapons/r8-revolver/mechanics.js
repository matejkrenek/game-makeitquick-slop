// How the R8 revolver moves, as data for createRevolver of the engine (format in engine/README.md, Weapons). Lengths in mm, degrees, s.
// The trigger does everything: it turns the cylinder by one chamber, draws the hammer back and lets it go. A thumb may cock the hammer first, then the pull is short.
// Tuned so that it looks and feels right in the game, it is not a description of the real parts
// The model is this much smaller than the real one (UNIT in tools/blender/revolver.py). Lengths here stay those of the real one, only what is seen gets smaller
export const SIZE = 0.87;
const ROD = 27, WAY = 330, CHAMBERS = 8;
export const OUT = 90;               // how far the crane turns, degrees. A quarter, so that the chambers stand in the same places as in the frame
const AXIS = -15.2, CRANE = [-7, -36]; // height of the axis of the cylinder, the pin of the crane [right, up]. The same as in the model
// The axis of the cylinder when it is out
const OPEN = [CRANE[0] - (AXIS - CRANE[1]), CRANE[1] - CRANE[0]];
const two = i => String(i).padStart(2, '0');

// The way of a speedloader in the hand: mm that are left, where its middle is compared to the open cylinder [right, up, back] in mm, how its front is turned up and to the left and how it is rolled, in degrees
const PATH = [
  [0, [0, 0, 0], [0, 0, 0]], [20, [0, 0, 20], [0, 0, 0]], [42, [0, 0.5, 42], [0, 0, 4]], [62, [-2, -3, 61], [4, -3, 12]],
  [100, [-12, -24, 90], [14, -10, 20]], [160, [-34, -78, 116], [26, -20, 30]], [240, [-62, -160, 146], [30, -26, 36]], [WAY, [-92, -262, 176], [24, -30, 40]]
];
function smooth(path, pick, per = 5) {
  const out = [], p = path.map(([t, at, turn]) => [t, pick(at, turn)]), slope = i => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)]; return i ? (b[1] - a[1]) / (b[0] - a[0]) : (p[1][1] - p[0][1]) / p[1][0]; };
  for (let i = 1; i < p.length; i++) for (let k = i > 1 ? 1 : 0; k <= per; k++) {
    const [a, from] = p[i - 1], [b, to] = p[i], h = b - a, s = k / per;
    out.push([a + h * s, (1 + 2 * s) * (1 - s) ** 2 * from + s * (1 - s) ** 2 * h * slope(i - 1) + s * s * (3 - 2 * s) * to + s * s * (s - 1) * h * slope(i)]);
  }
  return out;
}
const seen = curve => curve.map(([x, y]) => [x, y * SIZE]);
const chambers = Array.from({ length: CHAMBERS }, (_, i) => 'mag_round_' + two(i + 1));

export const mechanics = {
  size: SIZE,
  cylinder: { chambers: CHAMBERS, pull: [[0.08, 0], [0.8, 1]], fast: 900, free: 1100, friction: 260, drag: 0.9 },   // pull = how far the next chamber is by the way of the hammer, drag = how much a quick spin slows down
  hammer: { fall: 0.006, high: 1, fast: 12, pull: [[1, 0], [12.4, 1]] },
  crane: { fast: 14 },
  rod: { travel: ROD, back: 420, hand: 200, quick: 350, fast: 900 },
  loader: { part: 'loader', round: i => 'load_round_' + two(i), way: WAY, nose: 42, free: 60, hand: 500, fast: 700 },
  // wall = the cylinder is locked and only the hammer is left, single = where a cocked hammer holds the trigger, light = where it lets it go
  trigger: { travel: 14, wall: 10, break: 12.4, reset: 3.5, single: 8.5, light: 9.8, blocked: 2.5, pull: 130, back: 480, fast: 260 },
  barrel: { part: 'barrel', length: 127 },
  bullet: { speed: 420000 },
  magazine: { part: 'cylinder', round: i => 'mag_round_' + two(i), rounds: CHAMBERS, pitch: 45, length: 41, hand: 500, fast: 900, cling: 3, rise: 0.02 },
  units: {}, strip: [],
  sounds: { fire: 'revolver-fire', 'dry-fire': 'hammer-fall', 'trigger-dead': 'hammer-trigger-dead', 'sear-break': 'revolver-sear-break', 'trigger-reset': 'revolver-trigger-reset', 'magazine-out': 'loader-drop' },
  moves: [
    { part: 'trigger', by: 'trigger', turn: [1, 0, 0], curve: [[0, 0], [14, -27]] },
    { part: 'hammer', by: 'hammer', turn: [1, 0, 0], curve: [[0, 0], [1, 36]] },
    { part: 'latch', by: 'catch', move: [0, 0, -1], curve: seen([[0, 0], [1, 3.4]]) },
    { part: 'crane', by: 'crane', turn: [0, 0, 1], curve: [[0, 0], [1, OUT]] },
    { part: 'cylinder', by: 'cylinder', turn: [0, 0, 1], curve: [[0, 0], [360, 360]] },
    // The rod takes the star and everything that stands on it
    ...['ejector', 'hand_rod', ...chambers].map(part => ({ part, by: 'rod', move: [0, 0, 1], curve: seen([[0, 0], [ROD, ROD]]) })),
    { part: 'loader_knob', by: 'held', turn: [0, 0, 1], curve: [[0, 40], [1, 0]] },
    { part: 'loader', by: 'load', move: [1, 0, 0], curve: [[0, OPEN[0] * SIZE], [WAY, OPEN[0] * SIZE]] }, { part: 'loader', by: 'load', move: [0, 1, 0], curve: [[0, OPEN[1] * SIZE], [WAY, OPEN[1] * SIZE]] },
    ...[0, 1, 2].map(i => ({ part: 'loader', by: 'load', move: [0, 1, 2].map(k => +(k === i)), curve: seen(smooth(PATH, at => at[i])) })),
    ...[0, 1, 2].map(i => ({ part: 'loader', by: 'load', turn: [0, 1, 2].map(k => +(k === i)), curve: smooth(PATH, (at, turn) => turn[i]) }))
  ],
  demos: [
    { id: 'shot', name: 'Shot', quick: 'Shoot', set: { rounds: 8 }, length: 0.45, script: [[0.01, 'pull', 14, 130], [0.2, 'free']] },
    { id: 'cocked', name: 'Hammer cocked by the thumb', set: { rounds: 8 }, length: 0.7, script: [[0.02, 'cock', 8], [0.35, 'pull', 14, 60], [0.5, 'free']] },
    { id: 'last', name: 'Last round', set: { rounds: 1 }, length: 0.8, script: [[0.01, 'pull', 14, 130], [0.2, 'free'], [0.4, 'pull', 14, 130], [0.6, 'free']] },
    { id: 'reload', name: 'Reload', set: { rounds: 0 }, length: 2.4, script: [
      [0.05, 'catch', true], [0.12, 'swing', 1, 9], [0.3, 'catch', false], [0.4, 'rod', ROD, 900], [0.5, 'let'], [0.7, 'loader'], [0.71, 'feed', 42, 900], [1.25, 'feed', 0, 420], [1.45, 'release'], [1.5, 'feed', 70, 500], [1.7, 'toss'], [1.8, 'swing', 0, 9]] },
    { id: 'unload', name: 'Unload', set: { rounds: 5 }, length: 1.2, script: [[0.05, 'catch', true], [0.12, 'swing', 1, 7], [0.3, 'catch', false], [0.45, 'rod', ROD, 900], [0.6, 'let'], [0.8, 'swing', 0, 8]] },
    { id: 'spin', name: 'Spin of the cylinder', set: { rounds: 8, open: true }, length: 2.2, script: [[0.1, 'spin', 1500], [1.9, 'swing', 0, 8]] }
  ]
};
