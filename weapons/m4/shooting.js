// How the M4 feels when it shoots (format in engine/3d/firearm.js). Metres, seconds, radians.
// Next to the AK-47 it is quicker, steadier and more exact, but every hit is weaker (arena/waves.js). The kick goes straight back, because the stock lies in one line with the barrel. Tuned by eye
export const shooting = {
  // sight = the middle of its rear ring, wrist = the shoulder, it turns around it. For work the magazine is turned to the left, where it is seen
  pose: {
    butt: [0, -0.045, 0.437], blade: 0.5,
    sight: [0, 0.066, 0.16], relief: 0.13, length: 0.4, hip: [0.135, -0.135, -0.56], turn: [0.04, 0.1, -0.07], wrist: [0, -0.03, 0.36],
    run: { at: [-0.1, 0, 0.04], turn: [-0.16, 0.57, 0.37] }, work: { at: [-0.05, 0.11, -0.05], turn: [0.3, 0.12, -0.66] }
  },
  muzzle: 'socket_muzzle', port: 'socket_eject',
  zero: 15, spread: 0.00045, loose: 0.0145, bloom: 0.014, drag: 0.0013,
  bullet: { mass: 0.004, radius: 0.0028 },   // kg and m, says what it flies through
  body: { mass: 3.4, bullet: 0.004, powder: 0.0017, wrist: 0.33, hands: 0.1, high: 0.045, arms: 5 },   // kg and metres, for things on the muzzle
  finger: { slack: 400, press: 190 },
  fire: 1.15,
  case: { radius: 0.0048, length: 0.0447, mass: 0.006, away: [4.4, 1.5, 0.8], spin: [10, 58, 14], vary: 0.22 },
  // The aim climbs less than that of the AK-47 and goes less aside, so a burst stays on a zombie far away
  climb: { up: 0.0078, side: 0.0008, chance: 0.0016, sway: 0.0028, keeps: 0.36, by: 8, back: 0.55, rest: 0.12, time: 0.22 },
  felt: {
    fire: { shake: [0.45, 0.55, 0.5], punch: 0.8, daze: 0.4, strain: 0.09 },
    'slide-rear': { shake: [0.16, -0.24, 0.24] },
    'slide-front': { shake: [0.12, -0.14, 0.15] },
    'magazine-seat': { shake: [0.03, 0.12, 0.05] }
  },
  recoil: {
    vary: 0.16,
    wrist: { hard: 950, damp: 64 }, arms: { hard: 560, damp: 40 }, head: { hard: 360, damp: 26 },
    kicks: {
      fire: { wrist: [2.9, -0.5, -0.9], arms: [0, 0.03, 1.25], head: [0.2, 0, 0], loose: { wrist: [0.5, 0.8, 1.2], arms: [0.06, 0.04, 0.12], head: [0.04, 0.07, 0.1] } },
      'slide-rear': { wrist: [1.0, -0.15, -0.4], arms: [0, 0, 0.45], head: [0.1, 0, 0.02], loose: { wrist: [0.25, 0.35, 0.5] } },
      'slide-front': { wrist: [-0.8, 0, 0.25], arms: [0, 0, -0.28], loose: { wrist: [0.15, 0.15, 0.3] } },
      'slide-catch': { wrist: [0.4, 0, -0.2], arms: [0, 0, 0.2] },
      'magazine-seat': { wrist: [0.9, 0, 0.35], arms: [0, 0.1, 0], loose: { wrist: [0.1, 0.1, 0.2] } }
    }
  }
};
