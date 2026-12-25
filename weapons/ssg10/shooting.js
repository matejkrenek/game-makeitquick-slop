// How the SSG 10 feels when it shoots (format in engine/3d/firearm.js). Metres, seconds, radians. One long blow into the shoulder, then the hand works the bolt. Tuned by eye
export const shooting = {
  // sight = the middle of the rear lens of the scope, wrist = the shoulder, it turns around it. For work it is raised and rolled to the left, so that the bolt is seen
  pose: {
    butt: [0, -0.078, 0.477], blade: 0.5,
    sight: [0, 0.058, 0.188], relief: 0.075, length: 0.447, hip: [0.15, -0.155, -0.52], turn: [0.03, 0.08, -0.04], wrist: [0, -0.04, 0.46], heavy: 1.45, steady: 0.8,
    scope: { zooms: [3.5, 7] },
    run: { at: [-0.12, 0.01, 0.06], turn: [-0.16, 0.57, 0.37] }, work: { at: [-0.04, 0.045, -0.02], turn: [0.06, 0.13, 0.2] }
  },
  muzzle: 'socket_muzzle', port: 'socket_eject',
  // It is exact only through the scope. At the hip the bullet goes up to a hand aside at three metres
  zero: 30, spread: 0.0002, loose: 0.028, drag: 0.0006,
  bullet: { mass: 0.0109, radius: 0.0039 },   // kg and m, says what it flies through
  finger: { slack: 300, press: 110 },
  fire: 2,
  case: { radius: 0.0067, length: 0.0665, mass: 0.016, away: [2.6, 1.7, 0.9], spin: [5, 26, 8], vary: 0.25 },
  // The aim itself goes up with every shot and most of it comes back, quick shots add up
  climb: { up: 0.03, side: -0.002, chance: 0.004, sway: 0, keeps: 1, by: 5, back: 0.8, rest: 0.2, time: 0.34 },
  felt: {
    fire: { shake: [1.1, 1, 0.9], punch: 1.6, daze: 0.6, strain: 0.4, ring: 0.5 },
    'slide-rear': { shake: [0.06, -0.16, 0.14] },
    'slide-front': { shake: [0.1, -0.12, -0.12] },
    'magazine-seat': { shake: [0.03, 0.16, 0.06] }
  },
  // It jumps high and comes back slowly. In the scope the target goes out of the picture and returns
  recoil: {
    vary: 0.14,
    wrist: { hard: 230, damp: 33 }, arms: { hard: 330, damp: 33 }, head: { hard: 200, damp: 24 },
    kicks: {
      fire: { wrist: [4.6, -0.7, -1.5], arms: [0, 0.12, 3.1], head: [0.7, 0, 0.05], loose: { wrist: [0.4, 0.9, 1], arms: [0.08, 0.05, 0.2], head: [0.06, 0.14, 0.18] } },
      'barrel-unlock': { wrist: [0.25, 0.1, 0.9], arms: [0, 0.08, 0], loose: { wrist: [0.1, 0.1, 0.3] } },
      'slide-rear': { wrist: [0.9, 0.2, 0.5], arms: [0, -0.03, 0.6], head: [0.07, 0, 0.03], loose: { wrist: [0.25, 0.3, 0.4] } },
      'slide-front': { wrist: [-0.5, 0.2, -1.3], arms: [0, -0.1, -0.2], head: [-0.03, 0, -0.03], loose: { wrist: [0.2, 0.2, 0.4] } },
      'magazine-seat': { wrist: [0.8, 0, 0.3], arms: [0, 0.14, 0], loose: { wrist: [0.1, 0.1, 0.2] } }
    }
  }
};
