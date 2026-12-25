// How the Glock 19 feels when it shoots, as data for createFirearm of the engine (format in engine/3d/firearm.js). Metres, seconds, radians.
// Speeds of the kicks are tuned by eye: the muzzle rises by about 7 degrees in 35 ms and is back in a third of a second
export const shooting = {
  pose: { sight: [0, 0.0153, 0.0663], relief: 0.4, length: 0.17, hip: [0.085, -0.095, -0.42], turn: [0.03, 0.07, 0], wrist: [0, -0.05, 0.1] },
  muzzle: 'socket_muzzle', port: 'socket_eject',
  zero: 10, spread: 0.0004, loose: 0.0095, bloom: 0.011, drag: 0.0029,
  body: { mass: 0.86, bullet: 0.008, powder: 0.00036, wrist: 0.11, hands: 0.02, high: 0.045, arms: 2 },   // kg and metres, for things on the muzzle: 3d/muzzle-device.js of the engine
  finger: { slack: 420, press: 170 },
  fire: 1,
  case: { radius: 0.0049, length: 0.0191, mass: 0.004, away: [2.7, 1.9, 0.7], spin: [14, -46, 9], vary: 0.28 },
  // The aim itself goes up with every shot and most of it comes back, quick shots add up
  climb: { up: 0.0105, side: -0.0008, chance: 0.0022, sway: 0, keeps: 0.8, by: 6, back: 0.75, rest: 0.1, time: 0.16 },
  // On the whole screen: a sharp knock, a second smaller one from the slide. Tuned by eye
  felt: {
    fire: { shake: [0.42, 0.86, 0.5], punch: 1, daze: 0.55, strain: 0.2 },
    'slide-rear': { shake: [0.12, -0.2, 0.2] },
    'slide-front': { shake: [0.06, -0.12, 0.1] },
    'magazine-seat': { shake: [0.03, 0.14, 0.06] }
  },
  // After slow motion footage of a Glock: the muzzle climbs at once with the bullet and is well up before the slide reaches the back,
  // the slide closing nods it down, and the wrists bring it home slowly without swinging under the sights
  recoil: {
    vary: 0.14,
    wrist: { hard: 700, damp: 62 }, arms: { hard: 270, damp: 24 }, head: { hard: 340, damp: 25 },
    kicks: {
      fire: { wrist: [8.4, -0.3, -0.6], arms: [0, 0.1, 0.72], head: [0.17, 0, 0], loose: { wrist: [0.8, 0.9, 1.1], arms: [0.05, 0.04, 0.08], head: [0.03, 0.06, 0.09] } },
      'slide-rear': { wrist: [2.4, 0, -0.4], arms: [0, 0.08, 0.3], head: [0.12, 0, 0.03], loose: { wrist: [0.4, 0.6, 0.8], arms: [0.03, 0.02, 0.04] } },
      'slide-front': { wrist: [-2.6, 0, 0.2], arms: [0, -0.04, -0.16], loose: { wrist: [0.3, 0.2, 0.4] } },
      'slide-catch': { wrist: [-0.7, 0, 0.2], arms: [0, 0, -0.05] },
      'magazine-release': { wrist: [0.5, 0.4, 1.3], arms: [0, 0.05, 0], loose: { wrist: [0.2, 0.2, 0.3] } },
      'magazine-start': { wrist: [0.9, -0.5, -0.8], arms: [0, 0.04, 0], loose: { wrist: [0.3, 0.3, 0.4] } },
      'slide-grab': { wrist: [-0.6, 0.3, 0.5], arms: [0, -0.04, 0.03], loose: { wrist: [0.2, 0.2, 0.2] } },
      'magazine-seat': { wrist: [2.2, 0, 0.5], arms: [0, 0.2, 0], loose: { wrist: [0.2, 0.4, 0.4] } }
    }
  }
};
