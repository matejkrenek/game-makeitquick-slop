// How the AK-47 feels when it shoots (format in engine/3d/firearm.js). Metres, seconds, radians.
// It is held at the shoulder, so it is pushed back more than it turns, up and to the right. Tuned by eye
export const shooting = {
  // At the hip it is far in front, as is usual in games: the magazine and both hands are seen and the stock leaves the picture in the corner.
  // sight = the top of its rear notch, wrist = the shoulder, it turns around it. For work the magazine is turned to the left, where it is seen
  pose: {
    butt: [0, -0.07, 0.452], blade: 0.5,
    sight: [0, 0.0457, -0.021], relief: 0.4, length: 0.42, hip: [0.135, -0.125, -0.6], turn: [0.04, 0.1, -0.07], wrist: [0, -0.04, 0.36],
    run: { at: [-0.1, 0, 0.04], turn: [-0.16, 0.57, 0.37] }, work: { at: [-0.07, 0.08, 0.07], turn: [0.26, 0.15, -0.48] }
  },
  muzzle: 'socket_muzzle', port: 'socket_eject',
  zero: 10, spread: 0.0007, loose: 0.017, bloom: 0.02, drag: 0.0012,
  bullet: { mass: 0.0079, radius: 0.0039 },   // kg and m, says what it flies through
  body: { mass: 4.3, bullet: 0.0079, powder: 0.0016, wrist: 0.33, hands: 0.1, high: 0.04, arms: 5 },   // kg and metres, for things on the muzzle
  finger: { slack: 420, press: 200 },
  fire: 1.35,
  case: { radius: 0.0057, length: 0.0386, mass: 0.007, away: [5.2, 1.7, -2.6], spin: [10, 58, 14], vary: 0.22 },
  // The aim itself climbs hard for the first shots, then the shoulder holds it and it goes to the right and to the left, always in the same order: pull down, then against it
  climb: { up: 0.0125, side: -0.0012, chance: 0.0024, sway: 0.0052, keeps: 0.34, by: 7, back: 0.5, rest: 0.14, time: 0.24 },
  // On the whole screen: shots come ten times per second, so they add up. The view already jumps up in `recoil.head`, here it mostly rattles
  felt: {
    fire: { shake: [0.65, 0.75, 0.7], punch: 1, daze: 0.45, strain: 0.13 },
    'slide-rear': { shake: [0.26, -0.36, 0.36] },
    'slide-front': { shake: [0.16, -0.18, 0.2] },
    'magazine-seat': { shake: [0.03, 0.14, 0.06] }
  },
  // Each shot throws the muzzle up and to the right and rams the stock into the shoulder. The next one comes before it is back, so a burst goes higher than the first shot and has to be pulled down
  recoil: {
    vary: 0.16,
    wrist: { hard: 900, damp: 62 }, arms: { hard: 520, damp: 38 }, head: { hard: 340, damp: 25 },
    kicks: {
      fire: { wrist: [5, -1.1, -1.7], arms: [0, 0.05, 1.45], head: [0.32, 0, 0], loose: { wrist: [0.7, 1.2, 1.7], arms: [0.08, 0.06, 0.14], head: [0.05, 0.1, 0.14] } },
      'slide-rear': { wrist: [1.8, -0.3, -0.7], arms: [0, 0, 0.65], head: [0.18, 0, 0.03], loose: { wrist: [0.35, 0.5, 0.8] } },
      'slide-front': { wrist: [-1.2, 0, 0.4], arms: [0, 0, -0.35], loose: { wrist: [0.2, 0.2, 0.4] } },
      'magazine-seat': { wrist: [1, 0, 0.4], arms: [0, 0.1, 0], loose: { wrist: [0.1, 0.1, 0.2] } }
    }
  }
};
