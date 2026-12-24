// The choices of the page Graphics in the settings: how they are written and what an arrow does. They are kept by `graphics` of the engine, for all places at once
//   graphicsChoices(() => stage).say.shadows; graphicsChoices(() => stage).turn('shadows', 1)   // false = it is not one of them
import { DETAILS, fullscreen, graphics, QUALITY } from 'engine';

const LEVELS = ['low', 'medium', 'high'], PICTURES = ['auto', 'high', 'medium', 'low'];
const NAMES = { auto: 'Automatic', custom: 'Custom', high: 'High', medium: 'Medium', low: 'Low' };
export const LIMITS = [0, 30, 60, 90, 120, 144, 165, 180, 240];   // frames per second, 0 = none
const next = (list, now, by) => list[(Math.max(list.indexOf(now), by < 0 ? 0 : -1) + by + list.length) % list.length];
// What a level of one detail really does on this screen. Levels that give the same are one step of the choice
export const worth = (detail, level, ratio = globalThis.devicePixelRatio || 1) => {
  const q = QUALITY[level];
  return detail === 'resolution' ? Math.round(Math.min(ratio, q.dpr) * q.scale / ratio * 100) : q[DETAILS[detail][0]];
};
export const stepsOf = (detail, ratio) => LEVELS.filter((level, i) => !LEVELS.slice(i + 1).some(higher => worth(detail, higher, ratio) === worth(detail, level, ratio)));

export function graphicsChoices(stageOf) {
  const level = detail => graphics.details(stageOf().picture.quality)[detail];
  return {
    say: {
      get quality() { return NAMES[stageOf().quality]; },
      get fullscreen() { return !fullscreen.able ? 'Not available' : fullscreen.on ? 'On' : 'Off'; },
      get fps() { return graphics.fps ? `${graphics.fps} FPS` : 'None'; },
      get drawn() { const { loop, picture: { size } } = stageOf(); return `${Math.round(loop.fps)} FPS, ${size.w} × ${size.h}`; },
      get resolution() { return worth('resolution', level('resolution')) + ' %'; },
      get edges() { return worth('edges', level('edges')) + ' ×'; },
      get shadows() { return NAMES[level('shadows')]; },
      get corners() { return worth('corners', level('corners')) ? NAMES[level('corners')] : 'Off'; },
      get glow() { return NAMES[level('glow')]; }
    },
    turn(what, by) {
      if (what === 'fullscreen') fullscreen.toggle();
      else if (what === 'fps') graphics.limit(next(LIMITS, graphics.fps, by));
      else if (what === 'quality') graphics.choose(next(PICTURES, stageOf().quality, by));
      else if (Object.hasOwn(DETAILS, what)) {
        const steps = stepsOf(what), now = worth(what, level(what));
        graphics.set(what, next(steps, steps.find(step => worth(what, step) === now), by), stageOf().picture.quality);
      } else return false;
      return true;
    }
  };
}
