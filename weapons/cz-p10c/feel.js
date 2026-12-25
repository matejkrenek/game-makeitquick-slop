// The quick one: a short trigger that resets at once, a light slide with a stiff spring and a sharp snap that is over before the next shot. A bullet harms a little less, see arena/waves.js
import { feel } from '../glock-19/feel.js';

export const { mechanics, shooting } = feel({
  sounds: { fire: 'cz-fire', 'quiet-fire': 'cz-quiet-fire', 'compensator-fire': 'cz-compensator-fire', 'brake-fire': 'cz-brake-fire', 'weight-fire': 'cz-weight-fire', 'slide-rear': 'cz-slide-rear', 'slide-front': 'cz-slide-front', 'slide-catch': 'cz-slide-catch', 'magazine-seat': 'cz-magazine-seat', 'magazine-release': 'cz-magazine-release', 'trigger-reset': 'cz-trigger-reset' },
  slide: { mass: 0.4, spring: [38, 1.6], kick: 6200, front: 3900 }, trigger: { wall: 7.6, break: 9.4, reset: 8, dead: 9, back: 700 },
  pose: { hip: [0.078, -0.088, -0.4], turn: [0.03, 0.06, 0.09] }, finger: { slack: 520, press: 260 }, spread: 0.0005, loose: 0.0105, bloom: 0.014, climb: { up: 0.0115, chance: 0.0032, back: 0.82, rest: 0.08, time: 0.12 },
  felt: { fire: { shake: [0.4, 0.7, 0.72], punch: 0.85, daze: 0.5, strain: 0.18 }, 'slide-rear': { shake: [0.1, -0.16, 0.26] } },
  recoil: { wrist: { hard: 1050, damp: 66 }, arms: { hard: 360, damp: 30 }, flip: 1.35, roll: 2.2, push: 0.8, nod: 1.35 }
});
