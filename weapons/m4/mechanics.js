// How the M4 moves, as data for createPistol of the engine (format in engine/README.md, Weapons). Lengths in mm, s, N, kg. The slide is the bolt carrier with its buffer.
// Unlike the AK-47 it stays open after the last round and its charging handle does not move with a shot.
// Tuned so that it looks right and shoots about twelve rounds a second, it is not a description of the real parts
const TRAVEL = 96, LAG = 5, COIL = 178, OUT = 175;   // LAG = how far the carrier goes before it takes the bolt with it, COIL = length of the recoil spring, OUT = way of the magazine

export const mechanics = {
  units: { slide: ['bolt_carrier', 'bolt'] },
  strip: ['slide'],
  slide: {
    mass: 0.42, travel: TRAVEL, friction: 3, spring: [18, 0.12],
    kick: 5300, front: 3400, hand: 1300,
    bounce: 0.05,
    battery: 1, disconnect: 2, unlock: LAG,
    cock: 42, eject: 62, pickup: 74, stop: 88
  },
  feed: {
    drag: 9, end: 40, tight: 5,
    face: [[0, 0], [LAG, 0], [TRAVEL, TRAVEL - LAG]],
    height: [[5, 0], [14, -1], [30, -3.2], [46, -6.2], [60, -10], [74, -13.5]],
    nose: [[5, 0], [14, 5], [30, 7], [46, 8], [60, 7], [74, 1]]
  },
  trigger: { travel: 8, wall: 4, break: 6, reset: 3.5, dead: 0, pull: 110, back: 400, fast: 250 },
  // The hammer: pulled back by 10, the carrier pushes it a little further
  striker: { stroke: 10, preset: 1, fall: 0.005, cam: [[12, 0], [42, 10.6]] },
  barrel: { part: 'barrel', length: 368 },
  bullet: { speed: 880000 },
  magazine: {
    part: 'magazine', round: i => 'mag_round_' + String(i).padStart(2, '0'), curved: true,
    rounds: 30, pitch: 4.87, length: OUT, hand: 900, fast: 1400, cling: 3, rise: 0.011
  },
  takedown: { from: 200, best: 200, relock: 4, rail: 60 },   // it is not taken apart yet
  sounds: { fire: 'm4-fire', 'brake-fire': 'm4-brake-fire', 'slide-rear': 'm4-rear', 'slide-front': 'm4-front', 'slide-catch': 'm4-catch', 'dry-fire': 'm4-dry-fire', 'trigger-dead': 'hammer-trigger-dead', 'magazine-seat': 'm4-magazine-seat', 'magazine-release': 'm4-magazine-release' },
  moves: [
    { part: 'bolt_carrier', by: 'slide', move: [0, 0, 1], curve: [[0, 0], [TRAVEL, TRAVEL]] },
    { part: 'bolt', by: 'slide', move: [0, 0, 1], curve: [[LAG, 0], [TRAVEL, TRAVEL - LAG]] },
    { part: 'bolt', by: 'slide', turn: [0, 0, 1], curve: [[1, 0], [LAG, 22.5]] },
    { part: 'recoil_buffer', by: 'slide', move: [0, 0, 1], curve: [[0, 0], [TRAVEL, TRAVEL]] },
    { part: 'recoil_spring', by: 'slide', scale: [0, 0, 1], curve: [[0, 1], [TRAVEL, 1 - TRAVEL / COIL]] },
    { part: 'charging_handle', by: 'handle', move: [0, 0, 1], curve: [[0, 0], [TRAVEL, TRAVEL]] },
    { part: 'hammer', by: 'striker', turn: [1, 0, 0], curve: [[0, 0], [11, 82]] },
    { part: 'trigger', by: 'trigger', turn: [1, 0, 0], curve: [[0, 0], [8, -13]] },
    { part: 'selector', by: 'auto', turn: [1, 0, 0], curve: [[0, -90], [1, 0]] },   // the model stands on automatic, single shots are up
    { part: 'bolt_catch', by: 'stop', turn: [0, 0, 1], curve: [[0, 0], [1, 7]] },
    { part: 'mag_catch', by: 'catch', move: [-1, 0, 0], curve: [[0, 0], [1, 2.4]] },
    { part: 'magazine', by: 'magazine', move: [0, -1, 0], curve: [[0, 0], [OUT, OUT]] },
    // The follower goes along the curve of the box, the spring below it gets shorter
    { part: 'mag_follower', by: 'column', move: [0, -1, 0], curve: [[0, 0], [1, 1.2], [2, 6.7], [3, 11.5], [10, 45.6], [15, 70], [20, 94.3], [25, 118.5], [30, 142.5]] },
    { part: 'mag_follower', by: 'column', move: [0, 0, -1], curve: [[15, 0], [20, 0.7], [25, 3.2], [30, 7.5]] },
    { part: 'mag_follower', by: 'column', turn: [1, 0, 0], curve: [[15, 0], [20, 3.8], [25, 8], [30, 12.3]] },
    { part: 'mag_spring', by: 'column', scale: [0, 1, 0], curve: [[0, 1], [1, 0.99], [2, 0.96], [30, 0.13]] }
  ],
  demos: [
    { id: 'shot', name: 'Shot', quick: 'Shoot', set: { rounds: 29, chamber: true }, length: 0.3, script: [[0.01, 'pull', 8, 250], [0.2, 'free']] },
    { id: 'burst', name: 'Automatic fire', quick: 'Automatic', set: { rounds: 29, chamber: true, auto: true }, length: 0.75, script: [[0.01, 'pull', 8, 250], [0.56, 'free']] },
    { id: 'last', name: 'Last round', quick: 'Last round', set: { rounds: 0, chamber: true }, length: 0.3, script: [[0.01, 'pull', 8, 250], [0.2, 'free']] },
    { id: 'load', name: 'Load', set: { magazine: false, striker: false }, length: 0.95, script: [[0.02, 'insert', 30], [0.03, 'push'], [0.42, 'grab'], [0.44, 'drag', TRAVEL], [0.6, 'let']] },
    { id: 'reload', name: 'Reload', set: { rounds: 0, chamber: true }, length: 1.3, script: [[0.01, 'pull', 8, 250], [0.2, 'free'], [0.3, 'catch', true], [0.5, 'catch', false], [0.65, 'insert', 30], [0.66, 'push'], [1.05, 'thumb', -1], [1.15, 'thumb', 0]] },
    { id: 'unload', name: 'Unload', set: { rounds: 12, chamber: true }, length: 0.9, script: [[0.02, 'catch', true], [0.25, 'catch', false], [0.4, 'grab'], [0.42, 'drag', TRAVEL], [0.6, 'let']] }
  ]
};
