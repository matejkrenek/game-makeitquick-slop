// How the AK-47 feels when it shoots (format in engine/3d/firearm.js). Metres, seconds, radians.
// It is held at the shoulder, so it is pushed back more than it turns, up and to the right. Tuned by eye
export const shooting = {
  // sight = the top of its rear notch, wrist = the shoulder, it turns around it. A long thing goes down in a hurry and only a little up for work
  pose: {
    sight: [0, 0.0457, -0.021], relief: 0.3, length: 0.42, hip: [0.085, -0.135, -0.24], turn: [0.02, 0.05, 0], wrist: [0, -0.04, 0.36],
    run: { at: [-0.03, -0.02, 0.02], turn: [-0.3, 0.55, 0.15] }, work: { at: [-0.03, 0.045, 0.02], turn: [0.2, 0.1, -0.3] }
  },
  muzzle: 'socket_muzzle', port: 'socket_eject',
  zero: 10, spread: 0.0007, drag: 0.0012,
  finger: { slack: 420, press: 200 },
  fire: 1.35,
  case: { radius: 0.0057, length: 0.0386, mass: 0.007, away: [5.2, 1.7, -2.6], spin: [10, 58, 14], vary: 0.22 },
  recoil: {
    vary: 0.16,
    wrist: { hard: 900, damp: 52 }, arms: { hard: 520, damp: 36 }, head: { hard: 340, damp: 25 },
    kicks: {
      fire: { wrist: [1.7, -0.5, -0.5], arms: [0, 0, 0.85], head: [0.2, 0, 0], loose: { wrist: [0.3, 0.5, 0.6], arms: [0.04, 0.04, 0.08], head: [0.03, 0.07, 0.1] } },
      'slide-rear': { wrist: [0.7, -0.1, -0.3], arms: [0, 0, 0.45], head: [0.14, 0, 0.03], loose: { wrist: [0.15, 0.2, 0.4] } },
      'slide-front': { wrist: [-0.8, 0, 0.2], arms: [0, 0, -0.3], loose: { wrist: [0.15, 0.15, 0.3] } },
      'magazine-seat': { wrist: [0.4, 0, 0.2], arms: [0, 0.1, 0], loose: { wrist: [0.1, 0.1, 0.2] } }
    }
  }
};
