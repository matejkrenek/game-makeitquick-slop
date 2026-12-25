// How the MAC-10 feels when it shoots, as data for createFirearm of the engine (format in engine/3d/firearm.js). Metres, seconds, radians.
// It has no stock and shoots eighteen times a second, so one shot is only a shove and a burst climbs away to the right. The heavy bolt is felt more than the round: it slams forward before the shot and back after it. Tuned by eye
export const shooting = {
  // sight = the hole of its rear sight, the front one is 0.216 m further
  pose: { sight: [0, 0.041, 0.116], relief: 0.36, length: 0.17, hip: [0.09, -0.09, -0.47], turn: [0.03, 0.08, -0.02], wrist: [0, -0.06, 0.075] },
  muzzle: 'socket_muzzle', port: 'socket_eject',
  zero: 10, spread: 0.0024, loose: 0.017, bloom: 0.026, drag: 0.0021,
  body: { mass: 3.3, bullet: 0.0149, powder: 0.00036, wrist: 0.11, hands: 0.03, high: 0.05, arms: 2 },   // kg and metres, for things on the muzzle
  finger: { slack: 260, press: 160 },
  fire: 1.15,
  case: { radius: 0.0061, length: 0.0228, mass: 0.0057, away: [3.4, 2.3, 0.2], spin: [14, -44, 10], vary: 0.34 },
  // Without a stock it runs away upwards. Short bursts
  climb: { up: 0.0088, side: -0.0011, chance: 0.003, sway: 0.0036, keeps: 0.4, by: 9, back: 0.5, rest: 0.12, time: 0.2 },
  // On the whole screen: shots come almost twice as fast as from the AK, so each of them is a little one
  felt: {
    fire: { shake: [0.4, 0.62, 0.5], punch: 0.7, daze: 0.3, strain: 0.075 },
    'slide-rear': { shake: [0.14, -0.2, 0.2] },
    'slide-front': { shake: [0.1, -0.12, 0.14] },
    'sear-catch': { shake: [0.03, 0.05, 0.05] },
    'magazine-seat': { shake: [0.04, 0.18, 0.07] }
  },
  // It shakes in the hands and creeps up and to the right, and it never goes the same way twice
  recoil: {
    vary: 0.24,
    wrist: { hard: 640, damp: 44 }, arms: { hard: 330, damp: 27 }, head: { hard: 330, damp: 24 },
    kicks: {
      fire: { wrist: [4.1, -0.9, -1.2], arms: [0, 0.08, 0.72], head: [0.2, 0, 0], loose: { wrist: [1.1, 1.7, 2.2], arms: [0.09, 0.07, 0.13], head: [0.05, 0.12, 0.13] } },
      'slide-rear': { wrist: [1.5, -0.2, -0.5], arms: [0, 0.03, 0.3], head: [0.08, 0, 0.02], loose: { wrist: [0.4, 0.6, 0.9] } },
      'slide-front': { wrist: [-1.6, 0, 0.3], arms: [0, -0.02, -0.26], loose: { wrist: [0.3, 0.3, 0.5] } },
      'sear-catch': { wrist: [0.6, 0, 0.2], arms: [0, 0, 0.08], loose: { wrist: [0.2, 0.2, 0.2] } },
      'slide-grab': { wrist: [-0.7, 0.3, 0.4], arms: [0, -0.05, 0.03], loose: { wrist: [0.2, 0.2, 0.2] } },
      'magazine-release': { wrist: [0.6, 0.3, 0.8], arms: [0, 0.06, 0], loose: { wrist: [0.2, 0.2, 0.3] } },
      'magazine-start': { wrist: [0.9, -0.4, -0.6], arms: [0, 0.05, 0], loose: { wrist: [0.3, 0.3, 0.4] } },
      'magazine-seat': { wrist: [2.4, 0, 0.5], arms: [0, 0.24, 0], loose: { wrist: [0.3, 0.4, 0.4] } }
    }
  }
};
