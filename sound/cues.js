// How the pistol sounds: layers of recordings and computed sounds that follow the events of the weapon (engine/README.md, Adaptive sounds).
// The id of a sound is the name of an event, so no code connects them. `force` and `speed` say how hard and fast it was, `load` how full the magazine is
import { soundParts } from 'engine';
import { GROUNDS, groundLayers } from './grounds.js';
const { notes, ring, s, thump, tone, hiss } = soundParts;

// ---- Computed sounds, for what nobody recorded ----
const CLEAN = { crush: 0, vary: 0 };   // the engine makes sounds pixelated by default
export const soundFolders = {
  'Pistol, computed': [
    s('gun-spring', 'Recoil spring', CLEAN, ring(960, 0, 0.16, 0.3, { vib: 1.2, vibRate: 30 }), tone('metal', 1450, 1750, 0, 0.12, 0.2, { fade: 3, vib: 2, vibRate: 26, name: 'Coils' })),
    s('gun-spring-pop', 'Spring let go', CLEAN, tone('metal', 620, 940, 0, 0.3, 0.5, { fade: 3, vib: 2.5, vibRate: 24, name: 'Coils' })),
    s('gun-hollow', 'Hollow magazine', CLEAN, tone('triangle', 510, 470, 0, 0.07, 0.8, { fade: 4, name: 'Tube' }), ring(1240, 0, 0.09, 0.25)),
    s('gun-mag-spring', 'Magazine spring', CLEAN, tone('metal', 430, 560, 0, 0.13, 0.45, { attack: 0.02, fade: 2, vib: 0.8, vibRate: 34, name: 'Coils' })),
    // Gas that rushes out of small holes, and a block of tungsten and brass that was hit
    s('gas-jet', 'Gas through holes', CLEAN, hiss(12000, 5200, 0, 0.26, 1, { hp: 2600 }), hiss(7000, 3000, 0.01, 0.13, 0.6, { hp: 1500 })),
    s('weight-ring', 'Heavy metal rings', CLEAN, ring(1870, 0, 0.42, 0.55), ring(2960, 0, 0.3, 0.4), ring(4630, 0, 0.16, 0.25), thump(260, 150, 0, 0.09, 0.6)),
    // Opening a crate, see game/crate.js: what rises while it is charged, the bell of a better colour, and three victories
    s('crate-rise', 'Charge that rises', CLEAN, tone('saw', 82, 330, 0, 1.75, 0.16, { attack: 0.5, fade: 0, lp: 500, lpTo: 4200, res: 0.35, vib: 0.25, vibRate: 11 }), tone('sine', 164, 660, 0, 1.75, 0.3, { attack: 0.6, fade: 0 }), hiss(900, 9000, 0, 1.75, 0.16, { attack: 1.2, fade: 0, hp: 500 })),
    s('crate-bell', 'Better colour', CLEAN, ring(523, 0, 0.9, 0.3), notes('sine', [523.3, 784], 0.06, 0.9, 0.42, { fade: 3 }), tone('triangle', 1046.5, 1046.5, 0.12, 1, 0.2, { fade: 3 }), hiss(12000, 3000, 0, 0.35, 0.2, { hp: 3000 })),
    s('crate-boom', 'Push of air', CLEAN, thump(130, 36, 0, 0.75, 1), hiss(1400, 200, 0, 0.4, 0.4)),
    s('win-small', 'Something common', CLEAN, notes('triangle', [523.3, 659.3], 0.09, 0.5, 0.4, { fade: 3 }), notes('sine', [523.3, 659.3], 0.09, 0.6, 0.3, { fade: 3 })),
    s('win-good', 'Something rare', CLEAN, notes('triangle', [523.3, 659.3, 784, 1046.5], 0.085, 0.9, 0.34, { fade: 2.6 }), notes('sine', [261.6, 329.6, 392, 523.3], 0.085, 1.1, 0.34, { fade: 2.4 }), ring(1046.5, 0.255, 1.2, 0.16)),
    s('win-great', 'Something legendary', CLEAN, notes('saw', [130.8, 196, 261.6, 329.6, 392], 0, 2.8, 0.13, { attack: 0.03, fade: 1.6, lp: 3800, lpTo: 500, vib: 0.08, vibRate: 5 }), notes('triangle', [523.3, 659.3, 784, 1046.5, 1318.5, 1568], 0.1, 1.5, 0.28, { fade: 2.2 }), notes('sine', [2093, 2637, 3136, 2637, 3136, 4186], 0.13, 0.7, 0.07, { at: 0.6, fade: 3 }), thump(98, 40, 0, 1.4, 0.8)),
    // Focus, see range/focus.js: time that slows down, that comes back, and a bar that is full
    s('focus-down', 'Time slows down', CLEAN, tone('sine', 220, 46, 0, 0.95, 0.8, { attack: 0.01, fade: 2 }), hiss(5200, 260, 0, 0.7, 0.3, { attack: 0.02, fade: 2 }), thump(90, 34, 0, 0.6, 0.8)),
    s('focus-up', 'Time comes back', CLEAN, tone('sine', 60, 230, 0, 0.36, 0.5, { attack: 0.22, fade: 1 }), hiss(400, 6000, 0, 0.36, 0.3, { attack: 0.26, fade: 1 })),
    s('focus-bell', 'Focus is full', CLEAN, notes('sine', [659.3, 987.8], 0.07, 0.55, 0.4, { fade: 3 }), ring(1975, 0.07, 0.5, 0.12)),
    // Combos, see range/combo.js: one move, a combo that ended, and a kill that takes it
    s('combo-pluck', 'One move of a combo', CLEAN, tone('sine', 523.3, 523.3, 0, 0.34, 0.6, { fade: 4 }), tone('triangle', 1046.5, 1046.5, 0, 0.16, 0.26, { fade: 4 }), hiss(9000, 5000, 0, 0.018, 0.22, { hp: 3000 })),
    s('combo-spark', 'A big move', CLEAN, notes('sine', [1046.5, 1568, 2093], 0.035, 0.4, 0.2, { fade: 3.5 })),
    s('combo-fall', 'A combo that ended', CLEAN, tone('sine', 392, 262, 0, 0.26, 0.4, { attack: 0.01, fade: 2.5 })),
    s('combo-tick', 'Careful', CLEAN, notes('triangle', [311, 311], 0.09, 0.07, 0.5, { fade: 3, lp: 1800 })),
    s('combo-buzz', 'A combo ended by repeating', CLEAN, tone('saw', 165, 98, 0, 0.34, 0.34, { attack: 0.005, fade: 1.6, lp: 900 }), tone('triangle', 116, 69, 0, 0.36, 0.5, { fade: 1.6 })),
    s('combo-chord', 'Points for a kill', CLEAN, notes('triangle', [523.3, 659.3, 784, 1046.5], 0.045, 0.7, 0.3, { fade: 3 }), notes('sine', [261.6, 392], 0, 0.6, 0.36, { fade: 2.5 }), ring(2093, 0.14, 0.6, 0.12)),
    s('combo-drop', 'Weight under the points', CLEAN, thump(150, 44, 0, 0.38, 1)),
    // The zombie mode, see arena/: the bell of a wave, a bloater before and when it bursts, acid on the ground
    s('omen', 'Low bell', CLEAN, ring(98, 0, 2.6, 0.7), ring(147, 0, 1.8, 0.35), tone('sine', 49, 49, 0, 2.8, 0.7, { attack: 0.01, fade: 2 }), hiss(900, 120, 0, 0.5, 0.25)),
    s('heart', 'One beat of a heart', CLEAN, thump(74, 40, 0, 0.2, 1), thump(62, 34, 0.24, 0.24, 0.75)),
    s('deep-boom', 'Very deep push', CLEAN, thump(88, 26, 0, 1.5, 1), tone('sine', 41, 33, 0, 2.2, 0.6, { attack: 0.01, fade: 2 }), hiss(700, 90, 0, 0.8, 0.3)),
    s('burst-air', 'Push of air', CLEAN, thump(150, 34, 0, 0.55, 1), hiss(2600, 220, 0, 0.32, 0.6)),
    // The lift of the hospital: its bell, doors, motor, and the ground when a boss strikes it
    s('lift-ding', 'Bell of a lift', CLEAN, ring(1318, 0, 1.3, 0.5), ring(988, 0.32, 1.6, 0.5), tone('sine', 659, 659, 0, 0.9, 0.25, { fade: 3 }), tone('sine', 494, 494, 0.32, 1.2, 0.25, { fade: 3 })),
    s('lift-slide', 'Doors of a lift', CLEAN, hiss(1500, 700, 0, 1.05, 0.35, { attack: 0.12, fade: 0.6 }), tone('saw', 64, 58, 0, 1.05, 0.12, { attack: 0.1, fade: 0.4, lp: 420, vib: 0.6, vibRate: 13 }), thump(120, 60, 1.02, 0.12, 0.7)),
    s('platform-pump', 'Pump of a lifting platform', CLEAN, tone('saw', 118, 118, 0, 1, 0.13, { attack: 0.08, fade: 0.25, lp: 900, vib: 0.35, vibRate: 23 }), tone('sine', 236, 236, 0, 1, 0.1, { attack: 0.08, fade: 0.25 }), hiss(1700, 1500, 0, 1, 0.09, { attack: 0.1, fade: 0.3 })),
    s('platform-horn', 'Horn of a machine that moves', CLEAN, tone('square', 1240, 1240, 0, 0.17, 0.12, { attack: 0.005, fade: 0.03, lp: 3200 })),
    s('lift-motor', 'Motor of a lift', CLEAN, tone('saw', 49, 49, 0, 1.3, 0.2, { attack: 0.3, fade: 0.8, lp: 260, vib: 0.2, vibRate: 7 }), tone('sine', 98, 98, 0, 1.3, 0.22, { attack: 0.3, fade: 0.8 }), hiss(420, 380, 0, 1.3, 0.12, { attack: 0.3, fade: 0.8 })),
    // The alarm of the hospital, arena/alarm.js: the power goes out, and one howl of the siren
    s('power-out', 'The power goes out', CLEAN, tone('saw', 120, 26, 0, 1.5, 0.4, { attack: 0.005, fade: 1.4, lp: 900, lpTo: 90 }), tone('sine', 100, 30, 0, 1.6, 0.6, { fade: 1.4 }), thump(140, 40, 0, 0.3, 0.8), hiss(3000, 200, 0, 0.25, 0.3)),
    s('siren-howl', 'A siren', CLEAN, tone('saw', 390, 740, 0, 1.15, 0.34, { attack: 0.08, fade: 0.5, lp: 2400, res: 0.2 }), tone('saw', 393, 746, 0, 1.15, 0.24, { attack: 0.08, fade: 0.5, lp: 1700 }), tone('triangle', 195, 370, 0, 1.15, 0.4, { attack: 0.08, fade: 0.5 })),
    s('ground-hit', 'The ground is struck', CLEAN, thump(95, 28, 0, 0.9, 1), hiss(1100, 140, 0, 0.6, 0.45)),
    s('swell', 'Gurgle', CLEAN, tone('saw', 70, 210, 0, 0.9, 0.3, { attack: 0.15, fade: 0.3, lp: 500, lpTo: 1500, res: 0.4, vib: 5, vibRate: 17 }), hiss(500, 2600, 0, 0.9, 0.2, { attack: 0.4, fade: 0.2 })),
    s('acid', 'Acid burns', CLEAN, hiss(9000, 3800, 0, 0.9, 0.7, { hp: 2400, fade: 1.6 }), hiss(5200, 2600, 0.05, 0.6, 0.4, { hp: 1500 })),
    // Upgrades against zombies, see arena/powers.js
    s('spark-jump', 'Electricity jumps', CLEAN, tone('saw', 118, 92, 0, 0.17, 0.5, { attack: 0.002, fade: 1.2, hp: 600, vib: 9, vibRate: 63 }), hiss(12000, 5200, 0, 0.05, 0.8, { hp: 4000 }), hiss(10000, 4200, 0.07, 0.09, 0.5, { hp: 3500 })),
    // The machine of the Defibrillator, arena/defib.js: it charges for 1.5 s, the shock, a bullet shorts it
    s('cart-wheels', 'Wheels of the cart', CLEAN, ...[0, 0.07, 0.17, 0.23, 0.34, 0.45, 0.52].flatMap((at, i) => [thump(150 + 23 * (i % 3), 80, at, 0.05, 0.5 - 0.05 * (i % 4)), hiss(5200, 1900, at, 0.025, 0.32, { hp: 900 })]), tone('triangle', 1480, 1760, 0.06, 0.17, 0.1, { attack: 0.05, fade: 1, vib: 0.5, vibRate: 31 }), tone('triangle', 1690, 1390, 0.33, 0.2, 0.08, { attack: 0.06, fade: 1, vib: 0.6, vibRate: 27 }), ...[0.09, 0.31, 0.5].map(at => ring(2300, at, 0.09, 0.05))),
    s('volts-rise', 'It charges', CLEAN, tone('sine', 420, 2350, 0, 1.5, 0.34, { attack: 0.12, fade: 0, vib: 0.12, vibRate: 19 }), tone('triangle', 842, 4700, 0, 1.5, 0.09, { attack: 0.3, fade: 0 }), tone('saw', 100, 100, 0, 1.5, 0.22, { attack: 0.4, fade: 0, lp: 700, lpTo: 2600, vib: 3, vibRate: 50 }), ...[0.75, 0.92, 1.07, 1.19, 1.29, 1.37, 1.44].map(at => hiss(11000, 5000, at, 0.03, 0.4, { hp: 4000 }))),
    s('volts-hit', 'The shock', CLEAN, thump(170, 38, 0, 0.42, 1), tone('saw', 100, 62, 0, 0.34, 0.6, { attack: 0.002, fade: 1.2, lp: 4200, vib: 11, vibRate: 71 }), hiss(13000, 3200, 0, 0.09, 1, { hp: 1800 }), hiss(10000, 4200, 0.08, 0.26, 0.5, { hp: 3200, fade: 1.6 }), ring(620, 0.01, 0.5, 0.16)),
    s('volts-die', 'It is shorted', CLEAN, hiss(12000, 1800, 0, 0.16, 1, { hp: 900 }), thump(210, 48, 0, 0.3, 0.9), tone('saw', 1900, 42, 0.02, 1.1, 0.4, { attack: 0.002, fade: 1.3, lp: 3600, lpTo: 300, vib: 5, vibRate: 37 }), ...[0.2, 0.31, 0.47, 0.7, 0.98].map((at, i) => hiss(11000, 4600, at, 0.05, 0.55 - 0.08 * i, { hp: 3200 }))),
    s('fire-whoosh', 'Something catches fire', CLEAN, hiss(700, 2600, 0, 0.42, 0.7, { attack: 0.1, fade: 1.6 }), thump(110, 60, 0, 0.2, 0.4)),
    s('gun-paper', 'Bullet through paper', CLEAN, hiss(9000, 2500, 0, 0.035, 0.9, { hp: 900 }), thump(420, 160, 0, 0.03, 0.5))
  ]
};

// ---- Places ----
export const rooms = {
  range: { name: 'Covered range', time: 1, wet: 1, tone: 3400, first: [], size: [5, 2.85, 17], at: [2.6, 1.5, 3], open: 0 },
  arena: { name: 'Arena', time: 1.7, wet: 0.9, tone: 3800, first: [], size: [22, 5, 22], at: [11, 1.6, 11], open: 0 },
  garage: { name: 'Underground garage', time: 2.2, wet: 1, tone: 3200, first: [], size: [28, 2.95, 22], at: [5, 1.6, 8], open: 0 },
  hall: { name: 'Indoor hall', time: 2.1, wet: 1, tone: 4200, first: [], size: [14, 6, 24], at: [6, 1.6, 5], open: 0 },
  yard: { name: 'Yard between houses', time: 0.55, wet: 0.4, tone: 3200, first: [38, 71], open: 0.7 },
  square: { name: 'Snowy square', time: 0.7, wet: 0.3, tone: 2200, first: [], size: [26, 9, 26], at: [13, 1.6, 13], open: 0.6 },   // houses around, snow takes the treble
  field: { name: 'Outdoors', time: 0.3, wet: 0.12, tone: 3000, first: [16], open: 1 }
};

// ---- Building parts ----
export const by = (value, to, ...curve) => ({ value, to, curve });
export const take = (id, vol, more) => ({ take: id, vol, ...more });
const made = (id, vol, more) => ({ sound: id, vol, ...more });
// Louder and brighter with force. A hand reaches about 0.16 of a shot, it must still be heard well
const HIT = [by('force', 'vol', [0, 0.12], [0.04, 0.32], [0.16, 0.55], [0.5, 0.75], [1, 1]), by('force', 'lp', [0, 2200], [0.2, 7000], [0.7, 20000])];
const SOFT = [by('force', 'vol', [0, 0.35], [0.3, 0.7], [1, 1])];
const FAR = by('distance', 'vol', [0, 1], [2, 0.8], [10, 0.35], [25, 0.15]);
// Lying down on purpose is soft, a dive is not. One that drops is dull when it is weak and has its whole treble when it is hard
const DOWN = [by('force', 'vol', [0.4, 0.4], [0.7, 0.75], [1, 1]), by('force', 'lp', [0.4, 1800], [1, 9000])];
const DROP = [by('force', 'vol', [0, 0.25], [0.5, 0.65], [1, 1]), by('force', 'lp', [0, 1500], [0.6, 5000], [1, 12000])];
const FALL = [by('force', 'vol', [0, 0.05], [0.3, 0.45], [1, 1]), by('force', 'pitch', [0, 1.5], [1, 0]), FAR];
const SHOT_AT = [FAR, by('distance', 'lp', [0, 14000], [10, 9000], [25, 3500])];
const BLAST_AT = [by('distance', 'vol', [0, 1.1], [6, 1], [20, 0.7], [50, 0.35]), by('distance', 'lp', [0, 20000], [12, 9000], [40, 2200])];   // an explosion is heard everywhere, from afar without its edge
const BODY_AT = [by('distance', 'vol', [0, 1], [8, 0.8], [20, 0.5], [40, 0.25])], SOFT_AT = [...SOFT, ...BODY_AT];   // it tells the player that he hit, so it carries further than the rest
// A zombie: twice as far is about half as loud, so that one can tell which is near. The echo stays longer than the voice, the treble goes first. DULL = without that, for what is dull already
const DULL = [by('distance', 'vol', [0, 1.1], [1.5, 1], [3, 0.72], [6, 0.45], [12, 0.24], [25, 0.1], [40, 0.05]), by('distance', 'room', [0, 0.5], [3, 0.8], [12, 1.7], [30, 2.6])], AWAY = [...DULL, by('distance', 'lp', [0, 20000], [6, 13000], [15, 6500], [30, 3200])];
const BY_SIZE = by('force', 'vol', [0, 0.4], [0.5, 0.7], [1, 1]);
const CARRIES = [by('distance', 'vol', [0, 1.1], [3, 1], [8, 0.8], [16, 0.5], [30, 0.25], [50, 0.1]), by('distance', 'room', [0, 0.6], [6, 1], [20, 1.9]), by('distance', 'lp', [0, 20000], [12, 13000], [30, 5000])];   // a scream
const VOICE = by('voice', 'pitch', [-10, -10], [10, 10]);
export const cue = (id, name, test, ...layers) => ({ id, name, test, layers });
const lasting = (id, name, test, ...layers) => ({ ...cue(id, name, test, ...layers), loop: true });

// A shot through a suppressor. pitch = how much higher the weapon sounds than the Glock, stays = what the slide sounds like when it stays open. `first` = the air in it was fresh, `crack` = the bullet is quicker than sound, only in the cold
const quiet = (id, name, pitch, stays, ...more) => ({ ...cue(id, name, { last: false, first: false, crack: false },
  take('quiet', 0.3, { name: 'Clap', pitch, room: 0.45, vary: 0.4, loud: 1 }),
  take('shot-body', 0.1, { name: 'Weight', lp: 700, pitch: pitch - 4, room: 0.3, vary: 0.4, loud: 1 }),
  take('shot-body', 0.24, { name: 'First shot burns inside', lp: 2600, pitch: pitch + 1, room: 0.5, vary: 0.4, loud: 1, when: { first: true } }),
  take('shot', 0.2, { name: 'Bullet quicker than sound', hp: 1500, pitch: 3, at: 0.006, room: 1, vary: 0.4, loud: 1, when: { crack: true } }),
  take(stays, 0.4, { name: 'Slide stays open', pitch, at: 0.03, room: 0.4, when: { last: true } }), ...more
), bus: 'shot', duck: { to: 0.7, hold: 0.02, back: 0.2 } });
// Shots of the bare pistols
const GLOCK = [
  take('shot', 0.95, { name: 'Crack', room: 1.1, vary: 0.3, loud: 0.6 }),
  take('shot-body', 0.6, { name: 'Body', lp: 3500, pitch: -2, room: 1, vary: 0.4, loud: 1 }),
  take('shot-low', 0.7, { name: 'Weight', lp: 700, pitch: -4, room: 0.8, vary: 0.5, loud: 1 }),
  take('shot-open', 0.5, { name: 'Echo of the land', at: 0.05, room: 0, vary: 0.5, loud: 1, by: [by('open', 'vol', [0, 0.12], [1, 1])] }),
  take('slide-catch', 0.4, { name: 'Slide stays open', at: 0.03, room: 0.4, when: { last: true } })
];
const CZ = [
  take('crisp', 1.1, { name: 'Crack', pitch: 5, hp: 1100, room: 0.7, vary: 0.3, loud: 0.6 }),
  take('shot', 0.6, { name: 'Body', pitch: 5, hp: 450, room: 0.8, vary: 0.4, loud: 0.8 }),
  take('shot-open', 0.4, { name: 'Echo of the land', at: 0.04, pitch: 3, room: 0, vary: 0.5, loud: 1, by: [by('open', 'vol', [0, 0.06], [1, 1])] }),
  take('crisp-close', 0.36, { name: 'Slide stays open', at: 0.02, pitch: 2, room: 0.4, when: { last: true } })
];
const WALTHER = [
  take('magnum', 0.72, { name: 'Boom', pitch: -4, lp: 6500, room: 1, vary: 0.35, loud: 0.8 }),
  take('colt', 0.55, { name: 'Body', pitch: -4, lp: 2600, room: 0.9, vary: 0.4, loud: 0.9 }),
  take('shot-low', 0.9, { name: 'Weight', lp: 480, pitch: -7, room: 0.8, vary: 0.4, loud: 1 }),
  take('magnum-open', 0.55, { name: 'Roll after the shot', at: 0.04, lp: 3800, pitch: -4, room: 0.1, vary: 0.5, loud: 1, by: [by('open', 'vol', [0, 0.35], [1, 1])] }),
  take('slide-catch', 0.45, { name: 'Slide stays open', at: 0.05, pitch: -4, room: 0.4, when: { last: true } })
];
const COLT = [
  take('colt', 0.95, { name: 'Boom', pitch: -1, room: 0.8, vary: 0.35, loud: 0.8 }),
  take('shot', 0.35, { name: 'Crack', pitch: -3, room: 0.7, vary: 0.3, loud: 0.6 }),
  take('shot-low', 0.8, { name: 'Weight', lp: 600, pitch: -5, room: 0.7, vary: 0.5, loud: 1 }),
  take('shot-open', 0.5, { name: 'Echo of the land', at: 0.05, pitch: -3, room: 0, vary: 0.5, loud: 1, by: [by('open', 'vol', [0, 0.2], [1, 1])] }),
  take('slide-catch', 0.4, { name: 'Slide stays open', at: 0.04, pitch: -2, room: 0.4, when: { last: true } })
];

// Short and dry: the next shot comes in 55 ms, so nothing of it may last. The bolt closes with every one of them and is heard in it
const MAC = [
  take('colt', 0.8, { name: 'Bark', pitch: 2, hp: 160, lp: 9000, room: 0.4, vary: 0.45, loud: 0.8 }),
  take('crisp', 0.45, { name: 'Edge', pitch: -4, hp: 900, room: 0.3, vary: 0.4, loud: 0.7 }),
  take('shot-low', 0.75, { name: 'Weight', lp: 520, pitch: -5, room: 0.35, vary: 0.5, loud: 1 }),
  take('heavy-close', 0.4, { name: 'Bolt slams shut', pitch: -4, room: 0.2, vary: 0.8, loud: 1 }),
  take('shot-open', 0.4, { name: 'Echo of the land', at: 0.04, pitch: -2, room: 0, vary: 0.5, loud: 1, by: [by('open', 'vol', [0, 0.1], [1, 1])] })
];

// The same 9 mm from a longer barrel and a closed bolt: tighter and brighter than the MAC-10, without its slam of steel
const MP5 = [
  take('crisp', 0.85, { name: 'Crack', pitch: 1, hp: 500, room: 0.5, vary: 0.35, loud: 0.6 }),
  take('shot', 0.6, { name: 'Body', pitch: 1, hp: 180, lp: 8000, room: 0.5, vary: 0.4, loud: 0.8 }),
  take('shot-low', 0.75, { name: 'Weight', lp: 600, pitch: -2, room: 0.4, vary: 0.5, loud: 1 }),
  take('carrier-front', 0.18, { name: 'Bolt', pitch: 3, at: 0.03, room: 0.2, vary: 0.8, loud: 1 }),
  take('shot-open', 0.4, { name: 'Echo of the land', at: 0.04, pitch: 1, room: 0, vary: 0.5, loud: 1, by: [by('open', 'vol', [0, 0.1], [1, 1])] })
];

// The same shots through other things on the muzzle. They must be told apart without looking, and the loudest shots are all squeezed to the same loudness, so each one has another colour and length
const other = (layers, { pitch = 0, vol = 1, low = 1, hp, lp, room = 1 }) => layers.map(l => l.when ? l : { ...l, pitch: (l.pitch ?? 0) + pitch, vol: l.vol * (l.lp < 1000 ? low : vol), room: (l.room ?? 0) * room, ...(hp && !(l.lp < 1000) && { hp: Math.max(hp, l.hp ?? 0) }), ...(lp && { lp: Math.min(lp, l.lp ?? 20000) }) });
const shot = (id, name, duck, ...layers) => ({ ...cue(id, name, { last: false }, ...layers), bus: 'shot', duck });
const devices = (pre, name, layers) => [
  // Thin and sharp, then the gas hisses out through the holes on the top
  shot(pre + 'compensator-fire', name + ' through the compensator', { to: 0.14, hold: 0.08, back: 0.5 }, ...other(layers, { pitch: 3, vol: 0.62, low: 0.25, hp: 500, room: 0.7 }),
    take('crisp', 0.55, { name: 'Edge', hp: 2400, pitch: 3, room: 0.5, vary: 0.4, loud: 0.8 }), made('gas-jet', 0.5, { name: 'Gas goes up', at: 0.012, room: 0.4, vary: 0.8, loud: 1 })),
  // Two blows and a long deep boom from all sides
  shot(pre + 'brake-fire', name + ' through the muzzle brake', { to: 0.06, hold: 0.22, back: 1 }, ...other(layers, { pitch: -3, vol: 0.7, low: 1.5, room: 1.4 }),
    take('magnum', 0.7, { name: 'Blast to the sides', pitch: -4, at: 0.016, room: 1.5, vary: 0.4, loud: 1 }), take('shot-low', 0.9, { name: 'Pressure', lp: 380, pitch: -8, at: 0.01, room: 1.2, vary: 0.4, loud: 1 }),
    take('magnum-open', 0.5, { name: 'Rolls away', at: 0.06, lp: 3000, pitch: -5, room: 0.6, vary: 0.5, loud: 1 })),
  // Short and dull, and the heavy metal rings after it
  shot(pre + 'weight-fire', name + ' with the match weight', { to: 0.2, hold: 0.05, back: 0.35 }, ...other(layers, { pitch: -2, vol: 0.6, low: 0.9, lp: 1700, room: 0.4 }),
    made('weight-ring', 0.75, { name: 'The metal rings', at: 0.004, room: 0.5, vary: 0.3, loud: 1 }))
];
// The shotgun and the rifle
const PUMP = [
  take('blast', 1.1, { name: 'Blast', pitch: -2, room: 0.5, vary: 0.4, loud: 0.6 }),
  take('boom', 0.6, { name: 'Push', lp: 260, room: 0.3, vary: 0.5, loud: 0.8 }),
  take('shotgun', 0.7, { name: 'Edge', pitch: -4, lp: 9000, room: 0.4, vary: 0.35, loud: 0.6 }),
  take('blast', 0.9, { name: 'Gas and pellets in the air', at: 0.004, pitch: 3, hp: 800, room: 0.7, vary: 0.8, loud: 1 }),
  take('shotgun-open', 0.55, { name: 'Roll after the shot', at: 0.06, lp: 4000, pitch: -5, room: 0.25, vary: 0.5, loud: 0.8, by: [by('open', 'vol', [0, 0.25], [1, 1])] })
];
const CARBINE = [
  take('crisp', 0.72, { name: 'Crack', pitch: -1, room: 0.35, vary: 0.3, loud: 0.6 }),
  take('rifle', 0.3, { name: 'Edge', pitch: 1, room: 0.3, vary: 0.3, loud: 0.5 }),
  take('rifle-body', 0.95, { name: 'Boom', lp: 2100, pitch: -1, room: 0.35, vary: 0.4, loud: 0.9 }),
  take('rifle-open', 0.72, { name: 'Roll after the shot', at: 0.03, lp: 5600, room: 0.2, vary: 0.5, loud: 1, by: [by('open', 'vol', [0, 0.6], [1, 1])] })
];
const RIFLE = [
  take('rifle', 0.8, { name: 'Crack', pitch: -3, room: 0.35, vary: 0.3, loud: 0.6 }),
  take('rifle-body', 1.1, { name: 'Boom', lp: 1800, pitch: -4, room: 0.35, vary: 0.4, loud: 1 }),
  take('rifle-open', 0.8, { name: 'Roll after the shot', at: 0.03, lp: 5000, pitch: -2, room: 0.2, vary: 0.5, loud: 1, by: [by('open', 'vol', [0, 0.6], [1, 1])] })
];
export const adaptive = {
  'Shot': [
    { ...cue('fire', 'Shot', { last: false },
      ...GLOCK
    ), bus: 'shot', duck: { to: 0.1, hold: 0.1, back: 0.6 } },
    cue('dry-fire', 'Striker without a shot', { on: ['empty', 'case'] },
      take('striker', 0.62, { name: 'Striker', when: { on: 'empty' } }),
      take('striker', 0.5, { name: 'Striker on a case', pitch: -3, lp: 5000, when: { on: 'case' } }),
      take('mag-knock', 0.2, { name: 'Slide', pitch: -3, lp: 2600 }), take('polymer', 0.12, { name: 'Frame', pitch: 3 }))
  ],
  // Things on the muzzle. Through the suppressor it is a dull clap: now the slide is heard as loudly as the shot. The CZ claps higher and shorter, the Walther lower with more weight.
  // With the others it is the shot of the weapon in another colour, see `devices` above
  'Muzzle': [
    quiet('quiet-fire', 'Shot through the suppressor', 0, 'slide-catch'),
    quiet('cz-quiet-fire', 'CZ through the suppressor', 3, 'crisp-close', take('crisp-close', 0.12, { name: 'Light steel', pitch: 4, room: 0.3 })),
    quiet('pdp-quiet-fire', 'Walther through the suppressor', -4, 'slide-catch', take('shot-low', 0.12, { name: 'Weight of the slide', lp: 380, pitch: -6, room: 0.3, loud: 1 })),
    quiet('colt-quiet-fire', 'Colt through the suppressor', -6, 'slide-catch', take('steel', 0.12, { name: 'Steel frame', pitch: -3, room: 0.3, loud: 1 }), take('shot-low', 0.16, { name: 'Weight of the bullet', lp: 320, pitch: -7, room: 0.3, loud: 1 })),
    quiet('mp5-quiet-fire', 'MP5 through the suppressor', 1, 'carrier-front', take('carrier-front', 0.24, { name: 'Bolt', pitch: 3, at: 0.03, room: 0.25, vary: 0.8, loud: 1 })),
    quiet('mac-quiet-fire', 'MAC-10 through the suppressor', -5, 'heavy-close', take('heavy-close', 0.26, { name: 'Bolt slams shut', pitch: -3, room: 0.25, vary: 0.8, loud: 1 }), take('mag-knock', 0.14, { name: 'Sheet steel', pitch: -5, lp: 2600, room: 0.2 })),
    ...devices('', 'Glock', GLOCK), ...devices('cz-', 'CZ', CZ), ...devices('pdp-', 'Walther', WALTHER), ...devices('colt-', 'Colt', COLT), ...devices('mac-', 'MAC-10', MAC), ...devices('mp5-', 'MP5', MP5),
    // Tight and hard, all of it at once
    shot('shotgun-choke-fire', 'Shotgun through the choke', { to: 0.15, hold: 0.07, back: 0.3 }, ...other(PUMP, { pitch: 3, vol: 0.75, low: 0.6, hp: 260, room: 0.7 }),
      take('crisp', 0.6, { name: 'Edge', hp: 1800, pitch: -1, room: 0.4, vary: 0.4, loud: 0.8 }), take('magnum', 0.4, { name: 'Punch', pitch: 2, room: 0.4, vary: 0.4, loud: 1 })),
    // Low and torn, the gas flaps out to both sides
    shot('shotgun-duckbill-fire', 'Shotgun through the duckbill', { to: 0.15, hold: 0.07, back: 0.35 }, ...other(PUMP, { pitch: -3, vol: 0.8, low: 1.4, room: 1.3 }),
      take('blast', 0.6, { name: 'Tears apart', pitch: -6, at: 0.018, lp: 5000, room: 0.8, vary: 0.6, loud: 1 }), made('gas-jet', 0.4, { name: 'Gas goes aside', at: 0.01, pitch: -7, room: 0.6, vary: 0.8, loud: 1 })),
    // Every shot a hard slap back from both sides. The next one comes in 0.1 s, so it is short
    shot('rifle-brake-fire', 'Rifle through the muzzle brake', { to: 0.3, hold: 0.04, back: 0.25 }, ...other(RIFLE, { pitch: 1, vol: 0.8, room: 1.3 }),
      take('magnum', 0.6, { name: 'Blast to the sides', pitch: -2, at: 0.01, room: 0.8, vary: 0.4, loud: 1 }), take('shot-low', 0.7, { name: 'Pressure', lp: 380, pitch: -6, at: 0.006, room: 0.6, vary: 0.4, loud: 1 })),
    shot('m4-brake-fire', 'Carbine through the muzzle brake', { to: 0.3, hold: 0.04, back: 0.25 }, ...other(CARBINE, { pitch: 1, vol: 0.8, room: 1.3 }),
      take('magnum', 0.6, { name: 'Blast to the sides', pitch: -2, at: 0.01, room: 0.8, vary: 0.4, loud: 1 }), take('shot-low', 0.7, { name: 'Pressure', lp: 380, pitch: -6, at: 0.006, room: 0.6, vary: 0.4, loud: 1 })),
    cue('muzzle-start', 'Thread meets the barrel', {}, take('steel', 0.16, { name: 'Edges', pitch: 3 }), take('click', 0.16, { name: 'First thread', pitch: -5 })),
    cue('muzzle-turn', 'One turn on the thread', { force: 0.5 }, take('slide-rear', 0.1, { name: 'Thread', pitch: 5, lp: 7000, vary: 1.5, by: [by('force', 'pitch', [0, 3], [1, -2])] }), take('glove', 0.12, { name: 'Glove', vary: 1.5 })),
    cue('muzzle-seat', 'Tight on the barrel', {}, take('mag-release', 0.24, { name: 'Steel', pitch: -4 }), take('click', 0.26, { name: 'Stop', pitch: -6 })),
    cue('muzzle-loose', 'Loosens on the barrel', {}, take('click', 0.24, { name: 'Stop', pitch: -3 }), take('steel', 0.08, { name: 'Tube', pitch: -2 }))
  ],
  // The CZ P-10 C, used by weapons/cz-p10c/feel.js: a short sharp crack and light quick steel
  'CZ': [
    { ...cue('cz-fire', 'CZ shot', { last: false },
      ...CZ
    ), bus: 'shot', duck: { to: 0.14, hold: 0.06, back: 0.45 } },
    cue('cz-slide-rear', 'Light slide at the back', { force: 0.8 },
      take('slide-catch', 0.5, { name: 'Steel', pitch: 4, by: HIT }), take('polymer', 0.1, { name: 'Frame', pitch: 4, by: SOFT })),
    cue('cz-slide-front', 'Light slide closes', { force: 0.9, fed: true, byHand: true },
      take('crisp-close', 0.62, { name: 'Steel', pitch: 1, by: HIT }), take('slide-front', 0.26, { name: 'Rails', pitch: 5, by: SOFT }),
      take('steel', 0.12, { name: 'Empty chamber rings', pitch: 10, hp: 1500, by: SOFT, when: { fed: false } })),
    cue('cz-slide-catch', 'Light slide stays open', { force: 0.5, byHand: false }, take('crisp-close', 0.48, { name: 'Steel', pitch: 3, by: HIT }), take('polymer', 0.08, { name: 'Frame', pitch: 4, by: SOFT })),
    cue('cz-magazine-seat', 'CZ magazine clicks in', { force: 0.6, load: 1 },
      take('crisp-seat', 0.5, { name: 'Pushed home', pitch: 4, hp: 900, by: HIT }), take('mag-click', 0.62, { name: 'Catch', pitch: 3, at: 0.02, by: SOFT })),
    cue('cz-magazine-release', 'CZ magazine catch', { force: 0.4, load: 0.5 }, take('mag-click', 0.34, { name: 'Catch', pitch: 4 }), take('mag-release', 0.34, { name: 'Magazine slides out', pitch: 4, hp: 500 })),
    cue('cz-trigger-reset', 'CZ trigger resets', { force: 0.5 }, take('click', 0.42, { name: 'Click', pitch: 5, by: SOFT }))
  ],
  // The Walther PDP, used by weapons/walther-pdp/feel.js: a deep report that rolls away and heavy steel
  'Walther': [
    { ...cue('pdp-fire', 'Walther shot', { last: false },
      ...WALTHER
    ), bus: 'shot', duck: { to: 0.1, hold: 0.12, back: 0.7 } },
    cue('pdp-slide-rear', 'Tall slide at the back', { force: 0.8 },
      take('slide-rear', 0.58, { name: 'Steel', pitch: -5, by: HIT }), take('mag-knock', 0.24, { name: 'Weight', pitch: -7, lp: 2200, by: SOFT })),
    cue('pdp-slide-front', 'Tall slide closes', { force: 0.9, fed: true, byHand: true },
      take('heavy-close', 0.7, { name: 'Steel', pitch: -2, by: HIT }), take('mag-knock', 0.3, { name: 'Weight', pitch: -8, lp: 2200, by: SOFT }),
      take('steel', 0.1, { name: 'Empty chamber rings', pitch: 1, hp: 900, by: SOFT, when: { fed: false } })),
    cue('pdp-slide-catch', 'Tall slide stays open', { force: 0.5, byHand: false }, take('slide-catch', 0.52, { name: 'Steel', pitch: -5, by: HIT }), take('mag-knock', 0.2, { name: 'Weight', pitch: -6, lp: 2400, by: SOFT })),
    cue('pdp-magazine-seat', 'Walther magazine clicks in', { force: 0.6, load: 1 },
      take('heavy-seat', 0.72, { name: 'Pushed home', pitch: -1, by: HIT }), take('mag-knock', 0.3, { name: 'Weight of rounds', pitch: -7, lp: 2200, at: 0.04, by: SOFT })),
    cue('pdp-magazine-release', 'Walther magazine catch', { force: 0.4, load: 0.5 }, take('heavy-out', 0.5, { name: 'Catch, magazine slides out', pitch: -1 })),
    cue('pdp-trigger-reset', 'Walther trigger resets', { force: 0.5 }, take('click', 0.2, { name: 'Click', pitch: -6, lp: 4500, by: SOFT }), take('polymer', 0.12, { name: 'Trigger', pitch: 2 }))
  ],
  // Sounds of the AK-47, for the same events: `sounds` in weapons/ak-47/mechanics.js says which one takes the place of which
  'Rifle': [
    { ...cue('rifle-fire', 'Rifle shot', { last: false },
      ...RIFLE
    ), bus: 'shot', duck: { to: 0.4, hold: 0.03, back: 0.2 } },
    cue('hammer-fall', 'Hammer without a shot', { force: 0.7, on: ['empty', 'case'] },
      take('hammer', 0.8, { name: 'Hammer', pitch: -2, by: SOFT }), take('mag-knock', 0.32, { name: 'Weight', pitch: -7, lp: 2200, by: SOFT }), take('steel', 0.16, { name: 'Receiver rings', pitch: 4, by: SOFT })),
    cue('hammer-trigger-dead', 'Trigger of a hammer gun without a shot', { on: ['open', 'uncocked'] },
      take('hammer', 0.54, { name: 'Trigger bar', pitch: 2 }), take('mag-knock', 0.2, { name: 'Weight', pitch: -4, lp: 2400 })),
    cue('carrier-rear', 'Bolt carrier at the back', { force: 0.8 },
      take('slide-rear', 0.6, { name: 'Steel', pitch: -3, by: HIT }), take('steel', 0.16, { name: 'Receiver rings', pitch: -2, by: SOFT })),
    cue('carrier-front', 'Bolt carrier closes', { force: 0.9 },
      take('carrier-front', 0.68, { name: 'Steel', pitch: -1, by: HIT }), take('mag-knock', 0.2, { name: 'Weight', pitch: -6, lp: 2600, by: SOFT }), take('steel', 0.12, { name: 'Dust cover', pitch: 3, hp: 900, by: SOFT })),
    cue('steel-magazine-seat', 'Steel magazine clicks in', { force: 0.6, load: 1 },
      take('mag-seat', 0.72, { name: 'Pushed home', pitch: -3, by: HIT }), take('steel', 0.16, { name: 'Steel box', pitch: -4, lp: 7000, at: 0.02, by: SOFT })),
    cue('steel-magazine-release', 'Steel magazine swings out', { force: 0.4, load: 0.5 },
      take('mag-release', 0.52, { name: 'Lever', pitch: -3 }), take('steel', 0.1, { name: 'Steel box', pitch: -3, lp: 7000 })),
    cue('selector', 'Fire selector', {}, take('mag-release', 0.34, { name: 'Lever', pitch: 2 }), take('steel', 0.1, { name: 'Receiver rings', pitch: 5, hp: 900 }))
  ],
  // The M4: a dry crack, higher and shorter than of the AK-47, and light alloy instead of stamped steel
  'Carbine': [
    { ...cue('m4-fire', 'Carbine shot', { last: false }, ...CARBINE), bus: 'shot', duck: { to: 0.4, hold: 0.03, back: 0.2 } },
    cue('m4-dry-fire', 'Carbine hammer without a shot', { force: 0.7, on: ['empty', 'case'] },
      take('hammer', 0.74, { name: 'Hammer', pitch: 1, by: SOFT }), take('mag-knock', 0.24, { name: 'Weight', pitch: -4, lp: 2600, by: SOFT })),
    cue('m4-rear', 'Carbine bolt at the back', { force: 0.8 },
      take('slide-rear', 0.5, { name: 'Buffer', pitch: -1, by: HIT }), take('mag-knock', 0.2, { name: 'Weight in the tube', pitch: -5, lp: 2200, by: SOFT })),
    cue('m4-front', 'Carbine bolt closes', { force: 0.9 },
      take('carrier-front', 0.62, { name: 'Lugs lock', pitch: 1, by: HIT }), take('slide-front', 0.26, { name: 'Steel', pitch: 1, by: HIT }), take('steel', 0.09, { name: 'Spring in the tube', pitch: 4, hp: 900, by: SOFT })),
    cue('m4-catch', 'Carbine bolt stays open', { force: 0.5, byHand: false },
      take('slide-catch', 0.56, { name: 'Bolt catch', pitch: 0, by: HIT }), take('mag-knock', 0.16, { name: 'Weight', pitch: -5, lp: 2400, by: SOFT })),
    cue('m4-magazine-seat', 'Alloy magazine clicks in', { force: 0.6, load: 1 },
      take('mag-seat', 0.7, { name: 'Pushed home', pitch: -1, by: HIT }), take('steel', 0.08, { name: 'Alloy box', pitch: 1, lp: 6000, at: 0.02, by: SOFT })),
    cue('m4-magazine-release', 'Button, alloy magazine slides out', { force: 0.4, load: 0.5 },
      take('mag-release', 0.5, { name: 'Button', pitch: 0 }), take('steel', 0.06, { name: 'Alloy box', pitch: 1, lp: 6000 }))
  ],
  // Sounds of the Desert Eagle, used the same way. One heavy boom that rolls away longer than of the other weapons
  'Magnum': [
    { ...cue('magnum-fire', 'Magnum shot', { last: false },
      take('magnum', 0.95, { name: 'Crack', pitch: -3, room: 0.8, vary: 0.3, loud: 0.5 }),
      take('magnum-body', 1.15, { name: 'Boom', lp: 1500, pitch: -6, room: 0.6, vary: 0.4, loud: 0.8 }),
      take('shot-low', 0.8, { name: 'Weight', lp: 420, pitch: -7, room: 0.7, vary: 0.4, loud: 0.8 }),
      take('magnum-open', 0.85, { name: 'Roll after the shot', at: 0.03, lp: 5500, pitch: -4, room: 0.25, vary: 0.5, loud: 0.8, by: [by('open', 'vol', [0, 0.55], [1, 1])] }),
      take('slide-catch', 0.45, { name: 'Slide stays open', at: 0.04, pitch: -4, room: 0.4, when: { last: true } })
    ), bus: 'shot', duck: { to: 0.12, hold: 0.12, back: 0.7 } },
    cue('magnum-slide-rear', 'Heavy slide at the back', { force: 0.8 },
      take('slide-rear', 0.62, { name: 'Steel', pitch: -5, by: HIT }), take('steel', 0.18, { name: 'Frame rings', pitch: -5, by: SOFT })),
    cue('magnum-slide-front', 'Heavy slide closes', { force: 0.9, fed: true, byHand: true },
      take('slide-front', 0.68, { name: 'Steel', pitch: -5, by: HIT }), take('mag-knock', 0.26, { name: 'Weight', pitch: -8, lp: 2400, by: SOFT }),
      take('carrier-front', 0.3, { name: 'Bolt turns shut', pitch: -4, at: 0.008, by: SOFT }), take('steel', 0.13, { name: 'Empty chamber rings', pitch: 2, hp: 900, by: SOFT, when: { fed: false } }))
  ],
  // The Colt 1911: lower and longer than the 9 mm. Its hammer and steel magazine sound as those of the rifle
  'Colt': [
    { ...cue('colt-fire', 'Heavy pistol shot', { last: false }, ...COLT), bus: 'shot', duck: { to: 0.15, hold: 0.08, back: 0.5 } },
    cue('colt-slide-rear', 'Steel slide at the back', { force: 0.8 },
      take('slide-rear', 0.58, { name: 'Steel', pitch: -3, by: HIT }), take('steel', 0.24, { name: 'Steel frame rings', pitch: -2, by: SOFT })),
    cue('colt-slide-front', 'Steel slide closes', { force: 0.9, fed: true, byHand: true },
      take('slide-front', 0.64, { name: 'Steel', pitch: -3, by: HIT }), take('hammer', 0.16, { name: 'Lugs lock', pitch: -4, at: 0.004, by: SOFT }),
      take('steel', 0.2, { name: 'Steel frame rings', pitch: 1, by: SOFT }), take('steel', 0.14, { name: 'Empty chamber rings', pitch: 4, hp: 900, by: SOFT, when: { fed: false } })),
    cue('colt-slide-catch', 'Steel slide stays open', { force: 0.5, byHand: false },
      take('slide-catch', 0.6, { name: 'Slide stop', pitch: -2, by: HIT }), take('steel', 0.2, { name: 'Steel frame rings', pitch: -1, by: SOFT }))
  ],
  // The MAC-10: a bolt as heavy as a hammer in a box of sheet steel. It is louder than the trigger and it clanks when it is only caught
  'MAC-10': [
    { ...cue('mac-fire', 'MAC-10 shot', { last: false }, ...MAC), bus: 'shot', duck: { to: 0.3, hold: 0.03, back: 0.22 } },
    cue('mac-sear-break', 'Sear lets the bolt go', { force: 0.4 }, take('hammer', 0.2, { name: 'Sear', pitch: 3, by: SOFT })),
    cue('sear-catch', 'Bolt caught at the back', { force: 0.5, byHand: false },
      take('slide-catch', 0.56, { name: 'Sear', pitch: -3, by: HIT }), take('steel', 0.2, { name: 'Receiver rings', pitch: -4, lp: 6000, by: SOFT }), take('mag-knock', 0.16, { name: 'Weight', pitch: -6, lp: 2200, by: SOFT })),
    cue('mac-bolt-rear', 'Bolt hits the back', { force: 0.7 },
      take('pump-rear', 0.4, { name: 'Steel', pitch: 1, by: HIT }), take('mag-knock', 0.24, { name: 'Weight', pitch: -7, lp: 2200, by: SOFT })),
    cue('mac-bolt-front', 'Bolt slams shut', { force: 0.9, byHand: false },
      take('heavy-close', 0.66, { name: 'Steel', pitch: -4, by: HIT }), take('carrier-front', 0.3, { name: 'Edge', pitch: -3, by: HIT }), take('steel', 0.16, { name: 'Receiver rings', pitch: -2, by: SOFT })),
    cue('mac-knob-grab', 'Fingers hook the knob', { force: 0.4 }, take('glove', 0.18, { name: 'Glove', by: SOFT }), take('click', 0.14, { name: 'Knob', pitch: -4 })),
    cue('mac-dry-fire', 'Bolt slams on nothing', { force: 0.7, on: ['empty', 'case'] },
      take('heavy-close', 0.62, { name: 'Bolt', pitch: -5 }), take('steel', 0.26, { name: 'Empty chamber rings', pitch: -1, hp: 700 }), take('mag-knock', 0.24, { name: 'Weight', pitch: -7, lp: 2200 })),
    cue('mac-trigger-dead', 'Trigger with the bolt closed', { on: ['open', 'uncocked'] }, take('hammer', 0.36, { name: 'Trigger bar', pitch: 4 }), take('steel', 0.08, { name: 'Sheet steel', pitch: 4, hp: 900 })),
    cue('mac-magazine-seat', 'Long magazine clicks in', { force: 0.6, load: 1 },
      take('heavy-seat', 0.6, { name: 'Pushed home', pitch: -3, by: HIT }), take('steel', 0.16, { name: 'Steel box', pitch: -6, lp: 6000, at: 0.02, by: SOFT }), take('mag-click', 0.4, { name: 'Catch', pitch: -3, at: 0.024, by: SOFT })),
    cue('mac-magazine-release', 'Heel catch, long magazine slides', { force: 0.4, load: 0.5 },
      take('mag-click', 0.42, { name: 'Catch', pitch: -4 }), take('heavy-out', 0.44, { name: 'Magazine slides out', pitch: -3 }))
  ],
  // The M249: a rifle shot that is cut short by the next one, over a heavy bolt that never stops. The cover, the box and the belt of brass are half of its voice
  'M249': [
    { ...cue('saw-fire', 'M249 shot', { last: false },
      take('crisp', 0.85, { name: 'Crack', pitch: -2, hp: 300, room: 0.55, vary: 0.45, loud: 0.8 }),
      take('rifle', 0.6, { name: 'Bark', pitch: 1, lp: 7500, room: 0.5, vary: 0.4, loud: 0.8 }),
      take('shot-low', 0.8, { name: 'Weight', lp: 480, pitch: -5, room: 0.4, vary: 0.5, loud: 1 }),
      take('heavy-close', 0.34, { name: 'Bolt slams shut', pitch: -5, room: 0.2, vary: 0.8, loud: 1 }),
      take('rifle-open', 0.45, { name: 'Echo of the land', at: 0.05, pitch: 1, room: 0, vary: 0.5, loud: 1, by: [by('open', 'vol', [0, 0.1], [1, 1])] })
    ), bus: 'shot', duck: { to: 0.2, hold: 0.05, back: 0.35 } },
    cue('saw-sear-break', 'Sear lets the heavy bolt go', { force: 0.4 }, take('hammer', 0.24, { name: 'Sear', pitch: 0, by: SOFT })),
    cue('saw-sear-catch', 'Heavy bolt caught at the back', { force: 0.5, byHand: false },
      take('slide-catch', 0.6, { name: 'Sear', pitch: -5, by: HIT }), take('steel', 0.2, { name: 'Receiver rings', pitch: -6, lp: 5000, by: SOFT }), take('mag-knock', 0.2, { name: 'Weight', pitch: -8, lp: 1900, by: SOFT })),
    cue('saw-bolt-rear', 'Heavy bolt hits the back', { force: 0.7 },
      take('pump-rear', 0.42, { name: 'Steel', pitch: -1, by: HIT }), take('mag-knock', 0.26, { name: 'Weight', pitch: -9, lp: 1900, by: SOFT })),
    cue('saw-bolt-front', 'Heavy bolt slams shut', { force: 0.9, byHand: false },
      take('heavy-close', 0.7, { name: 'Steel', pitch: -5, by: HIT }), take('carrier-front', 0.3, { name: 'Lugs', pitch: -4, by: HIT }), take('steel', 0.14, { name: 'Receiver rings', pitch: -4, by: SOFT })),
    cue('saw-handle-grab', 'Fingers hook the handle', { force: 0.4 }, take('glove', 0.2, { name: 'Glove', by: SOFT }), take('click', 0.16, { name: 'Handle', pitch: -6 })),
    cue('saw-dry-fire', 'Heavy bolt slams on nothing', { force: 0.7, on: ['empty', 'case'] },
      take('heavy-close', 0.66, { name: 'Bolt', pitch: -6 }), take('steel', 0.26, { name: 'Empty chamber rings', pitch: -3, hp: 600 }), take('mag-knock', 0.26, { name: 'Weight', pitch: -9, lp: 1900 })),
    cue('saw-trigger-dead', 'Heavy trigger with the bolt closed', { on: ['open', 'uncocked'] }, take('hammer', 0.36, { name: 'Trigger bar', pitch: 1 }), take('mag-knock', 0.1, { name: 'Receiver', pitch: -2 })),
    cue('saw-box-seat', 'Box hangs under the weapon', { force: 0.6, load: 1 },
      take('heavy-seat', 0.56, { name: 'Pushed home', pitch: -5, by: HIT }), take('polymer', 0.4, { name: 'Plastic box', pitch: -5, at: 0.008, by: SOFT }), take('mag-click', 0.44, { name: 'Catch', pitch: -5, at: 0.03, by: SOFT }),
      take('brass', 0.2, { name: 'Belt moves in it', at: 0.03, pitch: -4, by: [by('load', 'vol', [0, 0.1], [1, 1])] })),
    cue('saw-box-release', 'Box let go', { force: 0.4, load: 0.5 }, take('mag-click', 0.44, { name: 'Catch', pitch: -6 }), take('heavy-out', 0.4, { name: 'Hooks slide out', pitch: -5 })),
    cue('saw-box-out', 'Box is off', { force: 0.4, load: 0.5 }, take('polymer', 0.36, { name: 'Plastic box', pitch: -4 })),
    cue('lid-open', 'Feed cover goes up', { force: 0.5 }, take('mag-click', 0.42, { name: 'Latches', pitch: -3 }), take('steel', 0.24, { name: 'Cover on its hinge', pitch: -5, lp: 6000, at: 0.02, by: SOFT }), take('pump-rear', 0.26, { name: 'Stops', pitch: -2, at: 0.05, by: SOFT })),
    cue('lid-shut', 'Feed cover slammed shut', { force: 0.8 },
      take('heavy-close', 0.62, { name: 'Cover', pitch: -7, by: HIT }), take('steel', 0.24, { name: 'Sheet steel', pitch: -4, by: SOFT }), take('mag-click', 0.4, { name: 'Latches', pitch: -2, at: 0.012 })),
    cue('belt-laid', 'Belt lies in the tray', { force: 0.4 }, take('brass', 0.34, { name: 'Brass on steel', pitch: -3 }), take('mag-click', 0.24, { name: 'Pawl', pitch: 2, at: 0.03 }))
  ],
  // The MP5: a light bolt with rollers. The handle clicks into its notch and the slap that lets it go is the loudest thing of the reload
  'MP5': [
    { ...cue('mp5-fire', 'MP5 shot', { last: false }, ...MP5), bus: 'shot', duck: { to: 0.28, hold: 0.04, back: 0.26 } },
    cue('mp5-bolt-rear', 'Light bolt at the back', { force: 0.6 },
      take('slide-rear', 0.36, { name: 'Steel', pitch: 2, by: HIT }), take('mag-knock', 0.14, { name: 'Weight', pitch: -3, lp: 2400, by: SOFT })),
    cue('mp5-bolt-front', 'Rollers lock', { force: 0.9, fed: true, byHand: true },
      take('carrier-front', 0.58, { name: 'Steel', pitch: 3, by: HIT }), take('hammer', 0.18, { name: 'Rollers', pitch: 2, at: 0.004, by: SOFT }), take('steel', 0.14, { name: 'Receiver rings', pitch: 1, by: SOFT }),
      take('steel', 0.14, { name: 'Empty chamber rings', pitch: 4, hp: 900, by: SOFT, when: { fed: false } })),
    cue('mp5-handle-grab', 'Fingers hook the handle', { force: 0.4 }, take('glove', 0.18, { name: 'Glove', by: SOFT }), take('click', 0.12, { name: 'Handle folds out', pitch: -2 })),
    cue('mp5-handle-notch', 'Handle hangs in its notch', { force: 0.5, byHand: true },
      take('slide-catch', 0.46, { name: 'Handle in the notch', pitch: 1, by: HIT }), take('steel', 0.14, { name: 'Tube rings', pitch: 2, by: SOFT })),
    cue('mp5-handle-slap', 'Palm slaps the handle', { force: 0.7 },
      take('mag-knock', 0.4, { name: 'Palm', pitch: -2, lp: 2600 }), take('slide-catch', 0.4, { name: 'Handle leaves the notch', pitch: 4 }), take('glove', 0.2, { name: 'Glove' })),
    cue('mp5-magazine-seat', 'Curved magazine clicks in', { force: 0.6, load: 1 },
      take('mag-seat', 0.62, { name: 'Pushed home', pitch: -1, by: HIT }), take('steel', 0.14, { name: 'Steel box', pitch: -1, lp: 7000, at: 0.02, by: SOFT }), take('mag-click', 0.36, { name: 'Catch', pitch: 0, at: 0.02, by: SOFT })),
    cue('mp5-magazine-release', 'Paddle, curved magazine slides', { force: 0.4, load: 0.5 },
      take('mag-release', 0.48, { name: 'Paddle', pitch: 0 }), take('steel', 0.1, { name: 'Steel box', pitch: -1, lp: 7000 }))
  ],
  // The R8 revolver. Everything goes off at once and there is no slide after it, so the shot is short and bare. The rest is small and precise: the lockwork, the cylinder that clicks from chamber to chamber, brass
  'Revolver': [
    { ...cue('revolver-fire', 'Revolver shot', { last: false },
      take('magnum', 0.92, { name: 'Crack', pitch: 0, room: 0.7, vary: 0.35, loud: 0.5 }),
      take('magnum-body', 1.02, { name: 'Boom', lp: 1900, pitch: -3, room: 0.5, vary: 0.4, loud: 0.8 }),
      take('crisp', 0.42, { name: 'Gap in front of the cylinder', pitch: -2, room: 0.4, vary: 0.4, loud: 0.5 }),
      take('magnum-open', 0.72, { name: 'Roll after the shot', at: 0.03, lp: 6200, pitch: -1, room: 0.25, vary: 0.5, loud: 0.8, by: [by('open', 'vol', [0, 0.55], [1, 1])] })
    ), bus: 'shot', duck: { to: 0.14, hold: 0.1, back: 0.6 } },
    cue('revolver-sear-break', 'Revolver trigger breaks', { force: 0.3 }, take('click', 0.14, { name: 'Sear', pitch: 1, by: SOFT })),
    cue('revolver-trigger-reset', 'Revolver trigger is back', { force: 0.5 }, take('click', 0.2, { name: 'Click', pitch: -4, lp: 7000, by: SOFT }), take('mag-click', 0.1, { name: 'Lockwork', pitch: 4, by: SOFT })),
    cue('cylinder-start', 'Cylinder unlocks', { force: 0.3 }, take('mag-click', 0.16, { name: 'Bolt drops', pitch: 5, by: SOFT })),
    cue('cylinder-lock', 'Next chamber behind the barrel', { force: 0.6 }, take('mag-click', 0.42, { name: 'Bolt in its notch', pitch: 2, by: SOFT }), take('hammer', 0.12, { name: 'Steel', pitch: 6, by: SOFT })),
    cue('hammer-cock', 'Hammer cocked by the thumb', { force: 0.6 }, take('mag-click', 0.5, { name: 'First click', pitch: 0, by: SOFT }), take('hammer', 0.34, { name: 'Sear holds it', pitch: 3, at: 0.028, by: SOFT })),
    cue('hammer-down', 'Hammer let down', { force: 0.2 }, take('mag-click', 0.24, { name: 'Lockwork', pitch: -3, by: SOFT }), take('glove', 0.08, { name: 'Glove' })),
    cue('cylinder-latch', 'Thumb latch', { force: 0.4 }, take('mag-click', 0.4, { name: 'Latch', pitch: 1, by: SOFT }), take('glove', 0.07, { name: 'Glove' })),
    cue('cylinder-out', 'Cylinder leaves the frame', { force: 0.4 }, take('mag-release', 0.3, { name: 'Slides out', pitch: 3, by: SOFT })),
    cue('cylinder-open', 'Cylinder is open', { force: 0.6 }, take('slide-catch', 0.4, { name: 'Crane at its end', pitch: -1, by: HIT }), take('steel', 0.16, { name: 'Cylinder rings', pitch: 3, by: SOFT })),
    cue('cylinder-tick', 'Cylinder turns by one chamber', { force: 0.6 }, take('click', 0.2, { name: 'Click', pitch: 3, by: SOFT })),
    cue('cylinder-shut', 'Cylinder locks in the frame', { force: 0.7, load: 1 },
      take('slide-front', 0.42, { name: 'Steel', pitch: 1, by: HIT }), take('mag-seat', 0.4, { name: 'Latch', pitch: 2, by: HIT }), take('mag-knock', 0.24, { name: 'Weight of rounds', pitch: -5, lp: 2600, by: [...SOFT, by('load', 'vol', [0, 0.4], [1, 1])] })),
    cue('rod-end', 'Palm on the ejector rod', { force: 0.8 }, take('mag-knock', 0.3, { name: 'Palm', pitch: -3, lp: 2400, by: SOFT }), take('hammer', 0.36, { name: 'Star', pitch: 4, by: HIT })),
    cue('rounds-out', 'Cases fall out of the cylinder', { force: 0.8, count: 8, live: false },
      take('brass', 0.34, { name: 'Brass', pitch: 1, by: [by('count', 'vol', [1, 0.4], [8, 1])] }), take('brass', 0.26, { name: 'More brass', pitch: -2, at: 0.03, by: [by('count', 'vol', [1, 0], [2, 0.4], [8, 1])] }),
      take('mag-knock', 0.12, { name: 'Weight of whole rounds', pitch: 2, at: 0.01, when: { live: true } })),
    cue('rod-back', 'Ejector rod springs back', { force: 0.7 }, take('mag-click', 0.24, { name: 'Star', pitch: 3, by: SOFT })),
    cue('loader-start', 'Bullets find the chambers', { force: 0.5 }, take('brass', 0.2, { name: 'Bullets on steel', pitch: -4, by: SOFT }), take('mag-knock', 0.12, { name: 'Loader', pitch: 3, by: SOFT })),
    cue('loader-seat', 'Rounds are in', { force: 0.6 }, take('mag-seat', 0.36, { name: 'Pushed home', pitch: 3, by: HIT }), take('brass', 0.14, { name: 'Rims', pitch: -2, by: SOFT })),
    cue('rounds-in', 'Speedloader lets go', { force: 0.6 }, take('mag-click', 0.46, { name: 'Knob', pitch: -2, by: SOFT }), take('brass', 0.12, { name: 'Rounds settle', pitch: 1, at: 0.02 })),
    cue('loader-drop', 'Empty speedloader falls', { force: 0.3 }, take('glove', 0.12, { name: 'Glove' }), take('polymer', 0.12, { name: 'Loader', pitch: 4 }))
  ],
  // The SSG 10, a bolt action rifle: the hardest crack of all and a roll that goes on for long, then the four sounds of the bolt: up, back, home, down
  'Sniper': [
    { ...cue('sniper-fire', 'Sniper rifle shot', { last: false },
      take('crisp', 0.6, { name: 'Edge', pitch: -5, room: 0.5, vary: 0.3, loud: 0.5 }),
      take('magnum-body', 1.2, { name: 'Boom', lp: 2600, pitch: -3, room: 0.6, vary: 0.35, loud: 0.7 }),
      take('rifle-body', 0.8, { name: 'Body', lp: 1500, pitch: -7, room: 0.5, vary: 0.4, loud: 0.8 }),
      take('boom', 0.55, { name: 'Push', lp: 240, room: 0.35, vary: 0.5, loud: 0.8 }),
      take('rifle-open', 0.95, { name: 'Roll after the shot', at: 0.04, lp: 4200, pitch: -6, room: 0.3, vary: 0.5, loud: 0.8, by: [by('open', 'vol', [0, 0.6], [1, 1])] })
    ), bus: 'shot', duck: { to: 0.12, hold: 0.16, back: 0.6 } },
    cue('sniper-sear-break', 'Sniper trigger breaks', { force: 0.3 }, take('click', 0.16, { pitch: -2, by: SOFT })),
    cue('sniper-dry-fire', 'Striker without a shot', { force: 0.7, on: ['empty', 'case'] },
      take('striker', 0.6, { name: 'Striker', pitch: -4, by: SOFT }), take('hammer', 0.34, { name: 'Bolt', pitch: 1, by: SOFT }), take('steel', 0.12, { name: 'Empty chamber rings', pitch: 3, by: SOFT, when: { on: 'empty' } })),
    cue('sniper-trigger-dead', 'Sniper trigger before the bolt', { on: ['open', 'uncocked'] }, take('click', 0.32, { name: 'Trigger', pitch: -3 }), take('polymer', 0.1, { name: 'Chassis', pitch: 3 })),
    cue('sniper-bolt-grab', 'Hand on the bolt', {}, take('glove', 0.16, { name: 'Glove' }), take('click', 0.07, { name: 'Loose handle', pitch: -5, lp: 5000 })),
    cue('sniper-bolt-unlock', 'Handle up, bolt unlocks', { force: 0.4 },
      take('mag-click', 0.5, { name: 'Lugs out', pitch: -4, by: SOFT }), take('hammer', 0.3, { name: 'Striker cocked', pitch: -1, lp: 7000, by: SOFT })),
    cue('sniper-extract', 'Case pulled out', { force: 0.6 }, take('brass', 0.07, { name: 'Case', pitch: -5, by: SOFT })),
    cue('sniper-bolt-rear', 'Bolt at the back', { force: 0.8 },
      take('pump-rear', 0.42, { name: 'Bolt stop', pitch: 3, by: HIT }), take('slide-rear', 0.42, { name: 'Steel', pitch: -4, by: HIT }), take('steel', 0.14, { name: 'Receiver rings', pitch: 1, by: SOFT })),
    cue('sniper-eject', 'Case thrown out', { force: 0.8, live: false }, take('brass', 0.12, { name: 'Case', pitch: -4, by: SOFT })),
    cue('sniper-round-strip', 'Round taken from the magazine', { force: 0.6, load: 0.5 }, take('mag-click', 0.26, { name: 'Lips of the magazine', pitch: 1, by: SOFT }), take('brass', 0.06, { name: 'Round', pitch: -7, by: SOFT })),
    cue('sniper-bolt-home', 'Bolt at the front', { force: 0.8 },
      take('heavy-close', 0.5, { name: 'Steel', pitch: 1, by: HIT }), take('round-seat', 0.22, { name: 'Round goes in', pitch: -4, by: SOFT })),
    cue('sniper-bolt-lock', 'Handle down, bolt locks', { force: 0.4, fed: true },
      take('carrier-front', 0.46, { name: 'Lugs in', pitch: 1, by: SOFT }), take('mag-knock', 0.24, { name: 'Weight', pitch: -5, lp: 2600, by: SOFT }), take('steel', 0.12, { name: 'Empty chamber rings', pitch: 3, hp: 900, by: SOFT, when: { fed: false } })),
    lasting('sniper-bolt-move', 'Bolt moving', { speed: 0.5, tension: 0 },
      take('rub-steel', 0.2, { name: 'Bolt in the receiver', by: [by('speed', 'vol', [0, 0], [0.02, 0.15], [0.3, 0.65], [1, 1]), by('speed', 'pitch', [0, -5], [0.3, -2], [1, 1]), by('speed', 'lp', [0, 1000], [0.3, 6000], [1, 12000])] })),
    cue('sniper-magazine-seat', 'Sniper magazine clicks in', { force: 0.6, load: 1 },
      take('heavy-seat', 0.6, { name: 'Pushed home', by: HIT }), take('steel', 0.14, { name: 'Steel box', pitch: -2, lp: 7000, at: 0.02, by: SOFT })),
    cue('sniper-magazine-release', 'Sniper magazine catch', { force: 0.4, load: 0.5 }, take('heavy-out', 0.44, { name: 'Lever, magazine slides out', pitch: 1 })),
    cue('scope-zoom', 'Zoom ring of a scope', {}, take('click', 0.16, { name: 'Click', pitch: -4, lp: 6000 }), take('rub-mag', 0.05, { name: 'Ring', pitch: 4 }))
  ],
  // The Dragunov SVD: between the rifle and the sniper rifle, a dry crack with less weight than the SSG 10, because the next one comes soon. The rest are sounds of the AK-47
  'Marksman': [
    { ...cue('marksman-fire', 'Dragunov shot', { last: false },
      take('rifle', 0.75, { name: 'Crack', pitch: -5, room: 0.45, vary: 0.3, loud: 0.5 }),
      take('crisp', 0.35, { name: 'Edge', pitch: -3, room: 0.45, vary: 0.3, loud: 0.5 }),
      take('magnum-body', 0.8, { name: 'Boom', lp: 2200, pitch: -1, room: 0.5, vary: 0.35, loud: 0.8 }),
      take('rifle-body', 0.8, { name: 'Body', lp: 1700, pitch: -6, room: 0.45, vary: 0.4, loud: 0.8 }),
      take('rifle-open', 0.9, { name: 'Roll after the shot', at: 0.035, lp: 4600, pitch: -4, room: 0.25, vary: 0.5, loud: 0.8, by: [by('open', 'vol', [0, 0.6], [1, 1])] })
    ), bus: 'shot', duck: { to: 0.25, hold: 0.06, back: 0.35 } },
    cue('marksman-rear', 'Dragunov carrier at the back', { force: 0.8 },
      take('slide-rear', 0.6, { name: 'Steel', pitch: -5, by: HIT }), take('steel', 0.2, { name: 'Long barrel rings', pitch: -4, by: SOFT }))
  ],
  // The M79: little powder behind a heavy thing makes a hollow thump, a cork out of a big bottle. Then thick steel on a hinge, an aluminium case and the explosion somewhere else
  'Grenade launcher': [
    { ...cue('grenade-fire', 'Grenade launcher shot', { last: false },
      take('fall-weight', 1.1, { name: 'Thump', pitch: 5, lp: 2600, room: 0.4, vary: 0.4, loud: 0.8 }),
      take('boom', 0.7, { name: 'Push', pitch: 3, lp: 420, room: 0.3, vary: 0.4, loud: 0.8 }),
      made('burst-air', 0.5, { name: 'Hollow barrel', pitch: 7, room: 0.5, vary: 0.4, loud: 0.8 }),
      take('blast', 0.42, { name: 'Gas', pitch: 4, lp: 5200, room: 0.5, vary: 0.5, loud: 0.8 }),
      take('shotgun-open', 0.26, { name: 'Roll after the shot', at: 0.05, lp: 2600, pitch: -2, room: 0.25, vary: 0.5, loud: 0.8, by: [by('open', 'vol', [0, 0.25], [1, 1])] })
    ), bus: 'shot', duck: { to: 0.35, hold: 0.05, back: 0.25 } },
    { ...cue('grenade-blast', 'A grenade goes off', { force: 1, distance: 8 },
      take('blast', 1.35, { name: 'Edge', pitch: -5, room: 0.8, vary: 0.4, loud: 0.8, by: BLAST_AT }),
      take('magnum-body', 1.2, { name: 'Boom', pitch: -9, lp: 1500, room: 0.7, vary: 0.4, loud: 0.8, by: BLAST_AT }),
      made('burst-air', 1.2, { name: 'Push of air', pitch: -4, room: 0.9, vary: 0.4, loud: 0.8, by: BLAST_AT }),
      take('fall-weight', 0.9, { name: 'Ground', pitch: -7, lp: 900, room: 0.4, by: BLAST_AT }),
      take('magnum-open', 0.75, { name: 'Roll', at: 0.05, pitch: -8, lp: 3000, room: 0.4, vary: 0.4, by: BLAST_AT }),
      take('debris', 0.5, { name: 'Clods', at: 0.2, pitch: 0, room: 0.8, vary: 0.8, by: BLAST_AT })
    ), bus: 'shot', duck: { to: 0.12, hold: 0.16, back: 0.8 } },
    cue('grenade-latch', 'Latch pushed aside', { force: 0.4 }, take('mag-click', 0.46, { name: 'Latch', pitch: -4, by: SOFT }), take('glove', 0.08, { name: 'Glove' })),
    cue('grenade-unlock', 'Barrel leaves the frame', { force: 0.4 }, take('mag-release', 0.36, { name: 'Lug slides out', pitch: -4, by: SOFT })),
    cue('grenade-open', 'Barrel falls open', { force: 0.6 }, take('slide-catch', 0.46, { name: 'Hinge at its end', pitch: -5, by: HIT }), take('steel', 0.22, { name: 'Barrel rings', pitch: -6, by: SOFT })),
    cue('grenade-shut', 'Barrel locks', { force: 0.7, load: 1 },
      take('heavy-close', 0.6, { name: 'Steel', pitch: -1, by: HIT }), take('mag-seat', 0.4, { name: 'Latch', pitch: -3, by: HIT }), take('mag-knock', 0.22, { name: 'Weight of the grenade', pitch: -8, lp: 2000, by: [...SOFT, by('load', 'vol', [0, 0.3], [1, 1])] })),
    cue('grenade-case-out', 'Case leaves the barrel', { force: 0.8, count: 1, live: false }, take('brass', 0.32, { name: 'Aluminium', pitch: -7, by: SOFT }), take('heavy-out', 0.3, { name: 'Slides out', pitch: -2, by: SOFT }), take('mag-knock', 0.24, { name: 'Weight of a whole grenade', pitch: -6, when: { live: true } })),
    cue('grenade-start', 'Grenade finds the barrel', { force: 0.5 }, take('mag-knock', 0.26, { name: 'Nose on steel', pitch: -4, by: SOFT }), take('steel', 0.1, { name: 'Barrel', pitch: -3, by: SOFT })),
    cue('grenade-seat', 'Grenade is in', { force: 0.6 }, take('heavy-seat', 0.5, { name: 'Pushed home', pitch: -2, by: HIT }), take('brass', 0.12, { name: 'Rim', pitch: -8, by: SOFT })),
    cue('grenade-drop', 'Grenade falls', { force: 0.4 }, take('mag-knock', 0.3, { name: 'Weight', pitch: -7, by: SOFT })),
    cue('grenade-case-hit', 'Case of a grenade on the ground', { force: 0.5, speed: 2000, surface: 'concrete', distance: 1.5, n: 1 }, take('brass', 0.4, { name: 'Hollow aluminium', pitch: -10, room: 0.4, vary: 0.8, by: SOFT_AT }), take('mag-knock', 0.14, { name: 'Body', pitch: 1, by: SOFT_AT }))
  ],
  // The Saiga-12: the shells of the pump shotgun, but a shorter and harder blast, because the next one may come in a fifth of a second, and the steel of its carrier right after it. Hulls and pellets are those of the pump shotgun
  'Saiga': [
    { ...cue('saiga-fire', 'Saiga shot', { last: false },
      take('blast', 1.05, { name: 'Blast', pitch: -1, room: 0.45, vary: 0.4, loud: 0.6 }),
      take('boom', 0.6, { name: 'Push', lp: 300, pitch: 1, room: 0.3, vary: 0.5, loud: 0.8 }),
      take('shotgun', 0.75, { name: 'Edge', pitch: -2, lp: 10000, room: 0.4, vary: 0.35, loud: 0.6 }),
      take('rifle-body', 0.45, { name: 'Gas in the tube', lp: 1500, pitch: -6, room: 0.35, vary: 0.4, loud: 0.8 }),
      take('shotgun-open', 0.5, { name: 'Roll after the shot', at: 0.05, lp: 4400, pitch: -4, room: 0.25, vary: 0.5, loud: 0.8, by: [by('open', 'vol', [0, 0.25], [1, 1])] })
    ), bus: 'shot', duck: { to: 0.25, hold: 0.04, back: 0.25 } },
    cue('saiga-rear', 'Saiga carrier at the back', { force: 0.8 },
      take('slide-rear', 0.66, { name: 'Steel', pitch: -5, by: HIT }), take('mag-knock', 0.24, { name: 'Weight', pitch: -8, lp: 2200, by: SOFT }), take('steel', 0.14, { name: 'Receiver rings', pitch: -4, by: SOFT })),
    cue('saiga-front', 'Saiga carrier closes', { force: 0.9 },
      take('carrier-front', 0.7, { name: 'Steel', pitch: -3, by: HIT }), take('mag-knock', 0.24, { name: 'Weight', pitch: -7, lp: 2400, by: SOFT }), take('steel', 0.12, { name: 'Dust cover', pitch: 1, hp: 900, by: SOFT })),
    cue('saiga-magazine-seat', 'Box of shells clicks in', { force: 0.6, load: 1 },
      take('heavy-seat', 0.7, { name: 'Pushed home', pitch: -4, by: HIT }), take('polymer', 0.22, { name: 'Plastic box', pitch: -5, at: 0.015, by: SOFT }), take('mag-knock', 0.26, { name: 'Weight of shells', pitch: -8, lp: 2200, at: 0.03, by: SOFT })),
    cue('saiga-magazine-release', 'Box of shells swings out', { force: 0.4, load: 0.5 },
      take('mag-release', 0.5, { name: 'Lever', pitch: -4 }), take('polymer', 0.18, { name: 'Plastic box', pitch: -5 }))
  ],
  // The pump shotgun, used by weapons/pump-shotgun: a thick low blast instead of a crack, then the two strokes of the pump. Its forend is the slide of the engine
  'Shotgun': [
    { ...cue('shotgun-fire', 'Shotgun shot', { last: false },
      ...PUMP
    ), bus: 'shot', duck: { to: 0.15, hold: 0.07, back: 0.3 } },   // the pump comes 0.2 s after the shot and has to be heard
    cue('shotgun-dry-fire', 'Shotgun hammer without a shot', { force: 0.7, on: ['empty', 'case'] },
      take('hammer', 0.74, { name: 'Hammer', pitch: -3, by: SOFT }), take('mag-knock', 0.26, { name: 'Weight', pitch: -7, lp: 2200, by: SOFT }),
      take('steel', 0.16, { name: 'Empty chamber rings', pitch: 1, by: SOFT, when: { on: 'empty' } })),
    cue('shotgun-sear-break', 'Shotgun trigger breaks', { force: 0.3 }, take('click', 0.17, { pitch: -5, lp: 7000, by: SOFT })),
    cue('shotgun-trigger-dead', 'Shotgun trigger before pumping', { on: ['open', 'uncocked'] }, take('hammer', 0.34, { name: 'Trigger', pitch: 3, lp: 7000 }), take('polymer', 0.16, { name: 'Guard', pitch: 2 })),
    cue('shotgun-pump-grab', 'Hand on the pump', {}, take('glove', 0.15, { name: 'Glove' }), take('polymer', 0.12, { name: 'Loose forend', pitch: -4 })),
    cue('shotgun-pump-unlock', 'Bolt unlocks', { force: 0.6 }, take('pump-way', 0.3, { name: 'Pump goes back', by: HIT }), take('click', 0.2, { name: 'Bolt drops', pitch: -6, by: SOFT })),
    cue('shotgun-extract', 'Hull pulled out', { force: 0.6 }, take('hull', 0.07, { name: 'Hull', pitch: 3, by: SOFT }), take('brass', 0.06, { name: 'Its brass', pitch: -5, by: SOFT })),
    cue('shotgun-pump-rear', 'Pump at the back', { force: 0.8 },
      take('pump-rear', 0.82, { name: 'Steel', pitch: -1, by: HIT }), take('mag-knock', 0.3, { name: 'Weight', pitch: -7, lp: 2200, by: SOFT }), take('steel', 0.1, { name: 'Receiver rings', pitch: -3, by: SOFT })),
    cue('shotgun-eject', 'Hull thrown out', { force: 0.8, live: false },
      take('hull', 0.12, { name: 'Empty hull', pitch: 4, by: SOFT, when: { live: false } }),
      take('hull', 0.16, { name: 'Full shell', pitch: -3, lp: 5000, by: SOFT, when: { live: true } })),
    cue('shotgun-lifter', 'Shell on the lifter', { force: 0.6, load: 0.5 }, take('pump-way', 0.26, { name: 'Pump goes forward', pitch: 1, by: HIT }), take('shell-in', 0.2, { name: 'Shell out of the tube', pitch: -2, by: SOFT })),
    cue('shotgun-round-chamber', 'Shell in the chamber', { force: 0.8 }, take('round-seat', 0.16, { pitch: -5, lp: 8000, by: SOFT })),
    cue('shotgun-pump-front', 'Pump at the front', { force: 0.8, fed: true },
      take('pump-front', 0.88, { name: 'Steel', pitch: -1, vary: 0.9, by: HIT }), take('heavy-close', 0.24, { name: 'Bolt', pitch: -3, by: HIT }), take('mag-knock', 0.3, { name: 'Weight', pitch: -6, lp: 2400, by: SOFT }),
      take('steel', 0.14, { name: 'Empty chamber rings', pitch: 2, hp: 900, by: SOFT, when: { fed: false } })),
    cue('shotgun-barrel-lock', 'Bolt locks', { force: 0.8 }, take('click', 0.2, { pitch: -5, at: 0.012, by: SOFT })),
    lasting('shotgun-pump-move', 'Pump moving', { speed: 0.5, tension: 0 },
      take('rub-steel', 0.17, { name: 'Action bars', by: [by('speed', 'vol', [0, 0], [0.02, 0.12], [0.3, 0.6], [1, 1]), by('speed', 'pitch', [0, -7], [0.3, -4], [1, -1]), by('speed', 'lp', [0, 800], [0.3, 5000], [1, 11000])] }),
      take('rub-mag', 0.1, { name: 'Forend on the tube', lp: 2400, pitch: -4, by: [by('speed', 'vol', [0, 0], [0.05, 0.6], [0.5, 1])] })),
    // The tube fills up: less hollow, the spring tighter
    cue('shotgun-shell-offer', 'Shell at the loading port', { load: 0.5 },
      take('round-seat', 0.24, { name: 'Brass on steel', pitch: -4, lp: 9000 }), take('hull', 0.07, { name: 'Plastic', pitch: -2, lp: 5000 }), take('glove', 0.08, { name: 'Glove' })),
    cue('shotgun-shell-press', 'Shell pushed into the tube', { force: 0.5, load: 0.5 },
      take('shell-way', 0.3, { name: 'Along the tube', pitch: -1, by: [by('force', 'vol', [0, 0.5], [1, 1.2])] }),
      made('gun-mag-spring', 0.06, { name: 'Spring', pitch: -5, by: [by('load', 'vol', [0, 0.4], [1, 1.3]), by('load', 'pitch', [0, 0], [1, 5])] })),
    cue('shotgun-shell-in', 'Shell caught in the tube', { load: 0.5, full: false },
      take('shell-in', 0.62, { name: 'Click', pitch: -1, by: [by('load', 'pitch', [0, 1], [1, -1.5])] }),
      take('mag-knock', 0.2, { name: 'Weight of shells', pitch: -6, lp: 2400, by: [by('load', 'vol', [0, 0.4], [1, 1.3])] }),
      made('gun-hollow', 0.05, { name: 'Tube', pitch: -5, by: [by('load', 'vol', [0, 1], [0.8, 0])] }),
      take('mag-click', 0.18, { name: 'Nothing more fits', at: 0.03, pitch: -4, when: { full: true } })),
    cue('shotgun-case-hit', 'Hull hits something', { force: 0.6, distance: 1, surface: ['concrete', 'clay', 'metal', 'wood', 'rubber', 'foam', 'mat', 'sand', 'snow', 'cloth'] },
      take('hull', 0.55, { name: 'Plastic', pitch: 3, by: FALL, vary: 1.5, when: { surface: ['concrete', 'clay', 'metal', 'wood'] } }),
      take('case-concrete', 0.09, { name: 'Its brass', pitch: -7, lp: 8000, by: FALL, vary: 1.5, when: { surface: ['concrete', 'clay'] } }),
      take('case-metal', 0.12, { name: 'Its brass on metal', pitch: -7, lp: 8000, by: FALL, vary: 1.5, when: { surface: 'metal' } }),
      take('polymer', 0.14, { name: 'Board', pitch: 1, by: FALL, when: { surface: 'wood' } }),
      take('hull', 0.28, { name: 'Plastic on something soft', pitch: 1, lp: 3500, by: FALL, vary: 1.5, when: { surface: ['rubber', 'mat', 'foam'] } }),
      take('mat', 0.13, { name: 'Soft knock', pitch: 5, by: FALL, when: { surface: ['rubber', 'mat', 'foam', 'sand', 'snow', 'cloth'] } })),
    cue('shotgun-case-rest', 'Hull stops rolling', { distance: 1, surface: ['concrete', 'clay', 'metal', 'wood'] },
      take('hull', 0.1, { name: 'Last tick', pitch: 6, by: [FAR], when: { surface: ['concrete', 'clay', 'metal', 'wood'] } })),
    // One event for all pellets on one surface. More of them = more knocks close together, never all at once
    { ...cue('shotgun-pellets-hit', 'Pellets hit', { pellets: 9, distance: 10, surface: ['paper', 'cloth', 'rubber', 'concrete', 'clay', 'sand', 'snow', 'wood', 'metal', 'foam', 'plastic'] },
      ...[['First', 0, 1, 1], ['Second', 0.006, 2, 0.85], ['Third', 0.014, 3, 0.8], ['Fourth', 0.025, 5, 0.7], ['Last', 0.041, 7, 0.55]].flatMap(([name, at, from, much]) => {
        const many = [...SHOT_AT, ...(from > 1 ? [by('pellets', 'vol', [from - 1, 0], [from, 1])] : [])], more = { at, by: many, vary: 3, loud: 3 };
        return [
          made('gun-paper', 0.26 * much, { ...more, name: name + ', paper', when: { surface: ['paper', 'cloth'] } }),
          take('mat', 0.36 * much, { ...more, name: name + ', thud', pitch: -2, when: { surface: ['rubber', 'foam', 'concrete', 'clay', 'sand', 'snow', 'wood'] } }),
          take('polymer', 0.5 * much, { ...more, name: name + ', splinters', pitch: 3, when: { surface: ['wood', 'concrete', 'clay', 'plastic'] } }),
          take('steel', 0.42 * much, { ...more, name: name + ', steel', pitch: 3, when: { surface: 'metal' } })
        ];
      }),
      take('debris', 0.42, { name: 'Bits that fall', at: 0.03, by: [...SHOT_AT, by('pellets', 'vol', [1, 0.3], [9, 1])], when: { surface: ['concrete', 'clay', 'wood', 'sand'] } }),
      take('mat', 0.4, { name: 'Weight behind the shell', pitch: -3, by: SHOT_AT, when: { surface: 'plastic' } })), bus: 'range', gap: 0 }
  ],
  'Trigger': [
    cue('trigger-touch', 'Finger on the trigger', {}, take('polymer', 0.09, { name: 'Trigger', pitch: 12, hp: 600 }), take('glove', 0.07, { name: 'Glove', lp: 4000 })),
    cue('trigger-wall', 'Slack taken up', { force: 0.3 }, take('click', 0.12, { pitch: -5, lp: 5000, by: SOFT })),
    cue('sear-break', 'Trigger breaks', { force: 0.3 }, take('click', 0.15, { pitch: -3, lp: 9000, by: SOFT })),
    cue('trigger-dead', 'Trigger without a shot', { on: ['open', 'uncocked'] }, take('striker', 0.5, { name: 'Trigger bar', pitch: 2 }), take('polymer', 0.14, { name: 'Frame', pitch: 4 })),
    cue('trigger-reset', 'Reset', { force: 0.5 }, take('click', 0.26, { name: 'Click', pitch: -1, by: SOFT }), take('polymer', 0.06, { name: 'Trigger', pitch: 9 })),
    cue('trigger-free', 'Finger off the trigger', {}, take('glove', 0.07, { lp: 5000 })),
    lasting('trigger-move', 'Trigger moving', { speed: 0.3, tension: 0.4 },
      take('rub-mag', 0.04, { lp: 3500, by: [by('speed', 'vol', [0, 0], [0.05, 0.3], [0.6, 1]), by('tension', 'pitch', [0, -4], [1, 2])] }))
  ],
  'Slide': [
    cue('slide-grab', 'Hand on the slide', {}, take('glove', 0.14), take('polymer', 0.05, { pitch: 6 })),
    cue('slide-let', 'Hand off the slide', {}, take('glove', 0.08, { pitch: 3 })),
    cue('barrel-unlock', 'Barrel drops', { force: 0.16 }, take('steel', 0.16, { pitch: 5, hp: 900, by: [by('force', 'vol', [0, 0.2], [0.16, 1], [0.5, 0.5], [1, 0.3])] })),
    cue('round-extract', 'Case pulled out', { force: 0.16 }, take('brass', 0.09, { pitch: -2, by: [by('force', 'vol', [0, 0.5], [0.16, 1], [1, 0.4])] })),
    cue('eject', 'Case thrown out', { force: 0.8, live: false },
      take('brass', 0.13, { name: 'Empty case', pitch: 2, by: SOFT, when: { live: false } }),
      take('brass', 0.24, { name: 'Live round', pitch: -5, by: [by('force', 'vol', [0, 0.7], [0.3, 1])], when: { live: true } })),
    cue('slide-rear', 'Slide stops at the back', { force: 0.8 },
      take('slide-rear', 0.55, { name: 'Steel', by: HIT }),
      take('polymer', 0.14, { name: 'Frame', pitch: -3, by: [by('force', 'vol', [0, 0], [0.16, 0.4], [1, 1])] })),
    cue('slide-front', 'Slide closes', { force: 0.9, fed: true, byHand: true },
      take('slide-front', 0.62, { name: 'Steel', by: HIT }),
      take('mag-knock', 0.16, { name: 'Weight', pitch: -4, lp: 3000, by: SOFT }),
      take('polymer', 0.12, { name: 'Frame', pitch: -1, by: [by('force', 'vol', [0, 0.1], [0.3, 0.5], [1, 1])] }),
      take('steel', 0.1, { name: 'Empty chamber rings', pitch: 7, hp: 1200, by: SOFT, when: { fed: false } })),
    cue('slide-catch', 'Slide stays open', { force: 0.5, byHand: false },
      take('slide-catch', 0.5, { name: 'Steel', by: HIT }),
      take('polymer', 0.12, { name: 'Frame', by: SOFT })),
    cue('slide-drop', 'Slide stop pressed', { force: 0.4 }, take('click', 0.24, { name: 'Lever', pitch: -4, by: SOFT }), take('glove', 0.05, { name: 'Thumb', lp: 5000 })),
    cue('round-strip', 'Round leaves the magazine', { force: 0.4, load: 0.5 }, take('round-seat', 0.13, { pitch: 2, by: [by('force', 'vol', [0, 0.6], [0.4, 1], [1, 0.8]), by('load', 'pitch', [0, -2], [1, 1.5])] })),
    cue('round-chamber', 'Round in the chamber', { force: 0.9 }, take('brass', 0.14, { pitch: -4, by: SOFT })),
    cue('striker-set', 'Striker caught', { force: 0.5 }, take('click', 0.1, { pitch: -2, by: [by('force', 'vol', [0, 1], [1, 0.5])] })),
    cue('slide-stuck', 'Slide did not close', {}, take('steel', 0.2, { pitch: -3, lp: 3000 }), take('polymer', 0.2, { pitch: -4 })),
    lasting('slide-move', 'Slide moving', { speed: 0.16, tension: 0.4 },
      take('rub-steel', 0.2, { name: 'Rails', by: [by('speed', 'vol', [0, 0], [0.01, 0.1], [0.16, 0.6], [1, 1]), by('speed', 'pitch', [0, -4], [0.16, -1], [1, 2]), by('speed', 'lp', [0, 900], [0.16, 6500], [1, 16000])] }),
      take('rub-mag', 0.07, { name: 'Spring', lp: 2600, by: [by('speed', 'vol', [0, 0], [0.05, 0.8], [0.3, 1]), by('tension', 'pitch', [0, -6], [1, 5]), by('tension', 'vol', [0, 0.3], [1, 1.2])] }))
  ],
  'Magazine': [
    cue('magazine-start', 'Magazine at the grip', { load: 1 }, take('mag-knock', 0.17, { name: 'Edge', by: [by('load', 'pitch', [0, 2.5], [1, -2])] }), take('polymer', 0.12, { name: 'Grip', pitch: 3 })),
    lasting('magazine-move', 'Magazine sliding', { speed: 0.5, depth: 0.5, load: 1 },
      take('rub-mag', 0.2, { by: [by('speed', 'vol', [0, 0], [0.03, 0.15], [0.5, 0.8], [1.2, 1]), by('speed', 'lp', [0, 1200], [0.5, 7000], [1.2, 14000]), by('depth', 'pitch', [0, 1], [1, -3]), by('load', 'pitch', [0, 2], [1, -2])] })),
    cue('magazine-seat', 'Magazine clicks in', { force: 0.6, load: 1 },
      take('mag-seat', 0.7, { name: 'Pushed home', by: [...HIT, by('load', 'pitch', [0, 1.5], [1, -1.5])] }),
      take('mag-knock', 0.26, { name: 'Weight of rounds', pitch: -5, lp: 2500, at: 0.04, by: [...SOFT, by('load', 'vol', [0, 0.15], [1, 1.2])] })),
    cue('magazine-loose', 'Magazine did not click', { load: 1 }, take('mag-knock', 0.12, { lp: 3500, pitch: -3 }), take('glove', 0.07)),
    cue('magazine-release', 'Magazine catch', { force: 0.4, load: 0.5 }, take('mag-release', 0.5, { name: 'Catch, magazine slides out', by: [by('load', 'pitch', [0, 1], [1, -1])] })),
    cue('magazine-slip', 'Magazine falls out', { load: 1 }, take('mag-knock', 0.26, { pitch: -1 }), take('polymer', 0.16)),
    cue('magazine-out', 'Magazine is out', { force: 0.5, load: 0 },
      take('mag-knock', 0.17, { name: 'Edge', by: [by('load', 'pitch', [0, 3], [1, -1])] }),
      take('gear', 0.12, { name: 'Sleeve' })),
    cue('magazine-land', 'Magazine lands', { force: 0.6, distance: 1, load: 0, surface: ['concrete', 'clay', 'wood', 'mat', 'rubber', 'sand', 'snow', 'cloth'] },
      take('mag-knock', 0.42, { name: 'Body', by: [...HIT, FAR, by('load', 'pitch', [0, 1], [1, -3])], when: { surface: ['concrete', 'clay', 'wood'] } }),
      take('mag-knock', 0.3, { name: 'Body on something soft', lp: 5000, by: [...SOFT, FAR, by('load', 'pitch', [0, 1], [1, -3])], when: { surface: ['mat', 'rubber', 'sand', 'snow', 'cloth'] } }),
      take('mat', 0.3, { name: 'Weight', by: [...SOFT, FAR, by('load', 'vol', [0, 0.5], [1, 1.2])] }),
      take('polymer', 0.3, { name: 'Board', pitch: -4, by: [...SOFT, FAR], when: { surface: 'wood' } }),
      take('mag-knock', 0.16, { name: 'Bounces', at: 0.13, pitch: 2, by: [...SOFT, FAR], when: { surface: ['concrete', 'clay', 'wood'] } }))
  ],
  // The magazine fills up: the tube loses its hollow tone, the spring is higher and tighter, the push heavier
  'Rounds': [
    cue('round-offer', 'Round on the follower', { load: 0.5 }, take('brass', 0.15, { name: 'Brass', pitch: -3 }), made('gun-hollow', 0.12, { name: 'Tube', by: [by('load', 'vol', [0, 1], [0.8, 0.05]), by('load', 'pitch', [0, 0], [1, 4])] })),
    cue('round-press', 'Round pressed down', { force: 0.5 },
      made('gun-mag-spring', 0.112, { name: 'Spring', by: [by('force', 'vol', [0, 0.4], [1, 1.3]), by('force', 'pitch', [0, -4], [1, 6])] }),
      take('glove', 0.14, { name: 'Thumb', lp: 3500, by: [by('force', 'vol', [0, 0.4], [1, 1.4])] })),
    cue('round-in', 'Round under the lips', { load: 0.5, full: false },
      take('round-seat', 0.42, { name: 'Click', by: [by('load', 'vol', [0, 0.65], [1, 1.1]), by('load', 'pitch', [0, 1.5], [1, -2.5])] }),
      take('polymer', 0.36, { name: 'Weight of rounds', by: [by('load', 'vol', [0, 0.1], [1, 1.2]), by('load', 'pitch', [0, 3], [1, -4])] }),
      made('gun-hollow', 0.05, { name: 'Tube', by: [by('load', 'vol', [0, 1], [0.8, 0]), by('load', 'pitch', [0, 0], [1, 5])] }),
      take('mag-click', 0.16, { name: 'Nothing more fits', at: 0.03, pitch: -3, when: { full: true } })),
    cue('round-slip', 'Round jumps out', { force: 0.5 }, take('brass', 0.32, { name: 'Brass', by: SOFT }), made('gun-spring-pop', 0.072, { name: 'Spring', pitch: 5, by: SOFT })),
    cue('round-out', 'Round pushed out', { force: 0.5 }, take('round-seat', 0.24, { name: 'Lips', pitch: 3 }), take('brass', 0.17, { name: 'Brass' }), made('gun-mag-spring', 0.035, { name: 'Spring', by: SOFT })),
    cue('round-land', 'Round lands', { force: 0.5, surface: ['mat', 'concrete', 'metal'] },
      take('case-concrete', 0.42, { name: 'Brass on concrete', pitch: -5, lp: 9000, by: HIT, when: { surface: 'concrete' } }),
      take('case-metal', 0.42, { name: 'Brass on metal', pitch: -5, lp: 9000, by: HIT, when: { surface: 'metal' } }),
      take('brass', 0.3, { name: 'Brass on the mat', pitch: -4, lp: 6000, by: SOFT, when: { surface: 'mat' } }),
      take('mat', 0.12, { name: 'Weight', pitch: 7, by: SOFT })),
    cue('case-hit', 'Case hits something', { force: 0.6, distance: 1, surface: ['concrete', 'clay', 'metal', 'wood', 'rubber', 'foam', 'mat', 'sand', 'snow', 'cloth'] },
      take('case-concrete', 0.34, { name: 'On concrete', by: [...FALL, by('force', 'lp', [0, 6000], [0.5, 20000])], vary: 1.2, when: { surface: 'concrete' } }),
      take('case-metal', 0.36, { name: 'On metal', by: FALL, vary: 1.2, when: { surface: 'metal' } }),
      take('case-concrete', 0.26, { name: 'On wood', pitch: -3, lp: 7000, by: FALL, vary: 1.2, when: { surface: ['wood', 'clay'] } }),
      take('polymer', 0.16, { name: 'Board', pitch: 4, by: FALL, when: { surface: 'wood' } }),
      take('brass', 0.24, { name: 'On something soft', lp: 7000, by: FALL, when: { surface: ['rubber', 'mat'] } }),
      take('mat', 0.1, { name: 'Soft knock', pitch: 8, by: FALL, when: { surface: ['rubber', 'mat', 'foam', 'sand', 'snow', 'cloth'] } })),
    cue('case-rest', 'Case stops rolling', { distance: 1, surface: ['concrete', 'clay', 'metal', 'wood', 'rubber', 'foam', 'mat'] },
      take('brass', 0.07, { name: 'Last tick', pitch: 5, by: [FAR], when: { surface: ['concrete', 'clay', 'metal', 'wood'] } }))
  ],
  'Taking apart': [
    cue('takedown-open', 'Slide lock down', {}, take('click', 0.26, { name: 'Lock', pitch: -6 }), take('mag-release', 0.14, { name: 'Steel', pitch: 2 })),
    cue('takedown-close', 'Slide lock jumps up', {}, take('click', 0.26, { name: 'Lock', pitch: -2 }), made('gun-spring-pop', 0.0225, { name: 'Spring', pitch: 9 })),
    cue('slide-off', 'Slide leaves the rails', {}, take('steel', 0.26, { name: 'Steel' }), made('gun-spring-pop', 0.036, { name: 'Spring' }), take('glove', 0.1, { name: 'Glove' })),
    cue('slide-start', 'Slide on the rails', {}, take('steel', 0.18, { name: 'Steel', pitch: 2 }), take('polymer', 0.18, { name: 'Frame' })),
    cue('slide-on', 'Slide is on the frame', { force: 0.5 }, take('slide-rear', 0.28, { name: 'Steel', pitch: -1, by: SOFT }), take('polymer', 0.24, { name: 'Frame', pitch: -2 })),
    cue('part-off', 'Part taken out', { part: ['barrel', 'recoil'] },
      take('steel', 0.3, { name: 'Barrel', pitch: -2, when: { part: 'barrel' } }),
      made('gun-spring-pop', 0.135, { name: 'Spring', when: { part: 'recoil' } }), take('click', 0.16, { name: 'End of the rod', pitch: -5, when: { part: 'recoil' } }),
      take('glove', 0.09, { name: 'Glove' })),
    cue('part-on', 'Part put in', { part: ['barrel', 'recoil'] },
      take('steel', 0.32, { name: 'Barrel', pitch: -4, when: { part: 'barrel' } }), take('slide-catch', 0.2, { name: 'It sits', at: 0.05, pitch: -3, when: { part: 'barrel' } }),
      made('gun-spring', 0.12, { name: 'Spring', pitch: -4, when: { part: 'recoil' } }), take('mag-release', 0.24, { name: 'It sits', at: 0.06, pitch: -1, when: { part: 'recoil' } }),
      take('glove', 0.07, { name: 'Glove' })),
    cue('part-land', 'Part put on the mat', { force: 0.4, part: ['slide', 'barrel', 'recoil', 'frame', 'magazine'] },
      take('mat', 0.32, { name: 'Mat', by: SOFT }),
      take('polymer', 0.2, { name: 'Table under the mat', pitch: -6, lp: 1600, by: SOFT }),
      take('steel', 0.4, { name: 'Slide', pitch: -4, lp: 6000, by: SOFT, when: { part: 'slide' } }),
      take('steel', 0.34, { name: 'Barrel', pitch: 2, lp: 8000, by: SOFT, when: { part: 'barrel' } }),
      made('gun-spring', 0.16, { name: 'Spring', by: SOFT, when: { part: 'recoil' } }),
      take('polymer', 0.4, { name: 'Polymer', pitch: -2, by: SOFT, when: { part: ['frame', 'magazine'] } })),
    cue('refused', 'It does not go now', {}, take('polymer', 0.2, { pitch: -5, lp: 1800 }), take('glove', 0.06, { lp: 2500 }))
  ],
  // For the hands and the player, called by the game: sfx.play('step', { force, speed }) and so on. Here is how concrete sounds, all other grounds are in grounds.js
  'Movement': [
    { ...cue('step', 'Step', { force: 0.5, speed: 1.5, ground: GROUNDS },
      take('step', 0.17, { name: 'Sole', when: { ground: ['concrete', false] }, pitch: -1, room: 0.7, vary: 1, loud: 2.5, by: [...SOFT, by('force', 'lp', [0, 1800], [0.5, 6000], [1, 14000])] }),
      take('step-floor', 0.13, { name: 'Weight', when: { ground: ['concrete', false] }, room: 0.7, vary: 1, loud: 2, by: SOFT }),
      ...groundLayers.step,
      take('gear', 0.06, { name: 'Trousers', at: 0.12, vary: 1.5, loud: 3, by: SOFT }),
      take('cloth', 0.03, { name: 'Jacket', at: 0.02, vary: 1.5, loud: 4, by: SOFT })), bus: 'body' },
    // In a crouch the foot is laid down slowly from the heel to the toe: no knock, only the sole
    { ...cue('step-low', 'Step in a crouch', { force: 0.35, ground: GROUNDS },
      take('step', 0.12, { name: 'Heel', when: { ground: ['concrete', false] }, pitch: -4, room: 0.4, vary: 1, loud: 2.5, by: [...SOFT, by('force', 'lp', [0, 900], [1, 3000])] }),
      take('step', 0.08, { name: 'Toe', when: { ground: ['concrete', false] }, pitch: -2, at: 0.11, room: 0.4, vary: 1, loud: 2.5, by: [...SOFT, by('force', 'lp', [0, 1300], [1, 4000])] }),
      ...groundLayers.low,
      take('gear', 0.05, { name: 'Trousers', at: 0.05, vary: 1.5, loud: 3, by: SOFT })), bus: 'body' },
    { ...cue('jump', 'Feet leave the ground', { ground: GROUNDS }, ...groundLayers.jump,
      take('step', 0.17, { name: 'Toes', when: { ground: ['concrete', false] }, pitch: 1, room: 0.6, vary: 1, loud: 2 }), take('gear', 0.09, { name: 'Trousers', vary: 1.5, loud: 2 })), bus: 'body' },
    // One long quick step to a side: the sole pushes off, clothes go through the air. The foot that stops it is a step
    { ...cue('dodge', 'Dodge', { ground: GROUNDS }, ...groundLayers.jump,
      take('step', 0.2, { name: 'Push off the ground', when: { ground: ['concrete', false] }, pitch: 0, room: 0.6, vary: 1, loud: 2 }),
      take('cloth', 0.34, { name: 'Air', at: 0.02, pitch: -2, room: 0.25, vary: 1.5, loud: 1.5 }), take('gear', 0.12, { name: 'Gear', at: 0.02, vary: 1.5, loud: 2 })), bus: 'body' },
    // The back on the ground in a roll: a dull weight and clothes that go over it
    { ...cue('roll', 'Roll over the back', { ground: GROUNDS }, ...groundLayers.low,
      take('fall', 0.22, { name: 'Back on the ground', pitch: -1, lp: 2200, room: 0.45, vary: 1, loud: 2 }),
      take('fall-weight', 0.22, { name: 'Weight', room: 0.4, vary: 1, loud: 2 }),
      take('cloth-rub', 0.24, { name: 'Jacket', at: 0.03, pitch: -3, lp: 4000, room: 0.25, vary: 1, loud: 2 }),
      take('knee', 0.18, { name: 'Hips', at: 0.17, pitch: -5, lp: 1400, room: 0.4, vary: 1, loud: 2 }), take('gear', 0.13, { name: 'Gear', at: 0.06, vary: 1.5, loud: 2 })), bus: 'body' },
    // The whole body on the ground: knees and a palm, then the dull weight of the chest and gear under it
    { ...cue('lie', 'Lying down', { force: 0.5, ground: GROUNDS }, ...groundLayers.low,
      take('glove', 0.16, { name: 'Palm', pitch: -4, room: 0.4, vary: 1, loud: 2, by: SOFT }),
      take('fall', 0.62, { name: 'Chest on the ground', at: 0.05, pitch: -1, room: 0.5, vary: 0.8, loud: 1.5, by: DOWN }),
      take('fall-weight', 0.3, { name: 'Weight', at: 0.05, room: 0.5, vary: 0.8, loud: 1.5, by: DOWN }),
      take('knee', 0.42, { name: 'Flesh', at: 0.055, pitch: -3, hp: 110, lp: 2400, room: 0.4, vary: 1, loud: 2, by: DOWN }),
      take('cloth-rub', 0.2, { name: 'Jacket', at: 0.07, pitch: -3, lp: 3600, room: 0.25, vary: 1, loud: 2, by: SOFT }), take('gear', 0.16, { name: 'Gear', at: 0.06, vary: 1.5, loud: 2, by: SOFT })), bus: 'body' },
    // A body that falls without control: a player who is knocked over or fails a flip, the opponent who is dead (sound/fall.js). Recordings of people who throw themselves on the ground, nothing hard or high in it
    { ...cue('body-fall', 'Body falls on the ground', { force: 0.85, distance: 1, ground: GROUNDS },
      take('fall', 0.85, { name: 'Body', pitch: -1.5, room: 0.6, vary: 1, loud: 1.5, by: [...DROP, FAR] }),
      take('fall-weight', 0.36, { name: 'Weight', pitch: -1, room: 0.5, vary: 0.8, loud: 1.5, by: [...SOFT, FAR] }),
      take('knee', 0.8, { name: 'Flesh', at: 0.008, pitch: -3, hp: 110, lp: 2600, room: 0.4, vary: 1, loud: 2, by: [...SOFT, FAR] }),
      ...groundLayers.fall,
      take('cloth-rub', 0.2, { name: 'Clothes', at: 0.05, pitch: -3, lp: 3400, room: 0.3, vary: 1, loud: 2, by: [...SOFT, FAR] }),
      take('gear', 0.14, { name: 'Gear', at: 0.06, pitch: -2, lp: 5000, vary: 1.5, loud: 2, by: [...SOFT, FAR] })), bus: 'body' },
    { ...cue('limb-fall', 'Arm, leg or head after it', { force: 0.5, distance: 1, place: ['limb', 'head'] },
      take('knee', 0.3, { name: 'Limb', pitch: -5, lp: 1300, room: 0.35, vary: 1.5, loud: 2.5, when: { place: 'limb' }, by: [...SOFT, FAR] }),
      take('knee', 0.42, { name: 'Head', pitch: -2, lp: 2200, room: 0.35, vary: 1, loud: 2, when: { place: 'head' }, by: [...SOFT, FAR] }),
      take('cloth', 0.08, { name: 'Sleeve', pitch: -3, lp: 3000, vary: 1.5, loud: 3, by: [...SOFT, FAR] })), bus: 'body' },
    // One push of a leg while crawling: clothes over the ground, hardly heard further away
    { ...cue('crawl', 'Crawling', { force: 0.45, ground: GROUNDS },
      take('cloth-rub', 0.2, { name: 'Clothes on the ground', pitch: -4, lp: 3000, room: 0.25, vary: 1.5, loud: 2.5, by: SOFT }),
      take('gear', 0.07, { name: 'Gear', at: 0.09, vary: 1.5, loud: 3, by: SOFT })), bus: 'body' },
    // Over something: a push off the ground, the palm on it, then trousers and the jacket until the feet land with jump-land
    { ...cue('vault', 'Over a thing in the way', { force: 0.8, hand: [true, false], ground: GROUNDS, top: [false, ...GROUNDS] }, ...groundLayers.push, ...groundLayers.palm,
      take('step', 0.17, { name: 'Toes', when: { ground: ['concrete', false] }, pitch: 1, room: 0.6, vary: 1, loud: 2, by: SOFT }),
      take('glove', 0.3, { name: 'Palm', at: 0.13, pitch: -4, room: 0.5, vary: 1, loud: 2, when: { hand: true }, by: SOFT }),
      take('mat', 0.16, { name: 'Weight on the palm', at: 0.14, pitch: -2, lp: 1500, room: 0.5, vary: 1, loud: 2, when: { hand: true }, by: SOFT }),
      take('cloth-rub', 0.16, { name: 'Trousers', at: 0.2, pitch: -2, lp: 4000, room: 0.25, vary: 1, loud: 2, by: SOFT }),
      take('gear', 0.12, { name: 'Gear', at: 0.1, vary: 1.5, loud: 2, by: SOFT })), bus: 'body' },
    { ...cue('jump-land', 'Feet land after a jump', { force: 0.7, ground: GROUNDS },
      take('step-floor', 0.3, { name: 'Weight', when: { ground: ['concrete', false] }, pitch: -3, room: 0.8, vary: 0.8, loud: 1.5, by: SOFT }),
      take('step', 0.24, { name: 'First foot', when: { ground: ['concrete', false] }, pitch: -2, room: 0.7, vary: 1, loud: 2, by: SOFT }),
      take('step', 0.18, { name: 'Second foot', when: { ground: ['concrete', false] }, at: 0.035, pitch: -1, room: 0.7, vary: 1, loud: 2, by: SOFT }),
      ...groundLayers.land,
      take('gear', 0.1, { name: 'Trousers and gear', at: 0.03, vary: 1.5, loud: 2, by: SOFT })), bus: 'body' },
    // A slide on the knees after a run: both knees land dully, then trousers rub on the concrete. No soles and little treble, those sound like shoes on tiles.
    // Whole recordings that die out by themselves, because a loop with a pitch that falls with the speed sounded like a flying saucer. sfx.fade() ends them when the slide is broken off
    { ...cue('body-slide', 'Slide on the knees', { ground: GROUNDS }, ...groundLayers.slide,
      take('knee', 0.42, { name: 'First knee', when: { ground: ['concrete', false] }, room: 0.6, vary: 0.8, loud: 1.5 }), take('knee', 0.3, { name: 'Second knee', when: { ground: ['concrete', false] }, at: 0.07, pitch: -1.5, room: 0.6, vary: 0.8, loud: 1.5 }),
      take('gear', 0.18, { name: 'Gear', at: 0.02, vary: 1, loud: 2 }),
      take('drag', 0.14, { name: 'Weight on the concrete', when: { ground: ['concrete', false] }, at: 0.05, pitch: -3, lp: 900, room: 0.3, vary: 0.6, loud: 1.5 }),
      take('cloth-rub', 0.24, { name: 'Trousers', when: { ground: ['concrete', false] }, at: 0.04, pitch: -4, lp: 3200, room: 0.25, vary: 0.8, loud: 1.5 }),
      take('cloth-rub', 0.19, { name: 'Trousers, slower', when: { ground: ['concrete', false] }, at: 0.34, pitch: -5, lp: 2600, room: 0.25, vary: 0.8, loud: 1.5 }),
      take('cloth-rub', 0.11, { name: 'Trousers, at the end', when: { ground: ['concrete', false] }, at: 0.62, pitch: -6, lp: 2000, room: 0.25, vary: 0.8, loud: 1.5 })), bus: 'body' },
    { ...cue('glove-grip', 'Hand takes something', { force: 0.4 }, take('glove', 0.24, { name: 'Glove', by: SOFT }), take('gear', 0.12, { name: 'Sleeve', by: SOFT })), bus: 'body' }
  ],
  'Target': [
    // A pane of toughened glass: all of it at once, then its weight on the floor
    { ...cue('glass-break', 'A window breaks', { force: 1, distance: 6 },
      take('glass', 0.85, { name: 'Crash and pieces', by: [BY_SIZE, ...SHOT_AT], vary: 1.5, loud: 2, room: 0.7 }),
      take('glass', 0.3, { name: 'Pieces on the floor', at: 0.34, pitch: 4, hp: 1800, by: SHOT_AT, vary: 3, loud: 3, room: 0.5 }),
      take('polymer', 0.4, { name: 'What hit it', pitch: 2, by: SHOT_AT })), bus: 'range', gap: 0.03 },
    { ...cue('bullet-hit', 'Bullet hits', { force: 1, distance: 10, surface: ['paper', 'cloth', 'rubber', 'concrete', 'clay', 'sand', 'snow', 'wood', 'metal', 'foam', 'plastic'] },
      made('gun-paper', 0.2, { name: 'Paper', by: SHOT_AT, vary: 1.5, when: { surface: ['paper', 'cloth'] } }),
      take('mat', 0.42, { name: 'Thud', pitch: -5, by: SHOT_AT, when: { surface: ['rubber', 'foam', 'concrete', 'clay', 'sand', 'snow', 'wood'] } }),
      take('polymer', 0.34, { name: 'Splinters', pitch: 2, by: SHOT_AT, when: { surface: ['wood', 'concrete', 'clay'] } }),
      take('case-concrete', 0.12, { name: 'Chips', pitch: -7, at: 0.03, by: SHOT_AT, when: { surface: 'concrete' } }),
      take('polymer', 0.6, { name: 'Plastic shell', pitch: -2, by: SHOT_AT, vary: 1.5, when: { surface: 'plastic' } }),
      take('mat', 0.4, { name: 'Weight behind the shell', pitch: -3, by: SHOT_AT, when: { surface: 'plastic' } }),
      take('steel', 0.5, { name: 'Steel', by: SHOT_AT, vary: 1.2, when: { surface: 'metal' } })), bus: 'range' }
  ],
  // Opening a crate, game/crate.js. tier = 0 to 5, see collection/tiers.js: every better colour is higher
  'Crates': [
    cue('crate-land', 'A crate falls on the ground', { force: 1 }, take('polymer', 0.7, { name: 'Shell', pitch: -8, room: 1 }), take('steel', 0.35, { name: 'Frame', pitch: -9, room: 1 }), take('mat', 0.8, { name: 'Weight', pitch: -8, room: 0.8 }), made('crate-boom', 0.35, { name: 'Push of air', room: 0.6 })),
    cue('crate-charge', 'It is charged', { tier: 2 }, made('crate-rise', 0.32, { name: 'Rises', vary: 0, loud: 0.3, room: 0.4, by: [by('tier', 'pitch', [0, 0], [5, 12]), by('tier', 'vol', [0, 0.55], [5, 1.3])] })),
    cue('crate-rattle', 'It rattles', { force: 0.6 }, take('mag-knock', 0.34, { name: 'Lid', pitch: -5, vary: 2, room: 0.5, by: SOFT }), take('polymer', 0.24, { name: 'Shell', pitch: -5, vary: 2, room: 0.5, by: SOFT })),
    cue('crate-knock', 'The player hits it', { force: 0.7 }, take('polymer', 0.7, { name: 'Shell', pitch: -3, vary: 1.5, room: 0.6, by: SOFT }), take('steel', 0.22, { name: 'Frame', pitch: -4, vary: 1.5, room: 0.6, by: SOFT })),
    cue('crate-upgrade', 'It becomes better', { tier: 3 }, made('crate-bell', 0.5, { name: 'Bell', vary: 0, loud: 0.3, room: 0.8, by: [by('tier', 'pitch', [1, 0], [2, 3], [3, 5], [4, 8], [5, 12])] }), made('crate-boom', 0.55, { name: 'Push of air', vary: 0.3, loud: 0.5, room: 0.6, by: [by('tier', 'vol', [1, 0.6], [5, 1.5])] }), take('carrier-front', 0.3, { name: 'Lock', pitch: -6, room: 0.8 })),
    cue('crate-hush', 'Silence before a good one', {}, take('hammer', 0.3, { name: 'Lock clicks', pitch: -5, room: 1.4 })),
    cue('crate-open', 'It opens', { tier: 3 }, take('carrier-front', 0.5, { name: 'Latches', pitch: -5, room: 0.8 }), take('steel', 0.3, { name: 'Lid', pitch: -7, at: 0.08, room: 0.8 }), made('crate-boom', 0.6, { name: 'Push of air', room: 0.7, vary: 0.3, loud: 0.5, by: [by('tier', 'vol', [0, 0.4], [5, 1.6])] }), take('blast', 0.3, { name: 'Blast', pitch: -4, room: 1.2, when: { tier: [4, 5] } })),
    cue('crate-win', 'What was in it', { tier: 3 },
      made('win-small', 0.42, { name: 'Common', at: 0.12, vary: 0, loud: 0.3, room: 0.6, when: { tier: [0, 1] }, by: [by('tier', 'pitch', [0, 0], [1, 3])] }),
      made('win-good', 0.5, { name: 'Rare', at: 0.12, vary: 0, loud: 0.3, room: 0.8, when: { tier: [2, 3] }, by: [by('tier', 'pitch', [2, 0], [3, 4])] }),
      made('win-great', 0.62, { name: 'Legendary', at: 0.1, vary: 0, loud: 0.3, room: 1, when: { tier: [4, 5] }, by: [by('tier', 'pitch', [4, 0], [5, 3])] })),
    { ...cue('brass-earned', 'Brass is added', { much: 0.5 }, take('brass', 0.3, { name: 'Case', pitch: 2, vary: 1, by: [by('much', 'vol', [0, 0.7], [1, 1.2])] }), take('case-metal', 0.24, { name: 'More of them', pitch: 3, at: 0.07, vary: 2, by: [by('much', 'vol', [0, 0.3], [1, 1.2])] })), bus: 'dummies' },
    { ...cue('achievement', 'A new achievement', {}, made('win-good', 0.42, { name: 'Notes', vary: 0, loud: 0.3, room: 0.6 }), made('focus-bell', 0.2, { name: 'Bell', at: 0.3, pitch: 5, vary: 0, loud: 0.3, room: 0.6 })), bus: 'dummies' }
  ],
  'Weather': [
    // Soft, steps have to be heard through it. roof = 1 under a roof of tin
    lasting('rain', 'Rain', { roof: 0 },
      take('rain', 0.075, { name: 'All around', by: [by('roof', 'vol', [0, 1], [1, 0.3]), by('roof', 'lp', [0, 14000], [1, 1500])] }),
      take('rain-roof', 0.085, { name: 'On the roof', by: [by('roof', 'vol', [0, 0], [0.4, 0.35], [1, 1])] }))
  ],
  'Focus': [
    { ...cue('focus-on', 'Time slows down', { mine: true }, made('focus-down', 0.6, { name: 'Down', vary: 0.2, loud: 0.3, room: 0.5, when: { mine: true } }), made('focus-down', 0.5, { name: 'Of the other one', pitch: -4, vary: 0.2, loud: 0.3, room: 0.8, when: { mine: false } })), bus: 'dummies' },
    { ...cue('focus-off', 'Time comes back', {}, made('focus-up', 0.4, { name: 'Up', vary: 0.2, loud: 0.3, room: 0.3 })), bus: 'dummies' },
    { ...cue('focus-full', 'Focus is full', {}, made('focus-bell', 0.24, { name: 'Bell', vary: 0, loud: 0.3, room: 0.2 })), bus: 'dummies' },
    { ...cue('focus-none', 'Focus is not full yet', {}, take('click', 0.12, { name: 'Click', pitch: -7, lp: 4000 })), bus: 'dummies' }
  ],
  // Every move of a combo is a step higher, `note` = half tones. A kill takes it, the more it was worth the higher and longer
  'Combos': [
    { ...cue('combo-step', 'A move of a combo', { note: 7, much: 0.5, big: false }, made('combo-pluck', 0.68, { name: 'Note', vary: 0, loud: 0.3, room: 0.25, by: [by('note', 'pitch', [0, 0], [26, 26]), by('much', 'vol', [0, 0.75], [1, 1.1]), by('note', 'vol', [0, 1], [14, 1.2], [26, 1.9])] }), made('combo-spark', 0.4, { name: 'Of a flip', vary: 0, loud: 0.3, room: 0.5, when: { big: true } })), bus: 'dummies' },
    { ...cue('combo-lost', 'A combo ended', {}, made('combo-fall', 0.24, { name: 'Down', vary: 0, loud: 0.3, room: 0.3 })), bus: 'dummies' },
    { ...cue('combo-warn', 'One more of the same ends it', {}, made('combo-tick', 0.3, { name: 'Ticks', at: 0.12, vary: 0, loud: 0.3 })), bus: 'dummies' },
    { ...cue('combo-void', 'A combo ended by repeating', {}, made('combo-buzz', 0.34, { name: 'Down', vary: 0, loud: 0.3, room: 0.3 })), bus: 'dummies' },
    { ...cue('combo-pays', 'Points for a kill', { much: 0.5, by: '' }, made('combo-spark', 0.45, { name: 'Of a hit in the head', at: 0.1, pitch: 7, vary: 0, loud: 0.3, room: 0.5, when: { by: 'head' } }), made('combo-spark', 0.42, { name: 'Of a kick or a blow', at: 0.12, pitch: 2, vary: 0, loud: 0.3, room: 0.5, when: { by: 'melee' } }), made('combo-drop', 0.6, { name: 'Weight of a kick or a blow', at: 0.12, pitch: -5, vary: 0, loud: 0.3, when: { by: 'melee' } }), made('combo-chord', 0.42, { name: 'Chord', vary: 0, loud: 0.3, room: 0.6, by: [by('much', 'pitch', [0, 0], [0.33, 4], [0.66, 7], [1, 12]), by('much', 'vol', [0, 0.6], [1, 1.25])] }), made('combo-drop', 0.42, { name: 'Weight', vary: 0, loud: 0.3, by: [by('much', 'vol', [0, 0.3], [1, 1.2])] })), bus: 'dummies' }
  ],
  // A bullet in a body, played by sound/flesh.js. Only a short dull knock that says it hit: wet and cracking sounds were tried and sounded like made by a mouth. On the bus of the shots, on another one the shot before would hold it down
  'Body': [
    { ...cue('body-hit', 'Bullet in a body', { force: 0.6, distance: 5, place: ['body', 'head'] },
      take('knee', 0.4, { name: 'Knock through cloth', pitch: 1, room: 0.15, vary: 0.8, by: [...SOFT, ...BODY_AT] }),
      take('polymer', 0.95, { name: 'Dry tap', pitch: 3, lp: 5000, room: 0.15, vary: 0.8, by: SOFT_AT, when: { place: 'body' } }),
      take('polymer', 1, { name: 'Dry tap of the head', pitch: 7, lp: 7000, room: 0.15, vary: 0.8, by: SOFT_AT, when: { place: 'head' } })), bus: 'shot' }
  ],
  // Kicks, played by range/shooter.js: the leg goes through the air, then a sole or a shin hits. Dull and dry like a bag that is kicked, without anything wet
  'Kicks': [
    // Pushing somebody away: the sleeve and the gear of who does it, then the blow. A palm slaps, an elbow is a short dull knock, a weapon across the body knocks with its wood, a pistol with its frame
    { ...cue('shove', 'Arms push somebody away', { force: 0.7, kind: ['palm', 'elbow', 'bar', 'whip', 'jab'] },
      take('cloth-rub', 0.3, { name: 'Sleeve', pitch: 3, lp: 5000, room: 0.25, vary: 1.5, loud: 2, by: SOFT }),
      take('gear', 0.2, { name: 'Gear', at: 0.03, vary: 1.5, loud: 2, by: SOFT }),
      take('polymer', 0.1, { name: 'Weapon in the hands', at: 0.05, pitch: -3, lp: 4000, vary: 1.5, loud: 2, when: { kind: ['bar', 'whip', 'jab'] }, by: SOFT })), bus: 'body' },
    { ...cue('shove-hit', 'The push lands', { force: 0.7, distance: 1, kind: ['palm', 'elbow', 'bar', 'whip', 'jab'] },
      take('glove', 0.95, { name: 'Palm', pitch: -3, room: 0.4, vary: 1, loud: 1.5, when: { kind: 'palm' }, by: [...SOFT, ...BODY_AT] }),
      take('knee', 0.75, { name: 'Weight', pitch: -2, room: 0.4, vary: 0.8, loud: 1.5, by: [...SOFT, ...BODY_AT] }),
      take('knee', 0.6, { name: 'Bone', pitch: 4, room: 0.3, vary: 0.8, loud: 1.5, when: { kind: ['elbow', 'whip'] }, by: [...SOFT, ...BODY_AT] }),
      take('polymer', 0.7, { name: 'Weapon', pitch: -6, lp: 3500, room: 0.4, vary: 1, loud: 1.5, when: { kind: 'bar' }, by: SOFT_AT }),
      take('polymer', 0.6, { name: 'Pistol', pitch: -2, lp: 5000, room: 0.4, vary: 1.5, loud: 1.5, when: { kind: ['whip', 'jab'] }, by: SOFT_AT }),
      take('cloth-rub', 0.3, { name: 'Clothes', at: 0.02, pitch: 1, lp: 4000, room: 0.3, vary: 1, loud: 2, by: [...SOFT, ...BODY_AT] })), bus: 'shot' },
    { ...cue('kick', 'Leg through the air', { force: 0.8 },
      take('step', 0.14, { name: 'Push off the ground', pitch: -1, room: 0.4, vary: 1, loud: 2, by: SOFT }),
      take('cloth', 0.62, { name: 'Air', at: 0.08, pitch: -3, room: 0.3, vary: 1.5, loud: 1.5, by: SOFT }),
      take('gear', 0.14, { name: 'Trousers', at: 0.03, vary: 1.5, loud: 2, by: SOFT })), bus: 'body' },
    { ...cue('kick-hit', 'Kick lands', { force: 0.8, place: ['body', 'head'] },
      take('mat', 1, { name: 'Weight', pitch: -5, room: 0.5, vary: 1, loud: 1.5, by: SOFT }),
      take('knee', 0.8, { name: 'Boot on cloth', pitch: -2, room: 0.4, vary: 1, loud: 1.5, by: SOFT }),
      take('polymer', 0.55, { name: 'Dry knock of the head', pitch: 2, lp: 5000, room: 0.3, vary: 1, when: { place: 'head' }, by: SOFT }),
      take('gear', 0.25, { name: 'Clothes', at: 0.01, vary: 1.5, loud: 2, by: SOFT })), bus: 'shot' }
  ],
  // arena/enemies.js calls these: sfx.play('zombie-groan', { voice, force, distance }, { at }), at = where its mouth is now. voice = half tones, a big one speaks low
  'Zombies': [
    { ...cue('zombie-groan', 'It wanders', { voice: 0, force: 0.75, distance: 6 }, take('groan', 0.62, { name: 'Voice', room: 0.7, vary: 1.5, loud: 2, by: [VOICE, ...SOFT, ...AWAY] })), bus: 'dummies' },
    { ...cue('zombie-snarl', 'It strikes or is hurt', { voice: 0, force: 0.8, distance: 2 }, take('snarl', 0.75, { name: 'Voice', room: 0.5, vary: 1.5, loud: 2, by: [VOICE, ...SOFT, ...AWAY] })), bus: 'dummies' },
    { ...cue('zombie-howl', 'It saw somebody', { voice: 0, force: 1, distance: 12 }, take('howl', 0.62, { name: 'Voice', room: 1.1, vary: 1.5, loud: 2, by: [VOICE, ...AWAY] })), bus: 'dummies' },
    { ...cue('zombie-die', 'Its last breath', { voice: 0, force: 0.8, distance: 4 }, take('last-breath', 0.62, { name: 'Voice', room: 0.6, vary: 1.5, loud: 2, by: [VOICE, ...SOFT, ...AWAY] })), bus: 'dummies' },
    // A siren: she breathes in for 1.5 s, then all of it comes out, heard further than anything else of the dead. Two of the recordings at once, one of them too low for a throat
    { ...cue('shriek-breath', 'A siren breathes in', { force: 1, distance: 6 }, take('gasp', 0.95, { name: 'Breath', pitch: -8, room: 0.9, vary: 1, loud: 1, by: CARRIES }), take('groan', 0.32, { name: 'Rattle in the throat', pitch: 5, at: 0.1, room: 0.8, vary: 1, loud: 2, by: CARRIES })), bus: 'dummies' },
    { ...cue('shriek', 'A siren screams', { voice: 0, force: 1, distance: 6 }, take('shriek', 1.05, { name: 'Voice', room: 1.3, vary: 0.6, loud: 1, by: [VOICE, ...CARRIES] }), take('shriek', 0.5, { name: 'Under it', pitch: -7, at: 0.03, room: 1.2, vary: 0.8, loud: 1, by: [VOICE, ...CARRIES] })), bus: 'dummies' },
    { ...cue('shriek-choke', 'A siren chokes', { force: 1, distance: 5 }, take('choke', 0.9, { name: 'Throat', pitch: -1, room: 0.6, vary: 1, loud: 1, by: AWAY }), take('splat', 0.4, { name: 'Blood in it', pitch: 2, at: 0.12, room: 0.4, vary: 2, by: AWAY })), bus: 'dummies' },
    { ...cue('zombie-step', 'Step of a zombie', { force: 0.5, distance: 3, weight: 0, way: ['walk', 'crawl', 'claw', 'plaster'] },
      take('step-floor', 0.36, { name: 'Sole', pitch: -3, room: 0.7, vary: 2, loud: 3, when: { way: 'walk' }, by: [...SOFT, ...AWAY] }),
      take('cloth-rub', 0.3, { name: 'It drags itself', pitch: -4, lp: 4000, room: 0.5, vary: 2, loud: 3, when: { way: 'crawl' }, by: [...SOFT, ...DULL] }),
      take('slap', 0.3, { name: 'Bare hand', pitch: 1, room: 0.9, vary: 2.5, loud: 3, when: { way: 'claw' }, by: [...SOFT, ...AWAY] }),
      take('nails', 0.26, { name: 'Nails', at: 0.012, pitch: -3, room: 0.8, vary: 3, loud: 4, when: { way: 'claw' }, by: [...SOFT, ...AWAY] }),
      take('nails', 0.16, { name: 'Nails after it', at: 0.045, pitch: 1, room: 0.8, vary: 4, loud: 5, when: { way: 'claw' }, by: [...SOFT, ...AWAY] }),
      // Hollow and hard, with a creak where it bends and grit under it
      take('on-tile', 0.42, { name: 'Plaster sole', pitch: -8, room: 0.8, vary: 2, loud: 3, when: { way: 'plaster' }, by: [...SOFT, ...AWAY] }),
      take('mat', 0.5, { name: 'Weight in it', pitch: -6, lp: 1400, room: 0.7, vary: 1.5, loud: 2, when: { way: 'plaster' }, by: [...SOFT, ...AWAY] }),
      take('on-gravel', 0.16, { name: 'Grit', at: 0.02, pitch: 4, room: 0.5, vary: 3, loud: 4, when: { way: 'plaster' }, by: [...SOFT, ...AWAY] }),
      take('rub-mag', 0.3, { name: 'It creaks in the knee', at: 0.16, pitch: -10, room: 0.7, vary: 4, loud: 5, when: { way: 'plaster' }, by: [...SOFT, ...AWAY] }),
      take('fall-weight', 0.55, { name: 'Of a brute', pitch: -3, lp: 900, room: 0.8, vary: 1, by: [by('weight', 'vol', [0, 0], [1, 1]), ...DULL] })), bus: 'dummies' },
    { ...cue('hound-growl', 'A guard dog growls', { voice: 0, force: 0.9, distance: 5 }, take('hound-growl', 0.85, { name: 'Voice', pitch: -2, room: 0.6, vary: 1, loud: 2, by: [VOICE, ...SOFT, ...AWAY] })), bus: 'dummies' },
    { ...cue('hound-snarl', 'It leaps or bites', { voice: 0, force: 0.9, distance: 2 }, take('hound-snarl', 0.85, { name: 'Voice', pitch: -2, room: 0.5, vary: 1, loud: 2, by: [VOICE, ...SOFT, ...AWAY] })), bus: 'dummies' },
    { ...cue('hound-bark', 'It tells the others to attack', { voice: 0, force: 1, distance: 6 }, take('hound-bark', 0.85, { name: 'First', pitch: -1.5, room: 1, vary: 0.8, loud: 1, by: [VOICE, ...AWAY] }), take('hound-bark', 0.9, { name: 'Second', pitch: -2, at: 0.27, room: 1, vary: 0.8, loud: 1, by: [VOICE, ...AWAY] })), bus: 'dummies' },
    { ...cue('hound-whine', 'It is hurt or lost', { voice: 0, force: 0.8, distance: 3 }, take('hound-whine', 0.6, { name: 'Voice', pitch: -2, room: 0.6, vary: 1, loud: 2, by: [VOICE, ...SOFT, ...AWAY] })), bus: 'dummies' },
    { ...cue('hound-step', 'Paws', { force: 0.5, distance: 3 }, take('step-floor', 0.2, { name: 'Paw', pitch: 3, hp: 180, room: 0.5, vary: 2, loud: 3, by: [...SOFT, ...AWAY] }), take('polymer', 0.12, { name: 'Claws', pitch: 9, hp: 1500, room: 0.5, vary: 3, loud: 4, by: [...SOFT, ...AWAY] })), bus: 'dummies' },
    { ...cue('joints', 'Joints that bend the wrong way', { force: 0.8, distance: 4 },
      take('bone', 0.62, { name: 'Bones', pitch: -2, room: 0.7, vary: 3, loud: 3, by: [by('force', 'vol', [0, 0], [0.5, 0.35], [1, 1]), ...AWAY] }),
      ...[0, 0.085, 0.13, 0.24].map((at, i) => take('joint', 0.55, { name: 'Joint ' + (i + 1), at, pitch: [-3, 1, -5, -2][i], room: 0.7, vary: 3, loud: 4, by: [...SOFT, ...AWAY] })),
      take('knee', 0.3, { name: 'Weight', at: 0.01, pitch: -2, room: 0.5, vary: 3, loud: 2, by: [...SOFT, ...AWAY] })), bus: 'dummies' },
    { ...cue('zombie-swing', 'Arms through the air', { force: 0.5, distance: 1 }, take('cloth', 0.45, { name: 'Air', pitch: -1, vary: 1.5, by: [...SOFT, ...AWAY] })), bus: 'dummies' },
    // A limb comes off, size = 1, or falls to the ground, 0
    { ...cue('gore', 'Something tears off', { force: 1, size: 1, distance: 4 },
      take('splat', 0.8, { name: 'Wet', pitch: -2, room: 0.4, vary: 2, loud: 2, by: [...SOFT, ...BODY_AT] }),
      take('knee', 0.7, { name: 'Bone', pitch: 5, at: 0.01, room: 0.3, vary: 1.5, by: [by('size', 'vol', [0, 0], [1, 1]), ...BODY_AT] })), bus: 'shot' },
    // The crust of the plaster patient: a bullet stays in it, a plate comes off, a plate falls to the ground
    { ...cue('plaster-hit', 'A bullet in plaster', { force: 0.7, distance: 4 },
      take('on-tile', 0.8, { name: 'Hard and hollow', pitch: 2, room: 0.3, vary: 2, loud: 2, by: [...SOFT, ...BODY_AT] }), take('mat', 0.7, { name: 'Body under it', pitch: 1, room: 0.2, vary: 1.5, by: [...SOFT, ...BODY_AT] }),
      take('on-gravel', 0.45, { name: 'Crumbs', at: 0.02, pitch: 5, room: 0.3, vary: 3, loud: 3, by: [...SOFT, ...BODY_AT] })), bus: 'shot' },
    { ...cue('plaster-break', 'Plaster breaks off', { force: 0.9, distance: 4 },
      take('on-tile', 1, { name: 'Crack', pitch: -4, room: 0.4, vary: 2, loud: 2, by: [...SOFT, ...BODY_AT] }), take('polymer', 0.8, { name: 'Snap', pitch: 6, at: 0.012, room: 0.3, vary: 2, by: [...SOFT, ...BODY_AT] }),
      take('debris', 0.55, { name: 'Bits that fall', at: 0.05, pitch: 2, room: 0.5, vary: 2, loud: 2, by: [...SOFT, ...BODY_AT] }), take('on-gravel', 0.6, { name: 'It crumbles', at: 0.03, pitch: -3, room: 0.4, vary: 3, by: [...SOFT, ...BODY_AT] })), bus: 'shot' },
    { ...cue('plaster-land', 'A piece of plaster lands', { force: 0.6, distance: 4 },
      take('on-tile', 0.55, { name: 'Clack', pitch: 4, room: 0.6, vary: 4, loud: 4, by: [...SOFT, ...AWAY] }), take('on-gravel', 0.3, { name: 'Crumbs', at: 0.02, pitch: 3, room: 0.5, vary: 3, loud: 3, by: [...SOFT, ...AWAY] })), bus: 'shot' },
    { ...cue('burst', 'A bloater bursts', { force: 1, distance: 4 },
      made('burst-air', 0.9, { name: 'Push of air', vary: 0.8, loud: 1, room: 1, by: BODY_AT }), take('splat', 1, { name: 'Wet', pitch: -7, room: 0.7, vary: 1, by: BODY_AT }), take('splat', 0.8, { name: 'More of it', pitch: -3, at: 0.09, room: 0.7, vary: 2, by: BODY_AT }),
      take('fall-weight', 0.9, { name: 'Weight', pitch: -4, room: 0.8, by: BODY_AT })), bus: 'shot' },
    { ...cue('bloater-swell', 'A bloater is about to burst', { force: 1, distance: 2 }, made('swell', 0.6, { name: 'Gurgle', vary: 0.6, loud: 1, room: 0.4, by: AWAY }), take('groan', 0.5, { name: 'Voice', pitch: -7, vary: 1, room: 0.4, by: AWAY })), bus: 'dummies' },
    { ...cue('zombie-spit', 'It spits', { force: 1, distance: 7 }, take('snarl', 0.5, { name: 'Throat', pitch: -5, vary: 1, room: 0.5, by: AWAY }), take('splat', 0.45, { name: 'Out of the mouth', pitch: 3, at: 0.72, vary: 2, room: 0.5, by: AWAY })), bus: 'dummies' },
    { ...cue('acid-land', 'Acid hits something', { force: 1, distance: 3 }, take('splat', 0.5, { name: 'Wet', pitch: 2, vary: 2, room: 0.4, by: SOFT_AT }), made('acid', 0.4, { name: 'It burns', at: 0.03, vary: 1, loud: 2, room: 0.3, by: SOFT_AT })), bus: 'dummies' },
    { ...cue('defib-roll', 'The cart of a Defibrillator rolls', { force: 0.8, distance: 4 }, made('cart-wheels', 0.42, { name: 'A wheel squeaks', vary: 1.6, room: 0.6, by: SOFT_AT })), bus: 'shot', gap: 0.2 },
    { ...cue('defib-charge', 'The machine of a Defibrillator charges', { force: 1, distance: 4 }, made('volts-rise', 0.55, { name: 'It whines higher and higher', vary: 0, room: 0.5, by: SOFT_AT })), bus: 'shot' },
    { ...cue('defib-shock', 'The shock jumps into metal', { force: 1, distance: 3 }, made('volts-hit', 0.95, { name: 'Electricity', vary: 0.5, loud: 1, room: 0.9, by: SOFT_AT }), take('steel', 0.4, { name: 'Metal rings', pitch: -7, at: 0.02, vary: 1.5, room: 0.8, by: SOFT_AT })), bus: 'shot' },
    { ...cue('defib-short', 'A bullet shorts the machine', { force: 1, distance: 4 }, made('volts-die', 0.95, { name: 'It dies', vary: 0.4, loud: 1, room: 0.9, by: SOFT_AT }), take('steel', 0.5, { name: 'Case', pitch: -5, vary: 1, room: 0.6, by: SOFT_AT })), bus: 'shot' },
    { ...cue('defib-hit', 'A bullet hits the machine or its cart', { force: 1, distance: 4 }, take('steel', 0.55, { name: 'Sheet metal', pitch: -2, vary: 2, loud: 1, room: 0.5, by: SOFT_AT })), bus: 'shot', gap: 0.03 },
    { ...cue('dig', 'It digs itself out of the ground', { force: 1, distance: 6 },
      ...[0, 0.55, 1.05, 1.6].map((at, i) => take('slip-dirt', 0.75, { name: 'Earth ' + (i + 1), at, pitch: -4 + i, room: 0.4, vary: 2, loud: 3, by: AWAY })), take('land-dirt', 0.6, { name: 'Lid of earth', pitch: -5, at: 0.02, room: 0.5, by: AWAY })), bus: 'dummies' },
    { ...cue('quake', 'A boss strikes the ground', { force: 1, distance: 4 },
      made('ground-hit', 1, { name: 'Ground', vary: 0.8, loud: 1, room: 1, by: BODY_AT }), take('fall-weight', 0.9, { name: 'Weight', pitch: -5, room: 0.8, by: BODY_AT }), take('debris', 0.5, { name: 'Bits of it', at: 0.08, pitch: -2, vary: 1.5, room: 0.6, by: SOFT_AT })), bus: 'shot' },
    { ...cue('power-off', 'The power goes out', {}, made('power-out', 0.7, { name: 'It runs down', vary: 0, room: 1.1 }), take('hammer', 0.5, { name: 'Breaker', pitch: -9, room: 1.2 })), bus: 'dummies' },
    { ...cue('siren', 'The alarm howls', { force: 1, distance: 5 }, made('siren-howl', 0.42, { name: 'Siren', vary: 0, room: 1.3, by: SOFT_AT })), bus: 'dummies' },
    { ...cue('lift-bell', 'The lift is here', { force: 1, distance: 6 }, made('lift-ding', 0.5, { name: 'Bell', vary: 0, room: 0.8, by: SOFT_AT })), bus: 'dummies' },
    { ...cue('lift-door', 'Doors of the lift', { distance: 3, way: ['open', 'close'] }, made('lift-slide', 0.6, { name: 'They slide', vary: 0.4, room: 0.5, by: BODY_AT }), take('polymer', 0.5, { name: 'They meet', pitch: -8, at: 1.08, room: 0.6, when: { way: 'close' }, by: BODY_AT })), bus: 'dummies' },
    { ...cue('toilet-door', 'The door of a portable toilet', { force: 1, distance: 2, way: ['open', 'close', 'shut'] }, take('carrier-front', 0.5, { name: 'Latch', pitch: -4, room: 0.3, when: { way: 'open' }, by: SOFT_AT }), made('cart-wheels', 0.26, { name: 'Hinges', at: 0.05, vary: 2, room: 0.4, when: { way: ['open', 'close'] }, by: SOFT_AT }), take('polymer', 0.75, { name: 'It hits the frame', pitch: -7, vary: 1, room: 0.5, when: { way: 'shut' }, by: BODY_AT }), take('fall-weight', 0.3, { name: 'The cabin shakes', at: 0.01, pitch: 3, vary: 1, room: 0.4, when: { way: 'shut' }, by: BODY_AT })), bus: 'dummies' },
    { ...cue('lift-start', 'The lift sets off', { force: 1, distance: 1 }, take('fall-weight', 0.6, { name: 'Jerk', pitch: -6, room: 0.5, by: SOFT_AT }), take('steel', 0.3, { name: 'Cables', pitch: -9, at: 0.1, room: 0.7, by: SOFT_AT })), bus: 'dummies' },
    { ...cue('lift-hum', 'The lift goes', { force: 1, distance: 1 }, made('lift-motor', 0.5, { name: 'Motor', vary: 0.2, by: SOFT_AT })), bus: 'dummies' },
    { ...cue('platform-motor', 'A lifting platform moves', { distance: 2, way: ['up', 'down'] }, made('platform-pump', 0.5, { name: 'Pump', vary: 0.2, room: 0.4, when: { way: 'up' }, by: BODY_AT }), made('platform-pump', 0.26, { name: 'Oil runs back', pitch: -7, vary: 0.2, room: 0.4, when: { way: 'down' }, by: BODY_AT })), bus: 'dummies' },
    { ...cue('platform-beep', 'A lifting platform warns', { distance: 2 }, made('platform-horn', 0.22, { name: 'Horn', vary: 0, room: 0.5, by: SOFT_AT })), bus: 'dummies' },
    { ...cue('platform-stop', 'A lifting platform stops', { force: 0.6, distance: 2 }, take('fall-weight', 0.4, { name: 'Weight', pitch: -3, room: 0.4, by: BODY_AT }), take('steel', 0.25, { name: 'Arms', pitch: -6, at: 0.03, room: 0.5, by: SOFT_AT })), bus: 'dummies' },
    { ...cue('player-hurt', 'The player is hit', { force: 0.7 },
      take('mat', 0.9, { name: 'Blow', pitch: -5, by: SOFT }), take('polymer', 0.4, { name: 'Plastic', pitch: -5, lp: 4000, by: SOFT }), take('gear', 0.3, { name: 'Jacket', by: SOFT })), bus: 'body' },
    { ...cue('box-comes', 'A box appears', { force: 0.7, distance: 8 }, take('polymer', 0.5, { name: 'Case', pitch: -5, room: 0.8, vary: 1, by: BODY_AT }), take('steel', 0.24, { name: 'Handle', at: 0.06, pitch: -4, room: 0.8, vary: 1, by: BODY_AT })), bus: 'dummies' },
    { ...cue('box-ammo', 'Rounds are taken', { force: 1 }, take('carrier-front', 0.36, { name: 'Latch', pitch: -3, room: 0.3 }), take('mag-knock', 0.42, { name: 'Magazines', at: 0.07, pitch: -2, vary: 1, room: 0.3 }), take('gear', 0.26, { name: 'Into the pouch', at: 0.16, vary: 1 }), made('combo-pluck', 0.2, { name: 'Note', at: 0.04, vary: 0, loud: 0.3, room: 0.4 })), bus: 'dummies' },
    { ...cue('box-aid', 'First aid is taken', { force: 1 }, take('polymer', 0.36, { name: 'Case', pitch: -2, room: 0.3, vary: 1 }), take('cloth-rub', 0.34, { name: 'Bandage', at: 0.08, vary: 1 }), made('win-small', 0.24, { name: 'Notes', at: 0.06, pitch: 3, vary: 0, loud: 0.3, room: 0.6 })), bus: 'dummies' },
    { ...cue('level-up', 'A new level', {}, made('win-small', 0.4, { name: 'Notes', pitch: 5, vary: 0, loud: 0.3, room: 0.6 }), made('focus-bell', 0.2, { name: 'Bell', at: 0.16, pitch: 7, vary: 0, loud: 0.3, room: 0.6 })), bus: 'dummies' },
    { ...cue('upgrade-offer', 'Upgrades to choose from', {}, ...[0, 0.06, 0.12].map((at, i) => made('combo-pluck', 0.34, { name: 'Card ' + (i + 1), at, pitch: [0, 4, 7][i], vary: 0, loud: 0.3, room: 0.4 })), take('polymer', 0.2, { name: 'Cards', pitch: 4, vary: 1 })), bus: 'dummies' },
    { ...cue('upgrade-taken', 'One of them is taken', { rarity: 1 }, take('carrier-front', 0.34, { name: 'It locks', pitch: -2, room: 0.4 }), made('win-good', 0.42, { name: 'Notes', at: 0.04, vary: 0, loud: 0.3, room: 0.7, by: [by('rarity', 'pitch', [0, -5], [2, 2])] }), made('crate-boom', 0.35, { name: 'Of an epic one', vary: 0.3, loud: 0.5, when: { rarity: 2 } })), bus: 'dummies' },
    // Upgrades, arena/powers.js
    { ...cue('shock', 'A shot jumps to another one', { force: 1, distance: 5 }, made('spark-jump', 0.42, { name: 'Electricity', vary: 2, loud: 1, room: 0.4, by: BODY_AT })), bus: 'dummies', gap: 0.06 },
    { ...cue('fire-catch', 'It burns', { force: 1, distance: 5 }, made('fire-whoosh', 0.5, { name: 'Flames', vary: 2, loud: 1, room: 0.4, by: BODY_AT })), bus: 'dummies', gap: 0.08 },
    { ...cue('blast', 'A shot explodes', { force: 1, distance: 5 }, made('burst-air', 1, { name: 'Push of air', vary: 1, loud: 1, room: 1, by: SOFT_AT }), take('fall-weight', 0.9, { name: 'Weight', pitch: -3, room: 0.8, by: SOFT_AT })), bus: 'shot' },
    { ...cue('vest-hit', 'The vest stops a blow', { force: 1 }, take('polymer', 0.8, { name: 'Plate', pitch: -5, room: 0.3 }), take('mat', 0.7, { name: 'Weight', pitch: -4, room: 0.3 })), bus: 'body' },
    { ...cue('film-heart', 'The film at the end: a heart', { force: 1 }, made('heart', 0.9, { name: 'Heart', vary: 0.1, loud: 1, room: 0.2, by: SOFT_AT })), bus: 'dummies' },
    { ...cue('film-hit', 'The film at the end: it happens', { force: 1 }, made('deep-boom', 0.9, { name: 'Boom', vary: 0.2, loud: 1, room: 1, by: SOFT_AT })), bus: 'dummies' },
    { ...cue('second-chance', 'The player gets up again', {}, made('focus-down', 0.6, { name: 'Down', vary: 0, loud: 0.3, room: 0.8 }), made('omen', 0.5, { name: 'Bell', at: 0.15, pitch: 5, vary: 0, loud: 0.5, room: 1 })), bus: 'dummies' },
    { ...cue('rebound', 'A jump off a wall loads the weapons', {}, take('mag-click', 0.6, { name: 'Magazine', room: 0.3 }), take('hammer', 0.4, { name: 'Steel', at: 0.08, pitch: 2, room: 0.3 })), bus: 'body' },
    cue('wave-start', 'A wave begins', { force: 1 }, made('omen', 0.75, { name: 'Bell', vary: 0, loud: 0.5, room: 1.4 }), take('howl', 0.42, { name: 'Far away', pitch: -5, at: 0.5, lp: 1800, room: 1.6, vary: 1.5 }))
  ]
};
