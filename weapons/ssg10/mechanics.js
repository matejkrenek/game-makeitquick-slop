// How the SSG 10 moves, as data for createPistol of the engine (format in engine/README.md, Weapons). Lengths in mm, s, N, kg. The slide is its bolt, only a hand moves it.
// The first LIFT mm of its way are the turn of the handle: up it unlocks, down it locks. Then the bolt goes straight, so a hand that drags it from 0 to TRAVEL and back works the whole bolt
export const LIFT = 20, TRAVEL = 120, OUT = 112;   // OUT = way of the magazine
const TURN = 62, ROUNDS = 5;                       // degrees between a locked and an open bolt

export const mechanics = {
  units: { slide: ['bolt', 'bolt_handle', 'bolt_shroud'] },
  strip: ['slide'],
  slide: {
    manual: true, mass: 0.4, travel: TRAVEL, friction: 40, spring: [0, 0],
    kick: 1100, front: 1100, hand: 800,   // speeds that count as a full force
    bounce: 0,
    battery: 0.5, disconnect: 1, unlock: LIFT, cock: LIFT + 2, eject: 104, pickup: 116, stop: 200   // nothing holds it open
  },
  feed: {
    drag: 60, end: 60, tight: LIFT,
    face: [[0, 0], [LIFT, 0], [TRAVEL, TRAVEL - LIFT]],
    height: [[45, 0], [60, -3.5], [80, -8], [100, -13], [108, -15], [116, -15.4]],
    nose: [[45, 0], [60, 5], [80, 7.6], [100, 9], [108, 6], [116, 0]]
  },
  trigger: { travel: 6, wall: 2.5, break: 4, reset: 2.4, dead: 0, pull: 100, back: 400, fast: 200 },
  // The handle cocks the striker while it goes up
  striker: { stroke: 10, preset: 1, fall: 0.003, cam: [[1, 0], [LIFT, 10.4]] },
  barrel: { part: 'barrel', length: 447 },
  bullet: { speed: 890000 },
  magazine: {
    part: 'magazine', round: i => 'mag_round_' + String(i).padStart(2, '0'), curved: true,
    rounds: ROUNDS, pitch: 9.4, length: OUT, hand: 700, fast: 1200, cling: 3, rise: 0.03
  },
  takedown: { from: 200, best: 200, relock: 4, rail: 60 },   // it is not taken apart yet
  sounds: {
    fire: 'sniper-fire', 'sear-break': 'sniper-sear-break', 'dry-fire': 'sniper-dry-fire', 'trigger-dead': 'sniper-trigger-dead',
    'slide-grab': 'sniper-bolt-grab', 'barrel-unlock': 'sniper-bolt-unlock', 'round-extract': 'sniper-extract', 'slide-rear': 'sniper-bolt-rear', eject: 'sniper-eject',
    'round-strip': 'sniper-round-strip', 'slide-front': 'sniper-bolt-lock', 'slide-move': 'sniper-bolt-move',
    'magazine-seat': 'sniper-magazine-seat', 'magazine-release': 'sniper-magazine-release'
  },
  moves: [
    ...['bolt', 'bolt_handle'].map(part => ({ part, by: 'slide', turn: [0, 0, 1], curve: [[0, 0], [LIFT, TURN]] })),
    ...['bolt', 'bolt_handle', 'bolt_shroud'].map(part => ({ part, by: 'slide', move: [0, 0, 1], curve: [[LIFT, 0], [TRAVEL, TRAVEL - LIFT]] })),
    { part: 'striker', by: 'striker', move: [0, 0, 1], curve: [[0, -3], [10.4, 3]] },
    { part: 'trigger', by: 'trigger', turn: [1, 0, 0], curve: [[0, 0], [6, -7]] },
    { part: 'mag_catch', by: 'catch', turn: [1, 0, 0], curve: [[0, 0], [1, 9]] },
    { part: 'magazine', by: 'magazine', move: [0, -1, 0], curve: [[0, 0], [OUT, OUT]] },
    // The follower lies under the lowest round, the spring below it gets shorter
    { part: 'mag_follower', by: 'column', move: [0, -1, 0], curve: [[1, 0], [2, 12.7], [3, 22.1], [4, 31.5], [5, 40.9]] },
    { part: 'mag_spring', by: 'column', scale: [0, 1, 0], curve: [[1, 1], [2, 0.8], [3, 0.655], [4, 0.51], [5, 0.36]] }
  ],
  demos: [
    { id: 'shot', name: 'Shot and bolt', quick: 'Shoot', set: { rounds: 4, chamber: true }, length: 1.3, script: [[0.01, 'pull', 6, 200], [0.2, 'free'], [0.35, 'grab'], [0.35, 'drag', TRAVEL, 500], [0.68, 'drag', 0, 500], [1.1, 'let']] },
    { id: 'bolt', name: 'Slow bolt', set: { rounds: 4, chamber: true }, length: 2.4, script: [[0.1, 'grab'], [0.1, 'drag', TRAVEL, 130], [1.15, 'drag', 0, 130], [2.2, 'let']] },
    { id: 'last', name: 'Last round', set: { rounds: 0, chamber: true }, length: 1.5, script: [[0.01, 'pull', 6, 200], [0.2, 'free'], [0.35, 'grab'], [0.35, 'drag', TRAVEL, 500], [0.68, 'drag', 0, 500], [1.1, 'let'], [1.2, 'pull', 6, 200], [1.4, 'free']] },
    { id: 'reload', name: 'Magazine', set: { rounds: 0, chamber: true }, length: 1.2, script: [[0.05, 'catch', true], [0.3, 'catch', false], [0.45, 'insert', ROUNDS], [0.46, 'push', 0, 400]] }
  ]
};
