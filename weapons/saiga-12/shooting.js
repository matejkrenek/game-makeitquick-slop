// How the Saiga-12 feels when it shoots (format in engine/3d/firearm.js). Metres, seconds, radians.
// It is held as the AK-47 and throws the pellets of the pump shotgun, but the next shell is there at once: each shot kicks a little less than that of the pump and quick ones add up. Tuned by eye
export const shooting = {
  // sight = the top of its rear notch, wrist = the shoulder, it turns around it. For work the magazine is turned to the left, where it is seen
  pose: {
    butt: [0, -0.07, 0.458], blade: 0.5,
    sight: [0, 0.0457, -0.021], relief: 0.4, length: 0.43, hip: [0.135, -0.125, -0.6], turn: [0.04, 0.1, -0.07], wrist: [0, -0.04, 0.36],
    run: { at: [-0.1, 0, 0.04], turn: [-0.16, 0.57, 0.37] }, work: { at: [-0.07, 0.08, 0.07], turn: [0.26, 0.15, -0.48] }
  },
  muzzle: 'socket_muzzle', port: 'socket_eject',
  zero: 12, spread: 0.002, loose: 0.012, bloom: 0.016, drag: 0.006,
  bullet: { mass: 0.0035, radius: 0.0042 },   // kg and m, says what it flies through
  body: { mass: 3.9, bullet: 0.0315, powder: 0.0024, wrist: 0.33, hands: 0.1, high: 0.04, arms: 5 },   // kg and metres, for things on the muzzle
  // The same nine balls as from the pump, a little more apart
  pellets: { count: 9, radius: 0.0042, spread: 0.044, mark: 0.011 },
  finger: { slack: 420, press: 200 },
  fire: 1.8,
  case: { radius: 0.0103, length: 0.0688, mass: 0.011, away: [4.6, 1.6, -1.2], spin: [8, 36, 11], vary: 0.25 },
  // Quick shots climb one over another, a short rest between them brings the aim back
  climb: { up: 0.03, side: -0.004, chance: 0.006, sway: 0, keeps: 0.85, by: 5, back: 0.6, rest: 0.15, time: 0.28 },
  felt: {
    fire: { shake: [1.05, 0.9, 0.85], punch: 1.55, daze: 0.65, strain: 0.26, ring: 0 },   // a low blast makes the ears dull, it does not ring
    'slide-rear': { shake: [0.3, -0.4, 0.4] },
    'slide-front': { shake: [0.18, -0.2, 0.22] },
    'magazine-seat': { shake: [0.03, 0.16, 0.07] }
  },
  recoil: {
    vary: 0.15,
    wrist: { hard: 560, damp: 52 }, arms: { hard: 460, damp: 37 }, head: { hard: 290, damp: 25 },
    kicks: {
      fire: { wrist: [8.4, -1.3, -2.4], arms: [0, 0.14, 2.8], head: [0.7, 0, 0.04], loose: { wrist: [0.8, 1.6, 2], arms: [0.1, 0.06, 0.2], head: [0.08, 0.15, 0.18] } },
      'slide-rear': { wrist: [2, -0.3, -0.8], arms: [0, 0, 0.75], head: [0.2, 0, 0.03], loose: { wrist: [0.4, 0.5, 0.8] } },
      'slide-front': { wrist: [-1.4, 0, 0.5], arms: [0, 0, -0.4], loose: { wrist: [0.2, 0.2, 0.4] } },
      'magazine-seat': { wrist: [1.1, 0, 0.5], arms: [0, 0.12, 0], loose: { wrist: [0.1, 0.1, 0.2] } }
    }
  }
};
