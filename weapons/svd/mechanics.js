// How the Dragunov SVD moves, as data for createPistol of the engine (format in engine/README.md, Weapons). Lengths in mm, s, N, kg. The slide is the bolt carrier.
// One shot for each pull. Tuned so that it looks right, it is not a description of the real parts
const TRAVEL = 102, LAG = 6, COIL = 154, OUT = 150, ROUNDS = 10;   // LAG = how far the carrier goes before it takes the bolt with it, COIL = length of the recoil spring, OUT = way of the magazine

export const mechanics = {
  units: { slide: ['bolt_carrier', 'bolt'] },
  strip: ['slide'],
  slide: {
    mass: 0.6, travel: TRAVEL, friction: 3, spring: [15, 0.09],
    kick: 4600, front: 2700, hand: 1300,
    bounce: 0.05,
    battery: 1, disconnect: 2, unlock: LAG,
    cock: 46, eject: 78, pickup: 89, stop: 200   // nothing holds it open after the last round
  },
  feed: {
    drag: 11, end: 44, tight: 5,
    face: [[0, 0], [LAG, 0], [TRAVEL, TRAVEL - LAG]],
    height: [[6, 0], [16, -0.6], [36, -3.5], [56, -8], [74, -12.4], [89, -14.2]],
    nose: [[6, 0], [16, 4], [36, 7.5], [56, 8.5], [74, 5], [89, 0]]
  },
  trigger: { travel: 7, wall: 3.5, break: 5, reset: 3, dead: 0, pull: 110, back: 400, fast: 220 },
  // The hammer: pulled back by 10, the carrier pushes it a little further
  striker: { stroke: 10, preset: 1, fall: 0.005, cam: [[12, 0], [46, 10.6]] },
  barrel: { part: 'barrel', length: 622 },
  bullet: { speed: 830000 },
  magazine: {
    part: 'magazine', round: i => 'mag_round_' + String(i).padStart(2, '0'), curved: true,
    rounds: ROUNDS, pitch: 7.7, length: OUT, hand: 900, fast: 1400, cling: 3, rise: 0.014
  },
  takedown: { from: 200, best: 200, relock: 4, rail: 60 },   // it is not taken apart yet
  sounds: { fire: 'marksman-fire', 'slide-rear': 'marksman-rear', 'slide-front': 'carrier-front', 'dry-fire': 'hammer-fall', 'trigger-dead': 'hammer-trigger-dead', 'magazine-seat': 'steel-magazine-seat', 'magazine-release': 'steel-magazine-release' },
  moves: [
    { part: 'bolt_carrier', by: 'slide', move: [0, 0, 1], curve: [[0, 0], [TRAVEL, TRAVEL]] },
    { part: 'bolt', by: 'slide', move: [0, 0, 1], curve: [[LAG, 0], [TRAVEL, TRAVEL - LAG]] },
    { part: 'bolt', by: 'slide', turn: [0, 0, 1], curve: [[1.5, 0], [LAG, 38]] },
    { part: 'recoil_spring', by: 'slide', scale: [0, 0, 1], curve: [[0, 1], [TRAVEL, 1 - TRAVEL / COIL]] },
    { part: 'hammer', by: 'striker', turn: [1, 0, 0], curve: [[0, -8], [11, 62]] },
    { part: 'trigger', by: 'trigger', turn: [1, 0, 0], curve: [[0, 0], [7, -11]] },
    { part: 'mag_catch', by: 'catch', turn: [1, 0, 0], curve: [[0, 0], [1, 14]] },
    // The magazine hangs on its front edge and swings out by its back first
    { part: 'magazine', by: 'magazine', turn: [1, 0, 0], curve: [[0, 0], [40, 17]] },
    { part: 'magazine', by: 'magazine', move: [0, -1, 0], curve: [[0, 0], [40, 26], [OUT, 145]] },
    { part: 'magazine', by: 'magazine', move: [0, 0, -1], curve: [[0, 0], [20, 1], [40, 4], [OUT, 34]] },
    // The follower lies under the lowest round, the spring below it gets shorter
    { part: 'mag_follower', by: 'column', move: [0, -1, 0], curve: [[1, 0], [2, 11.4], [3, 19.1], [10, 73]] },
    { part: 'mag_spring', by: 'column', scale: [0, 1, 0], curve: [[1, 1], [2, 0.86], [3, 0.765], [10, 0.1]] }
  ],
  demos: [
    { id: 'shot', name: 'Shot', quick: 'Shoot', set: { rounds: 9, chamber: true }, length: 0.4, script: [[0.01, 'pull', 7, 220], [0.25, 'free']] },
    { id: 'double', name: 'Two quick shots', set: { rounds: 9, chamber: true }, length: 0.8, script: [[0.01, 'pull', 7, 250], [0.16, 'free'], [0.3, 'pull', 7, 250], [0.5, 'free']] },
    { id: 'last', name: 'Last round', set: { rounds: 0, chamber: true }, length: 0.65, script: [[0.01, 'pull', 7, 220], [0.2, 'free'], [0.4, 'pull', 7, 220], [0.6, 'free']] },
    { id: 'load', name: 'Load', set: { magazine: false, striker: false }, length: 1, script: [[0.02, 'insert', ROUNDS], [0.03, 'push'], [0.42, 'grab'], [0.44, 'drag', TRAVEL], [0.62, 'let']] },
    { id: 'reload', name: 'Reload', set: { rounds: 0, chamber: true }, length: 1.6, script: [[0.01, 'pull', 7, 220], [0.2, 'free'], [0.3, 'catch', true], [0.5, 'catch', false], [0.65, 'insert', ROUNDS], [0.66, 'push'], [1.02, 'grab'], [1.04, 'drag', TRAVEL], [1.22, 'let']] },
    { id: 'unload', name: 'Unload', set: { rounds: 6, chamber: true }, length: 0.95, script: [[0.02, 'catch', true], [0.25, 'catch', false], [0.4, 'grab'], [0.42, 'drag', TRAVEL], [0.62, 'let']] }
  ]
};
