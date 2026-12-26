// How the pump shotgun feels when it shoots (format in engine/3d/firearm.js). Metres, seconds, radians. One hard blow into the shoulder, then the hand pumps. Tuned by eye
export const shooting = {
  // sight = over the flat top of the receiver to the bead, wrist = the shoulder, it turns around it. The butt is in the shoulder also at the hip, the elbows hang down. For work it is raised and rolled, so that the port for shells below is seen
  pose: {
    butt: [0, -0.12, 0.51], blade: 0.7,
    sight: [0, 0.0188, 0], relief: 0.42, length: 0.44, hip: [0.15, -0.125, -0.45], turn: [0.02, 0.09, -0.04], wrist: [0, -0.04, 0.4],
    run: { at: [-0.1, 0, 0.04], turn: [-0.16, 0.57, 0.37] }, work: { at: [-0.05, 0.1, 0.03], turn: [0.3, 0.2, -1] }
  },
  muzzle: 'socket_muzzle', port: 'socket_eject',
  zero: 12, spread: 0.002, loose: 0.009, drag: 0.006,
  bullet: { mass: 0.0035, radius: 0.0042 },   // kg and m, says what it flies through
  // Nine balls, 36 cm to each side at 9 m: wider than a real open barrel, so that it is felt indoors. The holes are drawn larger too
  pellets: { count: 9, radius: 0.0042, spread: 0.04, mark: 0.011 },
  body: { mass: 3.6, bullet: 0.0315, powder: 0.0024, wrist: 0.35, hands: 0.1, high: 0.04, arms: 5 },   // kg and metres, for things on the muzzle
  finger: { slack: 420, press: 200 },
  fire: 1.9,
  case: { radius: 0.0103, length: 0.0688, mass: 0.011, away: [3.4, 1.5, 0.7], spin: [6, 30, 9], vary: 0.25 },
  // The aim itself goes up with every shot and most of it comes back, quick shots add up
  climb: { up: 0.034, side: -0.003, chance: 0.005, sway: 0, keeps: 1, by: 5, back: 0.7, rest: 0.16, time: 0.28 },
  felt: {
    fire: { shake: [1.15, 0.9, 0.9], punch: 1.7, daze: 0.75, strain: 0.34, ring: 0 },   // a low blast makes the ears dull, it does not ring
    'slide-rear': { shake: [0.1, -0.22, 0.2] },
    'slide-front': { shake: [0.12, 0.2, -0.16] }
  },
  recoil: {
    vary: 0.14,
    wrist: { hard: 420, damp: 47 }, arms: { hard: 420, damp: 36 }, head: { hard: 260, damp: 25 },
    kicks: {
      fire: { wrist: [9.8, -1.1, -2.6], arms: [0, 0.18, 3.3], head: [0.85, 0, 0.05], loose: { wrist: [0.8, 1.6, 2], arms: [0.1, 0.06, 0.2], head: [0.08, 0.16, 0.2] } },
      'slide-rear': { wrist: [1.5, 0.3, 0.9], arms: [0, -0.06, 0.6], head: [0.1, 0, 0.05], loose: { wrist: [0.4, 0.5, 0.7] } },
      'slide-front': { wrist: [-1.7, -0.2, -0.7], arms: [0, 0.04, -0.6], head: [-0.06, 0, 0], loose: { wrist: [0.3, 0.4, 0.5] } },
      'round-in': { wrist: [0.5, 0.1, 0.3], arms: [0, 0.12, -0.1], loose: { wrist: [0.15, 0.15, 0.3] } }
    }
  }
};
