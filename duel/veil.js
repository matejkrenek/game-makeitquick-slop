// A still picture of the chosen map over the stage until the map itself is ready: the choice is seen at once, whatever goes on under it.
//   const veil = createVeil(); veil.paint(ctx, w, h, dt, id of the map, ready)   every frame, before the menu. veil.covers: the stage need not be drawn
import { shownOf } from '../data/shown.js';
import * as duels from './maps/list.js';

const IN = 0.14, OUT = 0.4;   // s

// maps = another list of them, such as arena/maps/list.js
export function createVeil({ MAPS, pictureOf } = duels) {
  const pictures = {}, layers = [];   // [{ id, k: how much of it is seen }], the last one is on top
  // A map without a picture only changes a moment later
  for (const id of shownOf('maps', Object.keys(MAPS))) { const p = new Image(); p.src = pictureOf(id); p.decode().then(() => { pictures[id] = p; }, () => {}); }
  let all = 0;
  return {
    get covers() { return all === 1 && layers.length > 0 && layers[0].k === 1; },   // nothing of the stage is seen
    paint(g, w, h, dt, id, ready) {
      if (!ready) {
        if (pictures[id] && layers.at(-1)?.id !== id) layers.push({ id, k: 0 });
        all = 1;
      } else all = Math.max(0, all - dt / OUT);
      if (!all) { layers.length = 0; return; }
      for (const l of layers) l.k = Math.min(1, l.k + dt / IN);
      while (layers[1]?.k === 1) layers.shift();
      // As high as the stage, the eyes see the same height whatever its width is
      for (const l of layers) {
        const p = pictures[l.id], s = Math.max(h / p.naturalHeight, w / p.naturalWidth), x = p.naturalWidth * s, y = p.naturalHeight * s;
        g.globalAlpha = l.k * all;
        g.drawImage(p, (w - x) / 2, (h - y) / 2, x, y);
      }
      g.globalAlpha = 1;
    }
  };
}
