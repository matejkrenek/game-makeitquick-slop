// How the R8 revolver feels when it shoots (format in engine/3d/firearm.js). Metres, seconds, radians.
// Nothing slides back and forth, so all of the magnum comes at once: one sharp blow that turns the muzzle up around the high grip, then quiet. Tuned by eye
export const shooting = {
  // sight = the top of the rear notch
  pose: { sight: [0, 0.01705, 0.0098], relief: 0.42, length: 0.17, hip: [0.085, -0.1, -0.43], turn: [0.03, 0.07, 0], wrist: [0, -0.07, 0.075] },
  muzzle: 'socket_muzzle', port: 'socket_eject',
  zero: 10, spread: 0.0004, loose: 0.0125, bloom: 0.018, drag: 0.0022,
  bullet: { mass: 0.0102, radius: 0.0045 },   // kg and m, says what it flies through
  finger: { slack: 150, press: 150 },   // the whole long way without a stop, about a tenth of a second
  fire: 1.7,
  // Straight back out of the cylinder, which looks down
  case: { radius: 0.0049, length: 0.0286, mass: 0.007, away: [-0.1, 0, 1.7], spin: [9, 3, 9], vary: 0.3 },
  // The aim itself goes up with every shot and most of it comes back, quick shots add up
  climb: { up: 0.03, side: -0.002, chance: 0.0045, sway: 0, keeps: 0.9, by: 5, back: 0.72, rest: 0.15, time: 0.24 },
  felt: {
    fire: { shake: [0.5, 1.05, 0.66], punch: 1.15, daze: 0.85, strain: 0.31 },
    'cylinder-open': { shake: [0.05, 0.03, 0.08] },
    'rounds-out': { shake: [0.03, 0.12, 0.05] },
    'cylinder-shut': { shake: [0.09, 0.05, 0.12] }
  },
  recoil: {
    vary: 0.13,
    wrist: { hard: 540, damp: 50 }, arms: { hard: 215, damp: 22 }, head: { hard: 300, damp: 24 },
    kicks: {
      fire: { wrist: [16.8, -0.7, -1.5], arms: [0, 0.24, 1.4], head: [0.42, 0, 0], loose: { wrist: [1.4, 1.4, 1.8], arms: [0.08, 0.06, 0.14], head: [0.06, 0.12, 0.18] } },
      'dry-fire': { wrist: [-0.5, 0, 0.15], arms: [0, 0, -0.03], loose: { wrist: [0.2, 0.2, 0.2] } },
      'cylinder-open': { wrist: [0.3, 1.1, 1.5], arms: [-0.06, 0, 0], loose: { wrist: [0.2, 0.3, 0.4] } },
      'rod-end': { wrist: [-1.6, 0.3, 0.4], arms: [0, -0.05, 0.12], loose: { wrist: [0.4, 0.3, 0.3] } },
      'loader-seat': { wrist: [0.5, -0.5, -0.2], arms: [0, 0, -0.07], loose: { wrist: [0.2, 0.2, 0.2] } },
      'cylinder-shut': { wrist: [0.3, -1.8, -2.1], arms: [0.1, 0, 0], loose: { wrist: [0.3, 0.4, 0.4] } },
      'hammer-cock': { wrist: [0.7, 0.2, 0.3], loose: { wrist: [0.2, 0.2, 0.2] } }
    }
  }
};
