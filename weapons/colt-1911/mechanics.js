// How the Colt 1911 moves, as data for createPistol of the engine (format in engine/README.md, Weapons). Lengths in mm, s, N, kg.
// Tuned so that the movement looks and feels right in the game, it is not a description of the real parts
const TRAVEL = 50, COIL = 102, RAIL = 60;   // COIL = length of the recoil spring at rest, RAIL = how far forward the slide is free

export const mechanics = {
  units: { slide_stop: ['slide_stop'], slide: ['slide'], recoil: ['recoil_guide', 'recoil_spring', 'recoil_plug'], bushing: ['bushing'], barrel: ['barrel'] },
  strip: ['slide_stop', 'slide', 'recoil', 'bushing', 'barrel'],   // the order of taking apart. The pin of the slide stop holds everything together, the rest lies in the slide
  slide: {
    mass: 0.5, travel: TRAVEL, friction: 4, spring: [30, 1.1],
    kick: 5400, front: 3100, hand: 900,
    bounce: 0.25,
    battery: 1, disconnect: 2, unlock: 3,
    cock: 15, eject: 36, pickup: 42, stop: 48.4
  },
  feed: {
    drag: 9, end: 45, tight: 5,
    height: [[4, 0], [16, -2.6], [32, -8.4], [42, -10.2]],
    nose: [[3, 0], [12, 4], [26, 10], [36, 4], [42, 0]]
  },
  trigger: { travel: 4, wall: 1.8, break: 3, reset: 1.6, dead: 0, pull: 50, back: 220, fast: 110 },
  // The hammer: held back at 5, the slide pushes it a little further
  striker: { stroke: 5, preset: 1, fall: 0.005, cam: [[0.6, 0], [15, 4.7], [20, 5.4]] },
  barrel: { part: 'barrel', length: 127.6 },
  bullet: { speed: 253000 },
  magazine: {
    part: 'magazine', round: i => 'mag_round_' + String(i).padStart(2, '0'),
    rounds: 7, pitch: 12.7, length: 118, hand: 700, fast: 1200, cling: 3, rise: 0.014,
    cover: [[37, 1.6], [41, 0]]
  },
  takedown: { frees: 'slide_stop', turn: 0.09, rail: RAIL },   // the finger pushes its pin out of the notch
  sounds: {
    fire: 'colt-fire', 'quiet-fire': 'colt-quiet-fire', 'compensator-fire': 'colt-compensator-fire', 'brake-fire': 'colt-brake-fire', 'weight-fire': 'colt-weight-fire',
    'slide-rear': 'colt-slide-rear', 'slide-front': 'colt-slide-front', 'slide-catch': 'colt-slide-catch', 'dry-fire': 'hammer-fall', 'trigger-dead': 'hammer-trigger-dead', 'magazine-seat': 'steel-magazine-seat', 'magazine-release': 'steel-magazine-release'
  },
  moves: [
    { part: 'slide', by: 'slide', move: [0, 0, 1], curve: [[-RAIL, -RAIL], [TRAVEL, TRAVEL]] },
    // The barrel goes back with the slide while its link swings and pulls its rear down
    { part: 'barrel', by: 'slide', move: [0, 0, 1], curve: [[-RAIL, -RAIL], [2, 2], [5, 2.8]] },
    { part: 'barrel', by: 'slide', move: [0, 1, 0], curve: [[1, 0], [5, -2.8]] },
    { part: 'barrel', by: 'slide', turn: [1, 0, 0], curve: [[1, 0], [5, 1.2]] },
    { part: 'link', by: 'slide', turn: [1, 0, 0], curve: [[0, 0], [5, 30]] },
    { part: 'recoil_guide', by: 'slide', move: [0, 0, 1], curve: [[-RAIL, -RAIL], [0, 0]] },
    { part: 'recoil_spring', by: 'slide', move: [0, 0, 1], curve: [[-RAIL, -RAIL], [0, 0]] },
    { part: 'recoil_spring', by: 'slide', scale: [0, 0, 1], curve: [[0, 1], [TRAVEL, 1 - TRAVEL / COIL]] },
    { part: 'hammer', by: 'striker', turn: [1, 0, 0], curve: [[0, 0], [5, 50], [5.4, 54]] },
    { part: 'trigger', by: 'trigger', move: [0, 0, 1], curve: [[0, 0], [4, 2.4]] },
    { part: 'sear', by: 'trigger', turn: [1, 0, 0], curve: [[1.8, 0], [4, 5]] },
    { part: 'disconnector', by: 'slide', move: [0, 1, 0], curve: [[0.5, 0], [2.5, -2]] },
    { part: 'grip_safety', by: 'touch', turn: [1, 0, 0], curve: [[0, 0], [1, -1.5]] },
    { part: 'extractor', by: 'grip', turn: [0, 1, 0], curve: [[0, 0], [1, -0.6]] },
    { part: 'slide_stop', by: 'stop', turn: [1, 0, 0], curve: [[0, 0], [1, -4.5]] },
    { part: 'mag_catch', by: 'catch', move: [1, 0, 0], curve: [[0, 0], [1, 2]] },
    { part: 'magazine', by: 'magazine', move: [0, -1, 0], local: true, curve: [[0, 0], [118, 118]] },
    { part: 'mag_follower', by: 'column', move: [0, -1, 0], curve: [[0, 0], [1, 5.2], [7, 81.4], [8, 87]] },
    { part: 'mag_spring', by: 'column', scale: [0, 1, 0], curve: [[0, 1], [1, 0.94], [7, 0.095], [8, 0.04]] }
  ],
  demos: [
    { id: 'shot', name: 'Shot', quick: 'Shoot', set: { rounds: 6, chamber: true }, length: 0.28, script: [[0.01, 'pull', 4, 80], [0.18, 'free']] },
    { id: 'last', name: 'Last round', quick: 'Last round', set: { rounds: 0, chamber: true }, length: 0.22, script: [[0.01, 'pull', 4, 80], [0.16, 'free']] },
    { id: 'load', name: 'Load', set: { magazine: false }, length: 0.8, script: [[0.02, 'insert', 7], [0.03, 'push'], [0.34, 'grab'], [0.36, 'drag', TRAVEL], [0.52, 'let']] },
    { id: 'reload', name: 'Reload', set: { rounds: 0, chamber: true }, length: 1.05, script: [[0.01, 'pull', 4, 80], [0.16, 'free'], [0.27, 'catch', true], [0.47, 'catch', false], [0.57, 'insert', 7], [0.58, 'push'], [0.88, 'thumb', -1], [0.98, 'thumb', 0]] },
    { id: 'unload', name: 'Unload', set: { rounds: 5, chamber: true }, length: 0.8, script: [[0.02, 'catch', true], [0.2, 'catch', false], [0.35, 'grab'], [0.37, 'drag', TRAVEL], [0.54, 'let']] },
    { id: 'strip', name: 'Take apart', set: { magazine: false }, length: 1.9, script: [[0.1, 'unlock', true], [0.3, 'take', 'slide_stop'], [0.6, 'grab'], [0.62, 'drag', -RAIL, 300], [1, 'take', 'recoil'], [1.3, 'take', 'bushing'], [1.6, 'take', 'barrel']] },
    { id: 'put', name: 'Put together', set: { magazine: false, off: true }, length: 2.4, script: [[0.1, 'put', 'barrel'], [0.35, 'put', 'bushing'], [0.6, 'put', 'recoil'], [0.85, 'put', 'slide'], [0.9, 'drag', 0, 300], [1.2, 'let'], [1.4, 'put', 'slide_stop'], [1.6, 'unlock', false], [1.8, 'grab'], [1.82, 'drag', TRAVEL], [2, 'let']] }
  ]
};
