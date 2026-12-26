// How the pump shotgun moves, as data for createPistol of the engine (format in engine/README.md, Weapons). Lengths in mm, s, N, kg. The slide is its forend with the action bars here.
// Only a hand moves it: back it throws the hull out and lets a shell from the tube onto the lifter, forward it takes that shell into the chamber
const TRAVEL = 95, LAG = 8, SHELLS = 6, PITCH = 58.5, TUBE = -29.4, FIRST = -16, WAY = 300;   // LAG = how far the forend goes before the bolt, PITCH = from one shell in the tube to the next, TUBE = its height, FIRST = base of the first shell in it, WAY = from the belt to there

// The way of a shell in the hand: mm that are left, its base [right, up, back] in mm, how its front is turned up and to the left in degrees. Between them it goes along a smooth curve
const PATH = [
  [0, [0, TUBE, FIRST], [0, 0]], [30, [0, TUBE - 0.5, FIRST + 30], [0, 0]], [58, [0, TUBE - 4, FIRST + 57], [5, 0]],
  [84, [-2, TUBE - 24, FIRST + 76], [19, -2]], [115, [-9, -86, 78], [26, -8]], [170, [-34, -146, 92], [28, -14]], [230, [-66, -230, 122], [24, -18]], [WAY, [-100, -340, 160], [15, -20]]
];
// The hand that holds it goes with it until the thumb pushes, then it stays under the port
const HAND = [[0, [-3, -56, 4], [2, 0]], [30, [-3, -54, 22], [4, 0]], [58, [-3, -48, 44], [10, -1]], ...PATH.slice(3)];
function smooth(path, pick, per = 5) {
  const out = [], p = path.map(([t, at, turn]) => [t, pick(at, turn)]), slope = i => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)]; return i ? (b[1] - a[1]) / (b[0] - a[0]) : (p[1][1] - p[0][1]) / p[1][0]; };
  for (let i = 1; i < p.length; i++) for (let k = i > 1 ? 1 : 0; k <= per; k++) {
    const [a, from] = p[i - 1], [b, to] = p[i], h = b - a, s = k / per;
    out.push([a + h * s, (1 + 2 * s) * (1 - s) ** 2 * from + s * (1 - s) ** 2 * h * slope(i - 1) + s * s * (3 - 2 * s) * to + s * s * (s - 1) * h * slope(i)]);
  }
  return out;
}

export const mechanics = {
  units: { slide: ['action_bars', 'bolt'] },
  strip: ['slide'],
  slide: {
    manual: true, mass: 0.6, travel: TRAVEL, friction: 40, spring: [0, 0],
    kick: 1300, front: 1300, hand: 900,   // speeds that count as a full force
    bounce: 0,
    battery: 1, disconnect: 2, unlock: LAG, cock: 44, eject: 78, release: 86, pickup: 92, stop: 200   // nothing holds it open
  },
  feed: {
    drag: 60, end: 60, tight: 5,
    face: [[0, 0], [LAG, 0], [TRAVEL, TRAVEL - LAG]],
    height: [[28, 0], [45, -4], [66, -13], [80, -23], [92, TUBE]],
    nose: [[28, 0], [45, 4], [66, 11], [80, 10], [92, 0]]
  },
  trigger: { travel: 9, wall: 3.5, break: 6.5, reset: 3.5, dead: 0, pull: 120, back: 400, fast: 250 },
  // The hammer: pulled back by 10, the bolt pushes it a little further
  striker: { stroke: 10, preset: 1, fall: 0.006, cam: [[LAG, 0], [44, 10.6]] },
  barrel: { part: 'barrel', length: 444 },
  bullet: { speed: 400000 },
  magazine: {
    tube: true, part: 'magazine', round: i => 'mag_round_' + String(i).padStart(2, '0'),
    rounds: SHELLS, pitch: PITCH, at: [TUBE, FIRST], way: WAY, port: 84, rise: 0.05,
    length: 100, hand: 500, fast: 1000, cling: 3
  },
  takedown: { from: 200, best: 200, relock: 4, rail: 60 },   // it is not taken apart yet
  sounds: {
    fire: 'shotgun-fire', 'choke-fire': 'shotgun-choke-fire', 'duckbill-fire': 'shotgun-duckbill-fire', 'dry-fire': 'shotgun-dry-fire', 'sear-break': 'shotgun-sear-break', 'trigger-dead': 'shotgun-trigger-dead',
    'slide-grab': 'shotgun-pump-grab', 'barrel-unlock': 'shotgun-pump-unlock', 'round-extract': 'shotgun-extract', 'slide-rear': 'shotgun-pump-rear', eject: 'shotgun-eject',
    'round-strip': 'shotgun-lifter', 'round-chamber': 'shotgun-round-chamber', 'slide-front': 'shotgun-pump-front', 'barrel-lock': 'shotgun-barrel-lock', 'slide-move': 'shotgun-pump-move',
    'round-offer': 'shotgun-shell-offer', 'round-press': 'shotgun-shell-press', 'round-in': 'shotgun-shell-in',
    'case-hit': 'shotgun-case-hit', 'case-rest': 'shotgun-case-rest', 'bullet-hit': 'shotgun-pellets-hit'
  },
  moves: [
    { part: 'action_bars', by: 'slide', move: [0, 0, 1], curve: [[0, 0], [TRAVEL, TRAVEL]] },
    { part: 'bolt', by: 'slide', move: [0, 0, 1], curve: [[LAG, 0], [TRAVEL, TRAVEL - LAG]] },
    { part: 'hammer', by: 'striker', turn: [1, 0, 0], curve: [[0, -14], [11, 52]] },
    { part: 'trigger', by: 'trigger', turn: [1, 0, 0], curve: [[0, 0], [9, -14]] },
    // The lifter closes the port from below. A shell in the hand pushes it up, and it brings up the one for the chamber
    { part: 'lifter', by: 'lift', turn: [1, 0, 0], curve: [[0, 0], [1, 19]] },
    { part: 'lifter', by: 'raise', turn: [1, 0, 0], curve: [[4, 0], [18, 20], [62, 20], [80, 9], [92, 0]] },
    { part: 'mag_follower', by: 'column', move: [0, 0, -1], curve: [[0, 0], [SHELLS, SHELLS * PITCH]] },
    { part: 'mag_spring', by: 'column', scale: [0, 0, 1], curve: [[0, 1], [SHELLS, 0.08]] },
    ...[['round_load', PATH], ['load_hand', HAND]].flatMap(([part, path]) => [
      ...[0, 1, 2].map(i => ({ part, by: 'load', move: [0, 1, 2].map(k => +(k === i)), curve: smooth(path, at => at[i]) })),
      ...[0, 1].map(i => ({ part, by: 'load', turn: [+(i === 0), +(i === 1), 0], curve: smooth(path, (at, turn) => turn[i]) }))
    ])
  ],
  demos: [
    { id: 'shot', name: 'Shot and pump', quick: 'Shoot', set: { rounds: 5, chamber: true }, length: 0.75, script: [[0.01, 'pull', 9, 250], [0.2, 'free'], [0.24, 'grab'], [0.24, 'drag', TRAVEL, 1000], [0.38, 'drag', 0, 1000], [0.5, 'let']] },
    { id: 'pump', name: 'Slow pump', set: { rounds: 5, chamber: true }, length: 1.4, script: [[0.1, 'grab'], [0.1, 'drag', TRAVEL, 260], [0.65, 'drag', 0, 260], [1.1, 'let']] },
    { id: 'load', name: 'Shells into the tube', set: { rounds: 2, chamber: true }, length: 1.5, script: [[0.05, 'shell'], [0.06, 'feed', 90, 900], [0.35, 'feed', 0, 420], [0.7, 'shell'], [0.71, 'feed', 90, 900], [1, 'feed', 0, 420]] },
    { id: 'last', name: 'Last shell', set: { rounds: 0, chamber: true }, length: 1, script: [[0.01, 'pull', 9, 250], [0.2, 'free'], [0.24, 'grab'], [0.24, 'drag', TRAVEL, 1000], [0.38, 'drag', 0, 1000], [0.5, 'let'], [0.7, 'pull', 9, 250], [0.9, 'free']] }
  ]
};
