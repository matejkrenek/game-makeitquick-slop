// How the AK-47 moves, as data for createPistol of the engine (format in engine/README.md, Weapons). Lengths in mm, s, N, kg. The slide is the bolt carrier here.
// Tuned so that it looks right and shoots about ten rounds a second, it is not a description of the real parts
const TRAVEL = 100, LAG = 6, COIL = 143, OUT = 170;   // LAG = how far the carrier goes before it takes the bolt with it, COIL = length of the recoil spring, OUT = way of the magazine

export const mechanics = {
  units: { slide: ['bolt_carrier', 'bolt'] },
  strip: ['slide'],
  slide: {
    mass: 0.52, travel: TRAVEL, friction: 3, spring: [16, 0.1],
    kick: 5000, front: 3000, hand: 1300,
    bounce: 0.06,
    battery: 1, disconnect: 2, unlock: LAG,
    cock: 44, eject: 66, pickup: 73, stop: 200   // nothing holds it open after the last round
  },
  feed: {
    drag: 10, end: 40, tight: 5,
    face: [[0, 0], [LAG, 0], [TRAVEL, TRAVEL - LAG]],
    height: [[6, 0], [14, -1], [30, -3.5], [46, -6.5], [60, -11.5], [73, -15]],
    nose: [[6, 0], [14, 7], [30, 8], [46, 9.5], [60, 11], [73, 9.5]]
  },
  trigger: { travel: 10, wall: 5, break: 8, reset: 4.5, dead: 0, pull: 120, back: 400, fast: 250 },
  // The hammer: pulled back by 10, the carrier pushes it a little further
  striker: { stroke: 10, preset: 1, fall: 0.006, cam: [[12, 0], [44, 10.6]] },
  barrel: { part: 'barrel', length: 415 },
  bullet: { speed: 715000 },
  magazine: {
    part: 'magazine', round: i => 'mag_round_' + String(i).padStart(2, '0'), curved: true,
    rounds: 30, pitch: 5.6, length: OUT, hand: 900, fast: 1400, cling: 3, rise: 0.012
  },
  takedown: { from: 200, best: 200, relock: 4, rail: 60 },   // it is not taken apart yet
  sounds: { fire: 'rifle-fire', 'brake-fire': 'rifle-brake-fire', 'slide-rear': 'carrier-rear', 'slide-front': 'carrier-front', 'dry-fire': 'hammer-fall', 'trigger-dead': 'hammer-trigger-dead', 'magazine-seat': 'steel-magazine-seat', 'magazine-release': 'steel-magazine-release' },
  moves: [
    { part: 'bolt_carrier', by: 'slide', move: [0, 0, 1], curve: [[0, 0], [TRAVEL, TRAVEL]] },
    { part: 'bolt', by: 'slide', move: [0, 0, 1], curve: [[LAG, 0], [TRAVEL, TRAVEL - LAG]] },
    { part: 'bolt', by: 'slide', turn: [0, 0, 1], curve: [[1.5, 0], [LAG, 38]] },
    { part: 'recoil_spring', by: 'slide', scale: [0, 0, 1], curve: [[0, 1], [TRAVEL, 1 - TRAVEL / COIL]] },
    { part: 'hammer', by: 'striker', turn: [1, 0, 0], curve: [[0, -15], [11, 87]] },
    { part: 'trigger', by: 'trigger', turn: [1, 0, 0], curve: [[0, 0], [10, -15]] },
    { part: 'selector', by: 'auto', turn: [1, 0, 0], curve: [[0, -11], [1, 0]] },   // the model stands on automatic, single shots are lower
    { part: 'mag_catch', by: 'catch', turn: [1, 0, 0], curve: [[0, 0], [1, 14]] },
    // The magazine hangs on its front edge and swings out by its back first
    { part: 'magazine', by: 'magazine', turn: [1, 0, 0], curve: [[0, 0], [40, 24]] },
    { part: 'magazine', by: 'magazine', move: [0, -1, 0], curve: [[0, 0], [40, 27.7], [OUT, 160]] },
    { part: 'magazine', by: 'magazine', move: [0, 0, -1], curve: [[0, 0], [20, 1.5], [40, 5.9], [OUT, 45]] },
    // The follower goes along the curve of the box, the spring below it gets shorter
    { part: 'mag_follower', by: 'column', move: [0, -1, 0], curve: [[0, 0], [1, 3.1], [2, 7.9], [5, 23.9], [10, 48.3], [15, 71.9], [20, 94.3], [25, 115.1], [30, 134.1]] },
    { part: 'mag_follower', by: 'column', move: [0, 0, -1], curve: [[0, 0], [2, 1], [5, 3.8], [10, 10.6], [15, 20.2], [20, 32.3], [25, 47], [30, 64]] },
    { part: 'mag_follower', by: 'column', turn: [1, 0, 0], curve: [[0, 0], [30, 34]] },
    { part: 'mag_spring', by: 'column', scale: [0, 1, 1], curve: [[0, 1], [1, 0.98], [2, 0.95], [30, 0.16]] }
  ],
  demos: [
    { id: 'shot', name: 'Shot', quick: 'Shoot', set: { rounds: 29, chamber: true }, length: 0.3, script: [[0.01, 'pull', 10, 250], [0.2, 'free']] },
    { id: 'burst', name: 'Automatic fire', quick: 'Automatic', set: { rounds: 29, chamber: true, auto: true }, length: 0.75, script: [[0.01, 'pull', 10, 250], [0.56, 'free']] },
    { id: 'last', name: 'Last round', set: { rounds: 0, chamber: true }, length: 0.55, script: [[0.01, 'pull', 10, 250], [0.2, 'free'], [0.35, 'pull', 10, 250], [0.5, 'free']] },
    { id: 'load', name: 'Load', set: { magazine: false, striker: false }, length: 0.95, script: [[0.02, 'insert', 30], [0.03, 'push'], [0.42, 'grab'], [0.44, 'drag', TRAVEL], [0.6, 'let']] },
    { id: 'reload', name: 'Reload', set: { rounds: 0, chamber: true }, length: 1.55, script: [[0.01, 'pull', 10, 250], [0.2, 'free'], [0.3, 'catch', true], [0.5, 'catch', false], [0.65, 'insert', 30], [0.66, 'push'], [1.02, 'grab'], [1.04, 'drag', TRAVEL], [1.2, 'let']] },
    { id: 'unload', name: 'Unload', set: { rounds: 12, chamber: true }, length: 0.9, script: [[0.02, 'catch', true], [0.25, 'catch', false], [0.4, 'grab'], [0.42, 'drag', TRAVEL], [0.6, 'let']] }
  ]
};
