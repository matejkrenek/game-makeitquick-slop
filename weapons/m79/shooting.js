// How the M79 feels when it shoots (format in engine/3d/firearm.js). Metres, seconds, radians.
// A hollow thump: little powder pushes a heavy thing slowly, so it shoves the shoulder long and softly instead of a blow. Tuned by eye
export const shooting = {
  // sight = the notch of the frame that stands on the barrel, wrist = the shoulder, it turns around it. For work the open barrel looks down and to the left, so that its end is seen
  pose: {
    butt: [0, -0.098, 0.373], blade: 0.5,
    sight: [0, 0.047, -0.152], relief: 0.45, length: 0.37, hip: [0.14, -0.135, -0.5], turn: [0.02, 0.035, -0.05], wrist: [0, -0.05, 0.3],
    run: { at: [-0.1, 0, 0.04], turn: [-0.16, 0.57, 0.37] }, work: { at: [-0.04, 0.05, 0.02], turn: [0.1, 0.12, -0.2] }
  },
  muzzle: 'socket_muzzle', port: 'socket_eject',
  // It is thrown rather than shot: over 25 m the sights know how far it falls, further away one aims higher
  zero: 25, spread: 0.002, loose: 0.012, drag: 0.0008,
  bullet: { mass: 0.23, radius: 0.02, stays: true, seen: true },   // kg and m. It goes through nothing, it goes off, see arena/blast.js
  finger: { slack: 320, press: 180 },
  fire: 0.75,
  // Up and back over the right shoulder, thrown by the jerk of the opened barrel
  case: { radius: 0.0215, length: 0.046, mass: 0.05, away: [0.75, 1.35, 0.95], spin: [14, 5, 6], vary: 0.2 },
  climb: { up: 0.03, side: -0.002, chance: 0.004, sway: 0, keeps: 1, by: 5, back: 0.75, rest: 0.18, time: 0.34 },
  felt: {
    fire: { shake: [0.8, 0.6, 0.6], punch: 1.25, daze: 0.35, strain: 0.24, ring: 0 },
    'cylinder-open': { shake: [0.12, 0.08, 0.1] },
    'loader-seat': { shake: [0.04, 0.1, 0.04] },
    'cylinder-shut': { shake: [0.16, 0.12, 0.14] }
  },
  recoil: {
    vary: 0.12,
    wrist: { hard: 300, damp: 40 }, arms: { hard: 260, damp: 30 }, head: { hard: 220, damp: 24 },
    kicks: {
      fire: { wrist: [7.4, -0.7, -1.8], arms: [0, 0.16, 2.7], head: [0.62, 0, 0.04], loose: { wrist: [0.6, 1, 1.4], arms: [0.08, 0.05, 0.16], head: [0.06, 0.1, 0.14] } },
      'dry-fire': { wrist: [-0.3, 0, 0.1], arms: [0, 0, -0.03], loose: { wrist: [0.15, 0.15, 0.2] } },
      'cylinder-open': { wrist: [-1.6, 0.3, 0.6], arms: [0, -0.12, 0.1], head: [-0.05, 0, 0], loose: { wrist: [0.3, 0.3, 0.4] } },
      'loader-seat': { wrist: [-0.7, 0.1, 0.2], arms: [0, -0.07, -0.05], loose: { wrist: [0.2, 0.2, 0.2] } },
      'cylinder-shut': { wrist: [2.1, -0.3, -0.7], arms: [0, 0.12, 0.12], head: [0.06, 0, 0], loose: { wrist: [0.3, 0.3, 0.5] } }
    }
  }
};
