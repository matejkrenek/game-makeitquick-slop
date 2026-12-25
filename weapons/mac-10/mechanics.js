// How the MAC-10 moves, as data for createPistol of the engine (format in engine/README.md, Weapons). Lengths in mm, s, N, kg. The slide is its heavy bolt.
// It shoots from an open bolt: `sear` holds the bolt back, a pull lets it go and the shot comes when it is closed. Nothing waits in the chamber.
// Tuned so that it looks right and shoots about eighteen rounds a second, it is not a description of the real parts
export const TRAVEL = 70, SEAR = 62, OUT = 124;   // OUT = way of the magazine out of the grip
const COIL = 103.6;                               // length of the recoil spring

export const mechanics = {
  units: { slide: ['bolt'] },
  strip: ['slide'],
  slide: {
    mass: 0.6, travel: TRAVEL, sear: SEAR, friction: 3, spring: [34, 0.75],
    kick: 4500, front: 3000, hand: 1100,
    bounce: 0.12,
    battery: 1, disconnect: 2, unlock: 3,
    cock: 30, eject: 44, pickup: 46.8, stop: 200   // nothing holds it open after the last round, it slams shut
  },
  feed: {
    drag: 8, end: 30, tight: 5,
    height: [[3, 0], [14, -2], [30, -7.4], [46.8, -11]],
    nose: [[3, 0], [12, 5], [26, 10], [38, 4], [46.8, 0]]
  },
  trigger: { travel: 8, wall: 3.5, break: 6, reset: 3.2, dead: 0, pull: 110, back: 380, fast: 240 },
  striker: { stroke: 0, preset: 0, fall: 0 },     // the firing pin is a part of the bolt
  barrel: { part: 'barrel', length: 146 },
  bullet: { speed: 280000 },
  magazine: {
    part: 'magazine', round: i => 'mag_round_' + String(i).padStart(2, '0'), curved: true,   // two columns: a round goes to the place of the one before it
    rounds: 30, pitch: 6.15, length: OUT, hand: 900, fast: 1300, cling: 3, rise: 0.01
  },
  takedown: { from: 200, best: 200, relock: 4, rail: 60 },   // it is not taken apart yet
  sounds: {
    fire: 'mac-fire', 'quiet-fire': 'mac-quiet-fire', 'compensator-fire': 'mac-compensator-fire', 'brake-fire': 'mac-brake-fire', 'weight-fire': 'mac-weight-fire',
    'sear-break': 'mac-sear-break', 'slide-rear': 'mac-bolt-rear', 'slide-front': 'mac-bolt-front', 'slide-grab': 'mac-knob-grab',
    'dry-fire': 'mac-dry-fire', 'trigger-dead': 'mac-trigger-dead', 'magazine-seat': 'mac-magazine-seat', 'magazine-release': 'mac-magazine-release'
  },
  moves: [
    { part: 'bolt', by: 'slide', move: [0, 0, 1], curve: [[0, 0], [TRAVEL, TRAVEL]] },   // the knob goes with it
    { part: 'recoil_spring', by: 'slide', scale: [0, 0, 1], curve: [[0, 1], [TRAVEL, 1 - TRAVEL / COIL]] },
    { part: 'trigger', by: 'trigger', turn: [1, 0, 0], curve: [[0, 0], [8, -17]] },
    { part: 'sear', by: 'trigger', turn: [1, 0, 0], curve: [[2, 0], [8, -5]] },
    { part: 'selector', by: 'auto', turn: [1, 0, 0], curve: [[0, 45], [1, -45]] },       // the model stands in the middle
    { part: 'mag_catch', by: 'catch', turn: [1, 0, 0], curve: [[0, 0], [1, 9]] },
    { part: 'magazine', by: 'magazine', move: [0, -1, 0], curve: [[0, 0], [OUT, OUT]] },
    { part: 'mag_follower', by: 'column', move: [0, -1, 0], curve: [[0, 0], [1, 4], [2, 15.4], [3, 22.4], [30, 188.4], [31, 192]] },
    { part: 'mag_spring', by: 'column', scale: [0, 1, 0], curve: [[0, 1], [30, 0.045], [31, 0.03]] }
  ],
  demos: [
    { id: 'shot', name: 'Shot', quick: 'Shoot', set: { rounds: 30, chamber: true }, length: 0.3, script: [[0.01, 'pull', 8, 250], [0.2, 'free']] },
    { id: 'burst', name: 'Automatic fire', quick: 'Automatic', set: { rounds: 30, chamber: true, auto: true }, length: 0.6, script: [[0.01, 'pull', 8, 250], [0.42, 'free']] },
    { id: 'last', name: 'Last round', set: { rounds: 1, chamber: true, auto: true }, length: 0.5, script: [[0.01, 'pull', 8, 250], [0.3, 'free']] },
    { id: 'load', name: 'Load', set: { magazine: false }, length: 0.95, script: [[0.02, 'insert', 30], [0.03, 'push'], [0.42, 'grab'], [0.44, 'drag', TRAVEL], [0.62, 'let']] },
    { id: 'reload', name: 'Reload', set: { rounds: 1, chamber: true, auto: true }, length: 1.6, script: [[0.01, 'pull', 8, 250], [0.25, 'free'], [0.35, 'catch', true], [0.55, 'catch', false], [0.68, 'insert', 30], [0.69, 'push'], [1.05, 'grab'], [1.07, 'drag', TRAVEL], [1.25, 'let']] },
    { id: 'unload', name: 'Unload', set: { rounds: 12, chamber: true }, length: 0.8, script: [[0.02, 'catch', true], [0.25, 'catch', false], [0.4, 'pull', 8, 250], [0.6, 'free']] }
  ]
};
