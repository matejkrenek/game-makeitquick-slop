// The choices of the page Graphics in the settings: how they are written and what an arrow does. They are kept by `graphics` of the engine, for all places at once
//   graphicsChoices(() => stage).say.shadows; graphicsChoices(() => stage).turn('shadows', 1)   // false = it is not one of them
import { desktop, DETAILS, FULL, fullscreen, graphics, QUALITY } from 'engine';
import { settings } from './settings.js';

settings.on(now => graphics.grained(now.grain));   // a slider, menu.js moves it without `turn` below
const LEVELS = ['low', 'medium', 'high'], PICTURES = ['auto', 'high', 'medium', 'low'];
const NAMES = { auto: 'Automatic', custom: 'Custom', high: 'High', medium: 'Medium', low: 'Low' };
export const LIMITS = [0, 30, 60, 90, 120, 144, 165, 180, 240];   // frames per second, 0 = as many as the screen shows, a browser never gives more
const FREE = -1, { max } = Math;
const next = (list, now, by) => list[(Math.max(list.indexOf(now), by < 0 ? 0 : -1) + by + list.length) % list.length];
// Rows of pixels the world may be drawn in: as the quality says (0), all the screen has, and the usual ones that are less. full = pixels of the screen, { w, h }
const ROWS = [2160, 1800, 1440, 1080, 900, 720, 540];
export const rowsOf = full => [0, FULL, ...ROWS.filter(rows => rows < full.h)];
export const rowsNow = (rows, full) => rows && rows >= full.h ? FULL : rows;   // what was chosen for a larger window is all of this one
export const sizeOf = (rows, { w, h }) => rows < h ? `${Math.round(w * rows / h)} × ${rows}` : `${w} × ${h}`;
// What a level of one detail really does. Levels that give the same are one step of the choice
const worth = (detail, level) => QUALITY[level][DETAILS[detail][0]];
const stepsOf = detail => LEVELS.filter((level, i) => !LEVELS.slice(i + 1).some(higher => worth(detail, higher) === worth(detail, level)));

export function graphicsChoices(stageOf) {
  const level = detail => graphics.details(stageOf().picture.quality)[detail];
  return {
    say: {
      get quality() { return NAMES[stageOf().quality]; },
      get fullscreen() { return !fullscreen.able ? 'Not available' : fullscreen.on ? 'On' : 'Off'; },
      get fps() { return graphics.fps ? `${graphics.fps} FPS` : !desktop?.free?.next() ? 'As the screen' : desktop.free.now() ? 'Unlimited' : 'Unlimited after a restart'; },
      get drawn() { const { loop, picture: { size } } = stageOf(); return `${Math.round(loop.fps)} FPS, ${size.w} × ${size.h}`; },
      get resolution() { const { full } = stageOf().picture, rows = rowsNow(graphics.lines, full); return rows ? sizeOf(rows, full) : NAMES.auto; },
      get edges() { return worth('edges', level('edges')) + ' ×'; },
      get shadows() { return NAMES[level('shadows')]; },
      get corners() { return worth('corners', level('corners')) ? NAMES[level('corners')] : 'Off'; },
      get glow() { return NAMES[level('glow')]; },
      get film() { return graphics.film ? 'On' : 'Off'; }
    },
    turn(what, by) {
      if (what === 'fullscreen') fullscreen.toggle();
      else if (what === 'fps') {
        // Only the game on the desktop can do more than the screen shows, and only from its next start
        const { free } = desktop ?? {}, to = next(free ? [FREE, ...LIMITS] : LIMITS, graphics.fps || (free?.next() ? FREE : 0), by);
        free?.set(to === FREE); graphics.limit(max(0, to));
      }
      else if (what === 'quality') graphics.choose(next(PICTURES, stageOf().quality, by));
      else if (what === 'film') graphics.filmed(!graphics.film);
      else if (what === 'resolution') { const { full } = stageOf().picture; graphics.resolve(next(rowsOf(full), rowsNow(graphics.lines, full), by)); }
      else if (Object.hasOwn(DETAILS, what)) {
        const steps = stepsOf(what), now = worth(what, level(what));
        graphics.set(what, next(steps, steps.find(step => worth(what, step) === now), by), stageOf().picture.quality);
      } else return false;
      return true;
    }
  };
}
