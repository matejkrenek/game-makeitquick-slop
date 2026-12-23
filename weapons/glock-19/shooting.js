// How the Glock 19 feels when it shoots, as data for createFirearm of the engine (format in engine/3d/firearm.js). Metres, seconds, radians.
// Speeds of the kicks are tuned by eye: the muzzle rises by about 5 degrees and is back in a third of a second
export const shooting = {
  pose: { sight: [0, 0.0153, 0.0663], relief: 0.4, length: 0.17, hip: [0.085, -0.095, -0.42], turn: [0.03, 0.07, 0], wrist: [0, -0.05, 0.1] },
  muzzle: 'socket_muzzle', port: 'socket_eject',
  zero: 10, spread: 0.0004, drag: 0.0029,
  finger: { slack: 420, press: 170 },
  fire: 1,
  case: { radius: 0.0049, length: 0.0191, mass: 0.004, away: [2.7, 1.9, 0.7], spin: [14, -46, 9], vary: 0.28 },
  recoil: {
    vary: 0.14,
    wrist: { hard: 430, damp: 23 }, arms: { hard: 270, damp: 21 }, head: { hard: 340, damp: 25 },
    kicks: {
      fire: { wrist: [1.9, -0.12, -0.25], arms: [0, 0.05, 0.42], head: [0.13, 0, 0], loose: { wrist: [0.25, 0.42, 0.5], arms: [0.05, 0.03, 0.05], head: [0.03, 0.06, 0.09] } },
      'slide-rear': { wrist: [2, 0, -0.2], arms: [0, 0.07, 0.36], head: [0.12, 0, 0.03], loose: { wrist: [0.2, 0.3, 0.4], arms: [0.03, 0.02, 0.04] } },
      'slide-front': { wrist: [-0.8, 0, 0.1], arms: [0, -0.03, -0.12], loose: { wrist: [0.1, 0.1, 0.2] } },
      'slide-catch': { wrist: [-0.35, 0, 0.1], arms: [0, 0, -0.05] },
      'magazine-seat': { wrist: [0.5, 0, 0.1], arms: [0, 0.09, 0], loose: { wrist: [0.1, 0.2, 0.2] } }
    }
  }
};
