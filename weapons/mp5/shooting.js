// How the MP5 feels when it shoots (format in engine/3d/firearm.js). Metres, seconds, radians.
// A light round, a heavy bolt that opens late and a stock at the shoulder: it only shivers and stays on its target, which is what one buys it for. Tuned by eye
export const shooting = {
  // sight = the middle of the ring of its rear sight, the hood of the front one is 0.33 m further and fits into it. wrist = the shoulder. For work it is turned so that the cocking handle is seen
  pose: {
    butt: [0, -0.045, 0.456], blade: 0.5,
    sight: [0, 0.057, 0.1547], relief: 0.25, length: 0.225, hip: [0.115, -0.13, -0.5], turn: [0.035, 0.09, -0.05], wrist: [0, -0.035, 0.38],
    run: { at: [-0.08, 0, 0.03], turn: [-0.16, 0.55, 0.36] }, work: { at: [-0.06, 0.108, -0.07], turn: [0.27, 0.02, -0.32] }
  },
  muzzle: 'socket_muzzle', port: 'socket_eject',
  zero: 10, spread: 0.0009, loose: 0.012, bloom: 0.013, drag: 0.0018,
  bullet: { mass: 0.008, radius: 0.0045 },   // kg and m, says what it flies through
  body: { mass: 3, bullet: 0.008, powder: 0.00036, wrist: 0.33, hands: 0.1, high: 0.04, arms: 5 },   // kg and metres, for things on the muzzle
  finger: { slack: 360, press: 190 },
  fire: 0.8,
  case: { radius: 0.0049, length: 0.0192, mass: 0.0038, away: [4.6, 2.1, -1.4], spin: [12, 50, 12], vary: 0.24 },
  // It climbs slower than of the others and hardly goes to the sides, so a hand holds a long burst on a head
  climb: { up: 0.0098, side: -0.0005, chance: 0.0014, sway: 0.0022, keeps: 0.34, by: 7, back: 0.55, rest: 0.11, time: 0.2 },
  felt: {
    fire: { shake: [0.26, 0.34, 0.34], punch: 0.5, daze: 0.2, strain: 0.05 },
    'slide-rear': { shake: [0.09, -0.12, 0.14] },
    'slide-front': { shake: [0.06, -0.07, 0.08] },
    'slide-drop': { shake: [0.1, -0.24, 0.12] },
    'magazine-seat': { shake: [0.03, 0.14, 0.06] }
  },
  // The shoulder takes nearly all of it, the muzzle hardly rises between two shots
  recoil: {
    vary: 0.16,
    wrist: { hard: 900, damp: 58 }, arms: { hard: 520, damp: 36 }, head: { hard: 340, damp: 25 },
    kicks: {
      fire: { wrist: [1.9, -0.35, -0.7], arms: [0, 0.02, 0.72], head: [0.1, 0, 0], loose: { wrist: [0.35, 0.55, 0.9], arms: [0.05, 0.04, 0.08], head: [0.03, 0.05, 0.07] } },
      'slide-rear': { wrist: [0.8, -0.1, -0.3], arms: [0, 0, 0.32], head: [0.06, 0, 0.01], loose: { wrist: [0.2, 0.25, 0.4] } },
      'slide-front': { wrist: [-0.6, 0, 0.2], arms: [0, 0, -0.18], loose: { wrist: [0.12, 0.12, 0.2] } },
      'slide-grab': { wrist: [-0.5, 0.3, 0.4], arms: [0, -0.04, 0.03], loose: { wrist: [0.2, 0.2, 0.2] } },
      'slide-catch': { wrist: [0.5, 0.2, 0.6], arms: [0, 0.03, 0.04], loose: { wrist: [0.2, 0.2, 0.3] } },
      'slide-drop': { wrist: [-2.6, 0.4, 1.3], arms: [0, -0.3, -0.12], loose: { wrist: [0.4, 0.3, 0.5] } },   // the slap
      'magazine-release': { wrist: [0.4, 0.2, 0.5], arms: [0, 0.05, 0], loose: { wrist: [0.2, 0.2, 0.3] } },
      'magazine-seat': { wrist: [1.8, 0, 0.4], arms: [0, 0.18, 0], loose: { wrist: [0.2, 0.3, 0.3] } }
    }
  }
};
