// How the Desert Eagle moves, as data for createPistol of the engine (format in engine/README.md, Weapons). Lengths in mm, s, N, kg.
// Gas pushes the slide by a short piston, the barrel stands still. The slide first turns the bolt open and only then takes it along.
// Tuned so that it looks and feels right in the game, it is not a description of the real parts
const TRAVEL = 67, LAG = 6, COIL = 82.9, STEP = 14.25, RAIL = 60;   // LAG = how far the slide goes before it takes the bolt with it, COIL = length of the recoil springs, STEP = from one round in the magazine to the next, RAIL = how far forward the slide is free of the frame

// The model is this much smaller than the real one (UNIT in tools/blender/deagle.py). Lengths here stay those of the real one, only what is seen gets smaller, so its weight and rhythm do not change
export const SIZE = 0.85;
const seen = curve => curve.map(([x, y]) => [x, y * SIZE]);

export const mechanics = {
  size: SIZE,
  units: { barrel: ['barrel'], slide: ['slide', 'bolt', 'firing_pin', 'piston'], recoil: ['recoil_rods', 'recoil_springs'] },
  strip: ['barrel', 'slide', 'recoil'],      // the order of taking apart. The springs come off lying in the slide
  slide: {
    mass: 0.72, travel: TRAVEL, friction: 5, spring: [38, 1.5],
    kick: 5200, front: 3400, hand: 900,
    bounce: 0.22,
    battery: 1, disconnect: 2, unlock: LAG,
    cock: 40, eject: 54, pickup: 63.4, stop: 65
  },
  feed: {
    drag: 13, end: 60, tight: 5,
    face: seen([[0, 0], [LAG, 0], [TRAVEL, TRAVEL - LAG]]),
    height: seen([[6, 0], [16, -0.8], [28, -4], [40, -9], [50, -12.6], [63.4, -15]]),
    nose: [[6, 0], [16, 1.5], [28, 7], [40, 11], [50, 9], [63.4, 3]]
  },
  trigger: { travel: 9, wall: 4.5, break: 7, reset: 4, dead: 0, pull: 130, back: 420, fast: 260 },
  // The hammer: 10 = cocked, the slide pushes it a little further
  striker: { stroke: 10, preset: 1, fall: 0.006, cam: [[3, 0], [36, 11.4]] },
  barrel: { part: 'barrel', length: 155 },
  bullet: { speed: 430000 },
  magazine: {
    part: 'magazine', round: i => 'mag_round_' + String(i).padStart(2, '0'),
    rounds: 7, pitch: STEP * SIZE, length: 118, hand: 700, fast: 1200, cling: 3, rise: 0.014
  },
  takedown: { frees: 'barrel', turn: 0.09, rail: RAIL },   // the lock on the right side is turned, the button on the left one lets it go
  sounds: { fire: 'magnum-fire', 'slide-rear': 'magnum-slide-rear', 'slide-front': 'magnum-slide-front', 'dry-fire': 'hammer-fall', 'trigger-dead': 'hammer-trigger-dead', 'magazine-seat': 'steel-magazine-seat', 'magazine-release': 'steel-magazine-release' },
  moves: [
    { part: 'slide', by: 'slide', move: [0, 0, 1], curve: [[-RAIL, -RAIL], [TRAVEL, TRAVEL]] },
    { part: 'piston', by: 'slide', move: [0, 0, 1], curve: [[-RAIL, -RAIL], [TRAVEL, TRAVEL]] },
    { part: 'firing_pin', by: 'slide', move: [0, 0, 1], curve: [[-RAIL, -RAIL], [TRAVEL, TRAVEL]] },
    { part: 'firing_pin', by: 'striker', move: [0, 0, 1], curve: [[0, 0], [1, 1.6]] },
    { part: 'bolt', by: 'slide', move: [0, 0, 1], curve: [[-RAIL, -RAIL], [0, 0], [LAG, 0], [TRAVEL, TRAVEL - LAG]] },
    { part: 'bolt', by: 'slide', turn: [0, 0, 1], curve: [[1.5, 0], [LAG, 30]] },
    { part: 'recoil_springs', by: 'slide', scale: [0, 0, 1], curve: [[0, 1], [TRAVEL, 1 - TRAVEL / COIL]] },
    { part: 'hammer', by: 'striker', turn: [1, 0, 0], curve: [[0, 0], [10, 52], [11.4, 62]] },
    { part: 'trigger', by: 'trigger', turn: [1, 0, 0], curve: [[0, 0], [9, -15]] },
    { part: 'trigger_bar', by: 'trigger', move: [0, 0, 1], curve: [[0, 0], [9, 3.5]] },
    { part: 'slide_stop', by: 'stop', turn: [1, 0, 0], curve: [[0, 0], [1, -5]] },
    { part: 'barrel_lock', by: 'lock', turn: [1, 0, 0], curve: [[0, 0], [1, 90]] },
    { part: 'recoil_rods', by: 'slide', move: [0, 0, 1], curve: [[-RAIL, -RAIL], [0, 0]] },
    { part: 'recoil_springs', by: 'slide', move: [0, 0, 1], curve: [[-RAIL, -RAIL], [0, 0]] },
    { part: 'mag_catch', by: 'catch', move: [1, 0, 0], curve: [[0, 0], [1, 1.8]] },
    { part: 'magazine', by: 'magazine', move: [0, -1, 0], local: true, curve: [[0, 0], [118, 118]] },
    { part: 'mag_follower', by: 'column', move: [0, -1, 0], curve: [[0, 0], [1, 3.3], [7, 3.3 + 6 * STEP]] },
    { part: 'mag_spring', by: 'column', scale: [0, 1, 0], curve: [[0, 1], [1, 0.97], [7, 0.07]] }
  ].map(m => m.move ? { ...m, curve: seen(m.curve) } : m),
  demos: [
    { id: 'shot', name: 'Shot', quick: 'Shoot', set: { rounds: 6, chamber: true }, length: 0.34, script: [[0.01, 'pull', 9, 250], [0.24, 'free']] },
    { id: 'last', name: 'Last round', quick: 'Last round', set: { rounds: 0, chamber: true }, length: 0.3, script: [[0.01, 'pull', 9, 250], [0.24, 'free']] },
    { id: 'load', name: 'Load', set: { magazine: false, striker: false }, length: 0.9, script: [[0.02, 'insert', 7], [0.03, 'push'], [0.36, 'grab'], [0.38, 'drag', TRAVEL], [0.56, 'let']] },
    { id: 'reload', name: 'Reload', set: { rounds: 0, chamber: true }, length: 1.1, script: [[0.01, 'pull', 9, 250], [0.2, 'free'], [0.3, 'catch', true], [0.5, 'catch', false], [0.6, 'insert', 7], [0.61, 'push'], [0.92, 'thumb', -1], [1.02, 'thumb', 0]] },
    { id: 'unload', name: 'Unload', set: { rounds: 4, chamber: true }, length: 0.9, script: [[0.02, 'catch', true], [0.22, 'catch', false], [0.38, 'grab'], [0.4, 'drag', TRAVEL], [0.58, 'let']] },
    { id: 'strip', name: 'Take apart', set: { magazine: false, striker: false }, length: 1.6, script: [[0.1, 'unlock', true], [0.4, 'take', 'barrel'], [0.7, 'grab'], [0.72, 'drag', -RAIL, 300], [1.2, 'take', 'recoil']] },
    { id: 'put', name: 'Put together', set: { magazine: false, striker: false, off: true }, length: 2.3, script: [[0.1, 'put', 'recoil'], [0.35, 'put', 'slide'], [0.4, 'drag', 0, 300], [0.68, 'let'], [0.85, 'put', 'barrel'], [1.1, 'unlock', false], [1.35, 'grab'], [1.37, 'drag', TRAVEL], [1.55, 'let'], [1.8, 'pull', 9, 250], [2.1, 'free']] }
  ]
};
