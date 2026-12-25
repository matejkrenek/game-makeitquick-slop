// How the Dragunov SVD feels when it shoots (format in engine/3d/firearm.js). Metres, seconds, radians.
// Weaker than the SSG 10 and far quicker: the next shot is ready at once, but the sights need half a second to come back. Tuned by eye
export const shooting = {
  // sight = the middle of the rear lens of the scope, wrist = the shoulder, it turns around it. For work the magazine is turned to the left, where it is seen
  pose: {
    butt: [0, -0.056, 0.479], blade: 0.5,
    sight: [0, 0.06, 0.2615], relief: 0.07, length: 0.622, hip: [0.17, -0.18, -0.68], turn: [0.03, 0.08, -0.04], wrist: [0, -0.04, 0.46], heavy: 1.3, steady: 0.8,
    scope: { zooms: [4], reticle: 'chevrons' },
    run: { at: [-0.12, 0.01, 0.06], turn: [-0.16, 0.57, 0.37] }, work: { at: [-0.06, 0.06, 0.03], turn: [0.2, 0.14, -0.36] }
  },
  muzzle: 'socket_muzzle', port: 'socket_eject',
  // It is exact only through the scope, from the hip a little better than a bolt action rifle
  zero: 30, spread: 0.0004, loose: 0.022, bloom: 0.012, drag: 0.0008,
  bullet: { mass: 0.0096, radius: 0.0039 },   // kg and m, says what it flies through
  finger: { slack: 380, press: 150 },
  fire: 1.7,
  case: { radius: 0.0058, length: 0.0486, mass: 0.011, away: [4.6, 2, -1.8], spin: [8, 46, 12], vary: 0.22 },
  // The aim itself goes up with every shot and most of it comes back, quick shots add up
  climb: { up: 0.02, side: -0.0025, chance: 0.004, sway: 0.002, keeps: 0.8, by: 5, back: 0.6, rest: 0.16, time: 0.28 },
  felt: {
    fire: { shake: [0.95, 0.9, 0.8], punch: 1.35, daze: 0.5, strain: 0.26, ring: 0.3 },
    'slide-rear': { shake: [0.24, -0.34, 0.32] },
    'slide-front': { shake: [0.16, -0.18, 0.18] },
    'magazine-seat': { shake: [0.03, 0.15, 0.06] }
  },
  // Up and to the right, then the heavy carrier pushes once more
  recoil: {
    vary: 0.15,
    wrist: { hard: 330, damp: 34 }, arms: { hard: 380, damp: 34 }, head: { hard: 230, damp: 24 },
    kicks: {
      fire: { wrist: [3.9, -0.7, -1.4], arms: [0, 0.09, 2.3], head: [0.55, 0, 0.03], loose: { wrist: [0.4, 0.9, 1], arms: [0.08, 0.05, 0.18], head: [0.06, 0.12, 0.16] } },
      'slide-rear': { wrist: [1.2, -0.2, -0.5], arms: [0, 0, 0.55], head: [0.1, 0, 0.02], loose: { wrist: [0.3, 0.4, 0.6] } },
      'slide-front': { wrist: [-0.9, 0, 0.35], arms: [0, 0, -0.3], loose: { wrist: [0.2, 0.2, 0.4] } },
      'magazine-seat': { wrist: [1, 0, 0.4], arms: [0, 0.1, 0], loose: { wrist: [0.1, 0.1, 0.2] } }
    }
  }
};
