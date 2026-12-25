// How the Colt 1911 feels when it shoots, as data for createFirearm of the engine (format in engine/3d/firearm.js). Metres, seconds, radians.
// The bullet is heavy and slow: the push is longer and rolls the hand more than the snap of the Glock. Tuned by eye
export const shooting = {
  pose: { sight: [0, 0.0148, 0.0455], relief: 0.42, length: 0.19, hip: [0.085, -0.095, -0.42], turn: [0.03, 0.07, 0], wrist: [0, -0.05, 0.1] },
  muzzle: 'socket_muzzle', port: 'socket_eject',
  zero: 10, spread: 0.0005, loose: 0.0105, bloom: 0.012, drag: 0.0021,
  body: { mass: 1.25, bullet: 0.0149, powder: 0.00036, wrist: 0.115, hands: 0.02, high: 0.045, arms: 2 },   // kg and metres, for things on the muzzle
  finger: { slack: 140, press: 55 },
  fire: 1.1,
  case: { radius: 0.0061, length: 0.0228, mass: 0.0057, away: [2.4, 2.1, 0.6], spin: [12, -38, 8], vary: 0.28 },
  // The aim itself goes up with every shot and most of it comes back, quick shots add up
  climb: { up: 0.0135, side: -0.0012, chance: 0.0026, sway: 0, keeps: 0.85, by: 6, back: 0.72, rest: 0.12, time: 0.19 },
  // On the whole screen: a heavier and slower knock than from the Glock
  felt: {
    fire: { shake: [0.54, 1.1, 0.6], punch: 1.2, daze: 0.65, strain: 0.24 },
    'slide-rear': { shake: [0.16, -0.26, 0.24] },
    'slide-front': { shake: [0.08, -0.15, 0.12] },
    'magazine-seat': { shake: [0.03, 0.16, 0.06] }
  },
  recoil: {
    vary: 0.14,
    wrist: { hard: 560, damp: 52 }, arms: { hard: 235, damp: 22 }, head: { hard: 320, damp: 25 },
    kicks: {
      fire: { wrist: [9.2, -0.4, -0.9], arms: [0, 0.14, 0.92], head: [0.2, 0, 0], loose: { wrist: [0.9, 1, 1.2], arms: [0.05, 0.04, 0.09], head: [0.03, 0.06, 0.09] } },
      'slide-rear': { wrist: [3, 0, -0.5], arms: [0, 0.1, 0.4], head: [0.14, 0, 0.03], loose: { wrist: [0.4, 0.6, 0.8], arms: [0.03, 0.02, 0.04] } },
      'slide-front': { wrist: [-3, 0, 0.2], arms: [0, -0.05, -0.2], loose: { wrist: [0.3, 0.2, 0.4] } },
      'slide-catch': { wrist: [-0.8, 0, 0.2], arms: [0, 0, -0.06] },
      'magazine-release': { wrist: [0.5, 0.4, 1.3], arms: [0, 0.05, 0], loose: { wrist: [0.2, 0.2, 0.3] } },
      'magazine-start': { wrist: [0.9, -0.5, -0.8], arms: [0, 0.04, 0], loose: { wrist: [0.3, 0.3, 0.4] } },
      'slide-grab': { wrist: [-0.6, 0.3, 0.5], arms: [0, -0.04, 0.03], loose: { wrist: [0.2, 0.2, 0.2] } },
      'magazine-seat': { wrist: [2.2, 0, 0.5], arms: [0, 0.2, 0], loose: { wrist: [0.2, 0.4, 0.4] } }
    }
  }
};
