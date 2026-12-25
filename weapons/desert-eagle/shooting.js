// How the Desert Eagle feels when it shoots (format in engine/3d/firearm.js). Metres, seconds, radians.
// Two kilograms of steel and a very strong round: it climbs about twice as high as the Glock, pushes the arms back and comes home slowly. Tuned by eye
export const shooting = {
  // sight = the top of the rear notch
  pose: { sight: [0, 0.0167, 0.0578], relief: 0.42, length: 0.18, hip: [0.085, -0.1, -0.43], turn: [0.03, 0.07, 0], wrist: [0, -0.052, 0.1] },
  muzzle: 'socket_muzzle', port: 'socket_eject',
  zero: 10, spread: 0.0006, loose: 0.014, bloom: 0.02, drag: 0.0024,
  bullet: { mass: 0.0194, radius: 0.0064 },   // kg and m, says what it flies through
  finger: { slack: 380, press: 150 },
  fire: 1.9,
  case: { radius: 0.006, length: 0.0277, mass: 0.011, away: [2.2, 3.1, 1.3], spin: [22, -30, 8], vary: 0.26 },
  // The aim itself goes up with every shot and most of it comes back, quick shots add up
  climb: { up: 0.031, side: -0.002, chance: 0.005, sway: 0, keeps: 0.9, by: 5, back: 0.7, rest: 0.15, time: 0.26 },
  // On the whole screen: one heavy blow, the slide is felt as well
  felt: {
    fire: { shake: [0.5, 1, 0.6], punch: 1.1, daze: 0.9, strain: 0.34 },
    'slide-rear': { shake: [0.24, -0.4, 0.36] },
    'slide-front': { shake: [0.12, -0.24, 0.18] },
    'magazine-seat': { shake: [0.04, 0.18, 0.08] }
  },
  recoil: {
    vary: 0.13,
    wrist: { hard: 520, damp: 54 }, arms: { hard: 210, damp: 22 }, head: { hard: 300, damp: 24 },
    kicks: {
      fire: { wrist: [15.5, -0.6, -1.4], arms: [0, 0.22, 1.35], head: [0.42, 0, 0], loose: { wrist: [1.4, 1.5, 1.8], arms: [0.08, 0.06, 0.14], head: [0.06, 0.12, 0.18] } },
      'slide-rear': { wrist: [3.8, 0, -0.6], arms: [0, 0.12, 0.5], head: [0.2, 0, 0.04], loose: { wrist: [0.6, 0.8, 1], arms: [0.04, 0.03, 0.06] } },
      'slide-front': { wrist: [-3.4, 0, 0.3], arms: [0, -0.06, -0.26], loose: { wrist: [0.4, 0.3, 0.5] } },
      'slide-catch': { wrist: [-1.1, 0, 0.3], arms: [0, 0, -0.08] },
      'magazine-release': { wrist: [0.5, 0.4, 1.3], arms: [0, 0.05, 0], loose: { wrist: [0.2, 0.2, 0.3] } },
      'magazine-start': { wrist: [0.9, -0.5, -0.8], arms: [0, 0.04, 0], loose: { wrist: [0.3, 0.3, 0.4] } },
      'slide-grab': { wrist: [-0.6, 0.3, 0.5], arms: [0, -0.04, 0.03], loose: { wrist: [0.2, 0.2, 0.2] } },
      'magazine-seat': { wrist: [2.2, 0, 0.5], arms: [0, 0.2, 0], loose: { wrist: [0.2, 0.4, 0.4] } }
    }
  }
};
