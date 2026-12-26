// How the M249 moves, as data for createPistol of the engine (format in engine/README.md, Weapons). Lengths in mm, s, N, kg. The slide is its bolt with the carrier and the piston.
// It shoots from an open bolt: `sear` holds the bolt back, a pull lets it go, on its way it takes a round out of the belt and the shot comes when it is closed. The belt lies in the tray under the feed cover (`lid`) and comes out of a box, that is its magazine.
// Tuned so that it looks right and shoots about thirteen rounds a second, it is not a description of the real parts
export const TRAVEL = 88, SEAR = 80, OUT = 70, ROUNDS = 100;   // OUT = way of the box down from the weapon
const COIL = 122.8;                                              // length of the recoil spring
const place = kind => i => `mag_${kind}_${String(i).padStart(2, '0')}`;

export const mechanics = {
  units: { slide: ['bolt'] },
  strip: ['slide'],
  slide: {
    mass: 0.9, travel: TRAVEL, sear: SEAR, friction: 4, spring: [34, 0.65],
    kick: 4200, front: 2900, hand: 1000,
    bounce: 0.1,
    battery: 1, disconnect: 2, unlock: 4,
    cock: 40, eject: 71, pickup: 66.2, stop: 200   // nothing holds it open after the last round, it slams shut
  },
  // Out of the belt forward and down through the slot of the tray
  feed: {
    drag: 9, end: 34, tight: 5,
    height: [[2, 0], [14, 1.6], [30, 8.4], [48, 18.6], [66.2, 25.5]],
    nose: [[2, 0], [12, -2.4], [28, -9], [44, -8.4], [60, -2], [66.2, 0]]
  },
  trigger: { travel: 8, wall: 3.5, break: 6, reset: 3.2, dead: 0, pull: 110, back: 380, fast: 240 },
  striker: { stroke: 0, preset: 0, fall: 0 },     // the firing pin is a part of the bolt
  barrel: { part: 'barrel', length: 377 },
  bullet: { speed: 900000 },
  lid: { part: 'feed_cover' },
  magazine: {
    part: 'magazine', round: place('round'), curved: true, shown: 14,   // a round goes to the place of the one before it. The others lie in the box
    belt: { loose: place('loose'), arch: [-34, 46, 0] },
    rounds: ROUNDS, pitch: 11.6, length: OUT, hand: 700, fast: 1100, cling: 3, rise: 0.03
  },
  takedown: { from: 200, best: 200, relock: 4, rail: 60 },   // it is not taken apart
  sounds: {
    fire: 'saw-fire',
    'sear-break': 'saw-sear-break', 'slide-rear': 'saw-bolt-rear', 'slide-front': 'saw-bolt-front', 'slide-grab': 'saw-handle-grab', 'sear-catch': 'saw-sear-catch',
    'dry-fire': 'saw-dry-fire', 'trigger-dead': 'saw-trigger-dead', 'magazine-seat': 'saw-box-seat', 'magazine-release': 'saw-box-release', 'magazine-out': 'saw-box-out'
  },
  moves: [
    { part: 'bolt', by: 'slide', move: [0, 0, 1], curve: [[0, 0], [TRAVEL, TRAVEL]] },
    { part: 'recoil_spring', by: 'slide', scale: [0, 0, 1], curve: [[0, 1], [TRAVEL, 1 - TRAVEL / COIL]] },
    { part: 'charging_handle', by: 'handle', move: [0, 0, 1], curve: [[0, 0], [TRAVEL, TRAVEL]] },
    { part: 'trigger', by: 'trigger', turn: [1, 0, 0], curve: [[0, 0], [8, -17]] },
    { part: 'sear', by: 'trigger', turn: [1, 0, 0], curve: [[2, 0], [8, 5]] },
    { part: 'feed_cover', by: 'lid', turn: [1, 0, 0], curve: [[0, 0], [1, 76]] },
    { part: 'mag_catch', by: 'catch', turn: [1, 0, 0], curve: [[0, 0], [1, 10]] },
    { part: 'magazine', by: 'magazine', move: [0, -1, 0], curve: [[0, 0], [OUT, OUT]] }
  ],
  demos: [
    { id: 'shot', name: 'Shot', quick: 'Shoot', set: { rounds: ROUNDS, chamber: true }, length: 0.3, script: [[0.01, 'pull', 8, 250], [0.2, 'free']] },
    { id: 'burst', name: 'Automatic fire', quick: 'Automatic', set: { rounds: ROUNDS, chamber: true, auto: true }, length: 0.9, script: [[0.01, 'pull', 8, 250], [0.7, 'free']] },
    { id: 'last', name: 'Last rounds', set: { rounds: 4, chamber: true, auto: true }, length: 0.7, script: [[0.01, 'pull', 8, 250], [0.5, 'free']] },
    { id: 'cock', name: 'Cock', set: { rounds: ROUNDS }, length: 0.7, script: [[0.02, 'grab'], [0.04, 'drag', TRAVEL], [0.26, 'drag', 0, 700], [0.5, 'let']] },
    { id: 'reload', name: 'New belt', set: { rounds: 0, chamber: true, auto: true }, length: 3, script: [[0.05, 'lid', 1, 4], [0.4, 'catch', true], [0.65, 'catch', false], [0.8, 'insert', ROUNDS], [0.82, 'push'], [1.3, 'belt', 1, 2], [2.1, 'lid', 0, 6], [2.5, 'pull', 8, 250], [2.8, 'free']] },
    { id: 'unload', name: 'Unload', set: { rounds: 40, chamber: true }, length: 2, script: [[0.05, 'lid', 1, 4], [0.4, 'belt', 0, 2], [1.05, 'catch', true], [1.4, 'catch', false], [1.5, 'lid', 0, 6]] }
  ]
};
