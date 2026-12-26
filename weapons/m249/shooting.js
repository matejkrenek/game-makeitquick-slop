// How the M249 feels when it shoots (format in engine/3d/firearm.js). Metres, seconds, radians.
// Seven kilograms and a small round, so one shot hardly moves it, but it never stops: the whole weapon shakes and slowly creeps up. It comes to the eyes late and swings behind them. Tuned by eye
export const shooting = {
  // sight = the hole of its rear sight, wrist = the shoulder, it turns around it. For work it goes lower and forward, so that the open cover does not stand before the eyes and the tray is seen from above
  pose: {
    butt: [0, -0.045, 0.47], blade: 0.6,
    sight: [0, 0.058, 0.192], relief: 0.115, length: 0.42, hip: [0.15, -0.165, -0.6], turn: [0.035, 0.09, -0.05], wrist: [0, -0.04, 0.42], heavy: 1.75, steady: 0.9,
    run: { at: [-0.11, -0.01, 0.05], turn: [-0.2, 0.52, 0.3] }, work: { at: [-0.075, -0.06, -0.09], turn: [0.06, 0.16, 0.02] }
  },
  muzzle: 'socket_muzzle', port: 'socket_eject',
  zero: 10, spread: 0.0016, loose: 0.018, bloom: 0.018, drag: 0.0013,
  bullet: { mass: 0.004, radius: 0.0028 },   // kg and m, says what it flies through
  finger: { slack: 340, press: 160 },
  fire: 1.3,
  case: { radius: 0.0048, length: 0.0447, mass: 0.006, away: [3.1, -1.1, 0.5], spin: [10, 34, 12], vary: 0.3 },
  link: { from: 'socket_link', length: 0.022, away: [2.7, 1.5, -0.3], spin: [26, 18, 30], vary: 0.4 },
  // The first shots climb, then its weight holds it and it only shakes to the sides
  climb: { up: 0.0092, side: -0.0009, chance: 0.0032, sway: 0.0032, keeps: 0.42, by: 7, back: 0.52, rest: 0.14, time: 0.26 },
  felt: {
    fire: { shake: [0.55, 0.7, 0.62], punch: 0.85, daze: 0.34, strain: 0.09, ring: 0.16 },
    'slide-rear': { shake: [0.16, -0.22, 0.24] },
    'slide-front': { shake: [0.1, -0.12, 0.14] },
    'sear-catch': { shake: [0.05, 0.07, 0.07] },
    'magazine-seat': { shake: [0.05, 0.18, 0.08] },
    'lid-open': { shake: [0.03, 0.05, 0.04] },
    'lid-shut': { shake: [0.1, -0.3, 0.12] }
  },
  // Back into the shoulder more than up
  recoil: {
    vary: 0.2,
    wrist: { hard: 520, damp: 42 }, arms: { hard: 420, damp: 34 }, head: { hard: 300, damp: 24 },
    kicks: {
      fire: { wrist: [1.15, -0.25, -0.6], arms: [0, 0.03, 1.15], head: [0.18, 0, 0], loose: { wrist: [0.45, 0.6, 1.1], arms: [0.07, 0.06, 0.2], head: [0.05, 0.1, 0.13] } },
      'slide-rear': { wrist: [0.5, -0.1, -0.3], arms: [0, 0.02, 0.4], head: [0.07, 0, 0.02], loose: { wrist: [0.2, 0.3, 0.6] } },
      'slide-front': { wrist: [-0.55, 0, 0.2], arms: [0, -0.02, -0.34], loose: { wrist: [0.2, 0.2, 0.4] } },
      'sear-catch': { wrist: [0.4, 0, 0.2], arms: [0, 0, 0.12], loose: { wrist: [0.1, 0.1, 0.2] } },
      'slide-grab': { wrist: [-0.3, 0.3, 0.4], arms: [0, -0.03, 0.03], loose: { wrist: [0.1, 0.1, 0.2] } },
      'magazine-release': { wrist: [0.5, 0.2, 0.5], arms: [0, 0.06, 0], loose: { wrist: [0.1, 0.1, 0.2] } },
      'magazine-seat': { wrist: [1.1, 0, 0.5], arms: [0, 0.15, 0], loose: { wrist: [0.1, 0.1, 0.2] } },
      'lid-open': { wrist: [0.5, 0, 0.3], arms: [0, 0.05, 0], loose: { wrist: [0.1, 0.1, 0.2] } },
      'belt-laid': { wrist: [-0.3, 0, -0.3], arms: [0, -0.03, 0], loose: { wrist: [0.1, 0.1, 0.1] } },
      'lid-shut': { wrist: [-1.5, 0.1, -0.5], arms: [0, -0.2, 0], head: [-0.05, 0, 0], loose: { wrist: [0.2, 0.2, 0.4] } }
    }
  }
};
