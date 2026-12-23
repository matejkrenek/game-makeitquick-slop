// How the Glock 19 moves, as data for createPistol of the engine (format in engine/README.md, Weapons). Lengths in mm, s, N, kg.
// Tuned so that the movement looks and feels right in the game, it is not a description of the real parts
const RAIL = 60, TRAVEL = 42, COIL = 85;   // COIL = length of the recoil spring at rest

export const mechanics = {
  units: { slide: ['slide'], recoil: ['recoil_rod', 'recoil_sleeve', 'recoil_spring'], barrel: ['barrel'] },
  strip: ['slide', 'recoil', 'barrel'],      // the order of taking apart
  slide: {
    mass: 0.45, travel: TRAVEL, friction: 4, spring: [32, 1.3],   // spring: force when closed, more per mm
    kick: 5600, front: 3200, hand: 900,      // speeds: after a shot, a usual return, a hand
    bounce: 0.3,
    battery: 1, disconnect: 2, unlock: 3,    // closed enough to fire; the trigger lets go; the barrel drops
    cock: 8, eject: 33, pickup: 37, stop: 39 // the striker is caught; the case flies out; behind the next round; slide stop
  },
  feed: {
    drag: 9, end: 45, tight: 5,              // how much a round brakes the slide, on the way and in the last mm
    height: [[4, 0], [16, -2.5], [30, -7.5], [37, -8.5]],
    nose: [[3, 0], [12, 3], [24, 9], [32, 4], [37, 1]]
  },
  trigger: { travel: 12.5, wall: 7, break: 11, reset: 6.5, dead: 10.5, pull: 150, back: 500, fast: 300 },
  striker: { stroke: 5, preset: 0.6, fall: 0.0025 },
  barrel: { part: 'barrel', length: 102 },
  bullet: { speed: 332000 },
  magazine: {
    part: 'magazine', round: i => 'mag_round_' + String(i).padStart(2, '0'),
    rounds: 15, pitch: 5, length: 110, hand: 700, fast: 1200, cling: 3, rise: 0.012,
    cover: [[33, 2], [36, 0]]                // how far the slide over the magazine presses the rounds down
  },
  takedown: { from: 2, best: 3, relock: 4, rail: RAIL },
  moves: [
    { part: 'slide', by: 'slide', move: [0, 0, 1], curve: [[-RAIL, -RAIL], [TRAVEL, TRAVEL]] },
    { part: 'barrel', by: 'slide', move: [0, 0, 1], curve: [[-RAIL, -RAIL], [3, 3], [6, 4]] },
    { part: 'barrel', by: 'slide', move: [0, 1, 0], curve: [[2.5, 0], [6, -2.4]] },
    { part: 'barrel', by: 'slide', turn: [1, 0, 0], curve: [[2.5, 0], [6, 1.5]] },
    { part: 'recoil_rod', by: 'slide', move: [0, 0, 1], curve: [[-RAIL, -RAIL], [3, 3]] },
    { part: 'recoil_sleeve', by: 'slide', move: [0, 0, 1], curve: [[-RAIL, -RAIL], [TRAVEL, TRAVEL]] },
    { part: 'recoil_spring', by: 'slide', move: [0, 0, 1], curve: [[-RAIL, -RAIL], [3, 3]] },
    { part: 'recoil_spring', by: 'slide', scale: [0, 0, 1], curve: [[3, 1], [TRAVEL, 1 - (TRAVEL - 3) / COIL]] },
    { part: 'trigger', by: 'trigger', turn: [1, 0, 0], curve: [[0, 0], [12.5, -24]] },
    { part: 'trigger_safety', by: 'touch', turn: [1, 0, 0], curve: [[0, 0], [1, -9]] },
    { part: 'trigger_bar', by: 'trigger', move: [0, 0, 1], curve: [[0, 0], [12.5, 6]] },
    { part: 'trigger_bar', by: 'trigger', move: [0, 1, 0], curve: [[9.5, 0], [11, -1.2]] },
    { part: 'connector', by: 'slide', turn: [0, 0, 1], curve: [[1, 0], [3, 4]] },
    { part: 'striker', by: 'striker', move: [0, 0, 1], curve: [[0, 0], [5, 5]] },
    { part: 'striker_spring', by: 'striker', scale: [0, 0, 1], curve: [[0, 1], [5, 0.86]] },
    { part: 'striker_safety', by: 'trigger', move: [0, 1, 0], curve: [[6, 0], [10, 2]] },
    { part: 'extractor', by: 'grip', turn: [0, 1, 0], curve: [[0, 0], [1, -2]] },
    { part: 'slide_stop', by: 'stop', turn: [1, 0, 0], curve: [[0, 0], [1, -5]] },
    { part: 'slide_lock', by: 'lock', move: [0, 1, 0], curve: [[0, 0], [1, -2.5]] },
    { part: 'mag_catch', by: 'catch', move: [1, 0, 0], curve: [[0, 0], [1, 2]] },
    { part: 'magazine', by: 'magazine', move: [0, -1, 0], local: true, curve: [[0, 0], [110, 110]] },
    { part: 'mag_follower', by: 'column', move: [0, -1, 0], curve: [[0, 0], [1, 0.5], [2, 6.6], [3, 12], [16, 77]] },
    { part: 'mag_spring', by: 'column', scale: [0, 1, 0], curve: [[0, 1], [1, 0.99], [2, 0.92], [3, 0.85], [15, 0.14], [16, 0.11]] }
  ],
  // What the Weapons view can play: { id, name, set, length, script: [[time, action, ...arguments]] }
  demos: [
    { id: 'shot', name: 'Shot', quick: 'Shoot', set: { rounds: 14, chamber: true }, length: 0.26, script: [[0.01, 'pull', 12.5, 250], [0.17, 'free']] },
    { id: 'last', name: 'Last round', quick: 'Last round', set: { rounds: 0, chamber: true }, length: 0.2, script: [[0.01, 'pull', 12.5, 250], [0.15, 'free']] },
    { id: 'load', name: 'Load', set: { magazine: false }, length: 0.75, script: [[0.02, 'insert', 15], [0.03, 'push'], [0.32, 'grab'], [0.34, 'drag', 42], [0.48, 'let']] },
    { id: 'reload', name: 'Reload', set: { rounds: 0, chamber: true }, length: 1, script: [[0.01, 'pull', 12.5, 250], [0.15, 'free'], [0.25, 'catch', true], [0.45, 'catch', false], [0.55, 'insert', 15], [0.56, 'push'], [0.85, 'thumb', -1], [0.95, 'thumb', 0]] },
    { id: 'unload', name: 'Unload', set: { rounds: 9, chamber: true }, length: 0.75, script: [[0.02, 'catch', true], [0.2, 'catch', false], [0.35, 'grab'], [0.37, 'drag', 42], [0.5, 'let']] },
    { id: 'strip', name: 'Take apart', set: { magazine: false }, length: 1.1, script: [[0.02, 'pull', 12.5, 250], [0.13, 'free'], [0.2, 'grab'], [0.22, 'drag', 3, 100], [0.3, 'unlock', true], [0.36, 'let'], [0.4, 'unlock', false], [0.45, 'grab'], [0.46, 'drag', -RAIL, 400], [0.8, 'take', 'recoil'], [0.95, 'take', 'barrel']] },
    { id: 'put', name: 'Put together', set: { magazine: false, striker: false, off: true }, length: 0.75, script: [[0.02, 'put', 'barrel'], [0.05, 'put', 'recoil'], [0.1, 'put', 'slide'], [0.12, 'drag', 42], [0.3, 'let'], [0.5, 'pull', 12.5, 250], [0.7, 'free']] }
  ]
};
