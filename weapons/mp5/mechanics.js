// How the MP5 moves, as data for createPistol of the engine (format in engine/README.md, Weapons). Lengths in mm, s, N, kg. The slide is the bolt carrier.
// It shoots from a closed bolt, so the first shot goes where the sights are. Nothing holds it open after the last round: a hand draws the cocking handle back and hangs it in its `notch`, and a slap sends it home.
// Tuned so that it looks right and shoots about thirteen rounds a second, it is not a description of the real parts
export const TRAVEL = 78, NOTCH = 74, OUT = 120;   // NOTCH = where the handle hangs, OUT = way of the magazine out of its well
const LAG = 5, COIL = 126;                         // LAG = how far the carrier goes before it takes the bolt head with it, COIL = length of the recoil spring

export const mechanics = {
  units: { slide: ['bolt_carrier', 'bolt'] },
  strip: ['slide'],
  slide: {
    mass: 0.55, travel: TRAVEL, friction: 3, spring: [18, 0.32],
    kick: 3900, front: 2300, hand: 1100,
    bounce: 0.1,
    battery: 1, disconnect: 2, unlock: LAG,
    cock: 34, eject: 54, pickup: 41, stop: NOTCH, notch: true
  },
  feed: {
    drag: 9, end: 34, tight: 5,
    face: [[0, 0], [LAG, 0], [TRAVEL, TRAVEL - LAG]],
    height: [[5, 0], [12, -1.4], [22, -4.6], [32, -8.2], [41, -10.2]],
    nose: [[5, 0], [12, 5], [22, 10], [32, 8.5], [41, 5.1]]
  },
  trigger: { travel: 9, wall: 4, break: 7, reset: 4, dead: 0, pull: 120, back: 400, fast: 250 },
  striker: { stroke: 10, preset: 1, fall: 0.005, cam: [[8, 0], [34, 10.6]] },   // a hammer that the carrier pushes down
  barrel: { part: 'barrel', length: 225 },
  bullet: { speed: 400000 },
  magazine: {
    part: 'magazine', round: i => 'mag_round_' + String(i).padStart(2, '0'), curved: true,   // two columns on a curve
    rounds: 30, pitch: 5.75, length: OUT, hand: 900, fast: 1300, cling: 3, rise: 0.012
  },
  takedown: { from: 200, best: 200, relock: 4, rail: 60 },   // it is not taken apart yet
  sounds: {
    fire: 'mp5-fire', 'quiet-fire': 'mp5-quiet-fire', 'compensator-fire': 'mp5-compensator-fire', 'brake-fire': 'mp5-brake-fire', 'weight-fire': 'mp5-weight-fire', 'slide-rear': 'mp5-bolt-rear', 'slide-front': 'mp5-bolt-front', 'slide-grab': 'mp5-handle-grab', 'slide-catch': 'mp5-handle-notch', 'slide-drop': 'mp5-handle-slap',
    'dry-fire': 'hammer-fall', 'trigger-dead': 'hammer-trigger-dead', 'magazine-seat': 'mp5-magazine-seat', 'magazine-release': 'mp5-magazine-release'
  },
  moves: [
    { part: 'bolt_carrier', by: 'slide', move: [0, 0, 1], curve: [[0, 0], [TRAVEL, TRAVEL]] },
    { part: 'bolt', by: 'slide', move: [0, 0, 1], curve: [[LAG, 0], [TRAVEL, TRAVEL - LAG]] },
    { part: 'recoil_spring', by: 'slide', scale: [0, 0, 1], curve: [[0, 1], [TRAVEL, 1 - TRAVEL / COIL]] },
    { part: 'cocking_handle', by: 'handle', move: [0, 0, 1], curve: [[0, 0], [TRAVEL, TRAVEL]] },
    { part: 'cocking_handle', by: 'stop', turn: [0, 0, 1], curve: [[0, 0], [1, -38]] },
    { part: 'hammer', by: 'striker', turn: [1, 0, 0], curve: [[0, 0], [10.6, 64]] },
    { part: 'trigger', by: 'trigger', turn: [1, 0, 0], curve: [[0, 0], [9, -15]] },
    { part: 'selector', by: 'auto', turn: [1, 0, 0], curve: [[0, 0], [1, 34]] },   // the model stands on single shots
    { part: 'mag_catch', by: 'catch', turn: [1, 0, 0], curve: [[0, 0], [1, 9]] },
    // The magazine slides along its own curve
    { part: 'magazine', by: 'magazine', turn: [1, 0, 0], curve: [[0, 0], [OUT, 15.7]] },
    { part: 'magazine', by: 'magazine', move: [0, -1, 0], curve: [[0, 0], [20, 19.1], [40, 38.2], [60, 57.1], [90, 85.2], [OUT, 112.7]] },
    { part: 'magazine', by: 'magazine', move: [0, 0, -1], curve: [[0, 0], [20, 1.7], [40, 4.2], [60, 7.6], [90, 14.3], [OUT, 22.9]] },
    { part: 'mag_follower', by: 'column', move: [0, -1, 0], curve: [[0, 0], [1, 6.7], [2, 14], [5, 30.4], [10, 57.6], [15, 84.5], [20, 110.9], [25, 136.8], [30, 161.9]] },
    { part: 'mag_follower', by: 'column', move: [0, 0, -1], curve: [[0, 0], [2, 1.2], [5, 3.2], [10, 7.9], [15, 14.4], [20, 22.7], [25, 32.7], [30, 44.4]] },
    { part: 'mag_follower', by: 'column', turn: [1, 0, 0], curve: [[0, 0], [2, 1.9], [30, 23]] },
    { part: 'mag_spring', by: 'column', scale: [0, 1, 1], curve: [[0, 1], [1, 0.96], [2, 0.92], [30, 0.13]] }
  ],
  demos: [
    { id: 'shot', name: 'Shot', quick: 'Shoot', set: { rounds: 29, chamber: true }, length: 0.3, script: [[0.01, 'pull', 9, 250], [0.2, 'free']] },
    { id: 'burst', name: 'Automatic fire', quick: 'Automatic', set: { rounds: 29, chamber: true, auto: true }, length: 0.7, script: [[0.01, 'pull', 9, 250], [0.5, 'free']] },
    { id: 'last', name: 'Last round', set: { rounds: 0, chamber: true }, length: 0.55, script: [[0.01, 'pull', 9, 250], [0.2, 'free'], [0.35, 'pull', 9, 250], [0.5, 'free']] },
    { id: 'slap', name: 'Slap on the handle', set: { rounds: 30, striker: false }, length: 0.95, script: [[0.02, 'grab'], [0.04, 'drag', TRAVEL], [0.18, 'thumb', 1], [0.28, 'let'], [0.34, 'thumb', 0], [0.66, 'thumb', -1], [0.7, 'thumb', 0]] },
    { id: 'reload', name: 'Reload', set: { rounds: 0, chamber: true }, length: 2, script: [[0.01, 'pull', 9, 250], [0.2, 'free'], [0.3, 'grab'], [0.32, 'drag', TRAVEL], [0.44, 'thumb', 1], [0.54, 'let'], [0.6, 'thumb', 0], [0.7, 'catch', true], [0.95, 'catch', false], [1.05, 'insert', 30], [1.06, 'push'], [1.6, 'thumb', -1], [1.64, 'thumb', 0]] },
    { id: 'unload', name: 'Unload', set: { rounds: 12, chamber: true }, length: 0.9, script: [[0.02, 'catch', true], [0.25, 'catch', false], [0.4, 'grab'], [0.42, 'drag', TRAVEL], [0.6, 'let']] }
  ]
};
