// How the Saiga-12 moves, as data for createPistol of the engine (format in engine/README.md, Weapons). Lengths in mm, s, N, kg. The slide is the bolt carrier here.
// The action of the AK-47 for a whole shell: one shot for each pull, the next shell comes by itself. Tuned so that it looks right, it is not a description of the real parts
export const ROUNDS = 8;
const TRAVEL = 100, LAG = 6, COIL = 143, OUT = 170;   // LAG = how far the carrier goes before it takes the bolt with it, COIL = length of the recoil spring, OUT = way of the magazine

export const mechanics = {
  units: { slide: ['bolt_carrier', 'bolt'] },
  strip: ['slide'],
  slide: {
    mass: 0.62, travel: TRAVEL, friction: 3, spring: [16, 0.1],
    kick: 4600, front: 2800, hand: 1300,
    bounce: 0.05,
    battery: 1, disconnect: 2, unlock: LAG,
    cock: 44, eject: 72, pickup: 78, stop: 200   // nothing holds it open after the last shell
  },
  feed: {
    drag: 14, end: 40, tight: 5,
    face: [[0, 0], [LAG, 0], [TRAVEL, TRAVEL - LAG]],
    height: [[6, 0], [16, -1], [32, -4.5], [48, -9], [62, -15], [78, -19.3]],
    nose: [[6, 0], [16, 5], [32, 8], [48, 9], [62, 7], [78, -2]]
  },
  trigger: { travel: 10, wall: 5, break: 8, reset: 4.5, dead: 0, pull: 120, back: 400, fast: 250 },
  // The hammer: pulled back by 10, the carrier pushes it a little further
  striker: { stroke: 10, preset: 1, fall: 0.006, cam: [[12, 0], [44, 10.6]] },
  barrel: { part: 'barrel', length: 430 },
  bullet: { speed: 400000 },
  magazine: {
    part: 'magazine', round: i => 'mag_round_' + String(i).padStart(2, '0'), curved: true,
    rounds: ROUNDS, pitch: 21.6, length: OUT, hand: 900, fast: 1400, cling: 3, rise: 0.022
  },
  takedown: { from: 200, best: 200, relock: 4, rail: 60 },   // it is not taken apart yet
  sounds: {
    fire: 'saiga-fire', 'choke-fire': 'shotgun-choke-fire', 'duckbill-fire': 'shotgun-duckbill-fire', 'slide-rear': 'saiga-rear', 'slide-front': 'saiga-front', 'dry-fire': 'hammer-fall', 'trigger-dead': 'hammer-trigger-dead',
    'magazine-seat': 'saiga-magazine-seat', 'magazine-release': 'saiga-magazine-release',
    'round-extract': 'shotgun-extract', eject: 'shotgun-eject', 'round-chamber': 'shotgun-round-chamber',
    'case-hit': 'shotgun-case-hit', 'case-rest': 'shotgun-case-rest', 'bullet-hit': 'shotgun-pellets-hit'
  },
  moves: [
    { part: 'bolt_carrier', by: 'slide', move: [0, 0, 1], curve: [[0, 0], [TRAVEL, TRAVEL]] },
    { part: 'bolt', by: 'slide', move: [0, 0, 1], curve: [[LAG, 0], [TRAVEL, TRAVEL - LAG]] },
    { part: 'bolt', by: 'slide', turn: [0, 0, 1], curve: [[1.5, 0], [LAG, 38]] },
    { part: 'recoil_spring', by: 'slide', scale: [0, 0, 1], curve: [[0, 1], [TRAVEL, 1 - TRAVEL / COIL]] },
    { part: 'hammer', by: 'striker', turn: [1, 0, 0], curve: [[0, -15], [11, 87]] },
    { part: 'trigger', by: 'trigger', turn: [1, 0, 0], curve: [[0, 0], [10, -15]] },
    { part: 'selector', by: 'auto', turn: [1, 0, 0], curve: [[0, -11], [1, -11]] },   // always down, it has only single shots
    { part: 'mag_catch', by: 'catch', turn: [1, 0, 0], curve: [[0, 0], [1, 14]] },
    // The magazine hangs on its front edge and swings out by its back first
    { part: 'magazine', by: 'magazine', turn: [1, 0, 0], curve: [[0, 0], [40, 22]] },
    { part: 'magazine', by: 'magazine', move: [0, -1, 0], curve: [[0, 0], [40, 29], [OUT, 165]] },
    { part: 'magazine', by: 'magazine', move: [0, 0, -1], curve: [[0, 0], [20, 1.5], [40, 5.9], [OUT, 45]] },
    // The follower goes along the curve of the box, the spring below it gets shorter
    { part: 'mag_follower', by: 'column', move: [0, -1, 0], curve: [[0, 0.0], [1, 16.3], [2, 37.0], [3, 57.7], [4, 78.4], [5, 99.0], [6, 119.6], [7, 140.1], [8, 160.5]] },
    { part: 'mag_follower', by: 'column', move: [0, 0, -1], curve: [[0, 0.0], [1, -0.6], [2, -0.8], [3, -0.4], [4, 0.6], [5, 2.2], [6, 4.3], [7, 7.1], [8, 10.4]] },
    { part: 'mag_follower', by: 'column', turn: [1, 0, 0], curve: [[0, 0.0], [1, 1.3], [8, 12.7]] },
    { part: 'mag_spring', by: 'column', scale: [0, 1, 1], curve: [[0, 1], [1, 0.91], [8, 0.1]] }
  ],
  demos: [
    { id: 'shot', name: 'Shot', quick: 'Shoot', set: { rounds: 7, chamber: true }, length: 0.4, script: [[0.01, 'pull', 10, 250], [0.25, 'free']] },
    { id: 'burst', name: 'Quick shots', quick: 'Quick shots', set: { rounds: 7, chamber: true }, length: 1.1, script: [[0.01, 'pull', 10, 250], [0.12, 'free'], [0.24, 'pull', 10, 250], [0.35, 'free'], [0.47, 'pull', 10, 250], [0.58, 'free'], [0.7, 'pull', 10, 250], [0.85, 'free']] },
    { id: 'last', name: 'Last shell', set: { rounds: 0, chamber: true }, length: 0.55, script: [[0.01, 'pull', 10, 250], [0.2, 'free'], [0.35, 'pull', 10, 250], [0.5, 'free']] },
    { id: 'load', name: 'Load', set: { magazine: false, striker: false }, length: 0.95, script: [[0.02, 'insert', ROUNDS], [0.03, 'push'], [0.42, 'grab'], [0.44, 'drag', TRAVEL], [0.6, 'let']] },
    { id: 'reload', name: 'Reload', set: { rounds: 0, chamber: true }, length: 1.55, script: [[0.01, 'pull', 10, 250], [0.2, 'free'], [0.3, 'catch', true], [0.5, 'catch', false], [0.65, 'insert', ROUNDS], [0.66, 'push'], [1.02, 'grab'], [1.04, 'drag', TRAVEL], [1.2, 'let']] },
    { id: 'unload', name: 'Unload', set: { rounds: 5, chamber: true }, length: 0.9, script: [[0.02, 'catch', true], [0.25, 'catch', false], [0.4, 'grab'], [0.42, 'drag', TRAVEL], [0.6, 'let']] }
  ]
};
