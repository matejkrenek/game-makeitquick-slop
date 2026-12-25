// The concrete hall of the arena
import { buildArena } from '../../arena/build.js';

export default {
  room: 'arena',
  area: { min: [-10.4, -10.4], max: [10.4, 10.4] }, start: [0, 8],
  light: [0, 1.6, 0],
  look: { aoReach: [0.55, 0.02], air: { lamps: 0.03, thick: 0.011 } },
  show: { at: [3.3, 1.5], yaw: 0.42, eye: [2.28, 1.35, 4.6], look: [2.35, 1.0, 1.5], fov: 38 },
  build: (stage, kit) => buildArena(stage, kit)
};
