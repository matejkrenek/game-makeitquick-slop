// The heavy one: a tall slide that comes back slower, a long push into the shoulder instead of a snap and a deep report. The trigger is light after a long smooth way. A bullet harms more, see arena/waves.js
import { feel } from '../glock-19/feel.js';

export const { mechanics, shooting } = feel({
  sounds: { fire: 'pdp-fire', 'quiet-fire': 'pdp-quiet-fire', 'compensator-fire': 'pdp-compensator-fire', 'brake-fire': 'pdp-brake-fire', 'weight-fire': 'pdp-weight-fire', 'slide-rear': 'pdp-slide-rear', 'slide-front': 'pdp-slide-front', 'slide-catch': 'pdp-slide-catch', 'magazine-seat': 'pdp-magazine-seat', 'magazine-release': 'pdp-magazine-release', 'trigger-reset': 'pdp-trigger-reset' },
  slide: { mass: 0.54, spring: [22, 0.9], kick: 4300, front: 2100 }, trigger: { wall: 8.6, break: 10.6, reset: 5.6, dead: 10.2, back: 400 },
  pose: { hip: [0.092, -0.1, -0.44], turn: [0.025, 0.075, -0.05] }, finger: { slack: 340, press: 150 }, spread: 0.00025, loose: 0.0085, bloom: 0.008, climb: { up: 0.0085, chance: 0.0014, back: 0.75, rest: 0.13, time: 0.22 },
  felt: { fire: { shake: [0.56, 1.15, 0.4], punch: 1.3, daze: 0.62, strain: 0.24 }, 'slide-rear': { shake: [0.18, -0.3, 0.16] }, 'slide-front': { shake: [0.09, -0.18, 0.1] } },
  recoil: { wrist: { hard: 430, damp: 45 }, arms: { hard: 185, damp: 20 }, head: { hard: 280, damp: 23 }, flip: 0.72, roll: 0.5, push: 1.25, nod: 0.9 }
});
