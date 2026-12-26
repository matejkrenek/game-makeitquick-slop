// What videos of replays have in common, of a match (duel/finale.js) and of a zombie game (arena/reels.js): how large they are and what is said about them on the page Replays (menu/over.js)
//   videoOf(kind, seconds) = begins one, see lib/video.js of the engine;  into(video, stage.canvas, (g, w, h) => what lies over it, filter) = one picture of it;  thumbOf(stage.canvas) = a small picture for the list
import { createVideo } from 'engine';

const { min, max } = Math, WIDE = 1280, HIGH = 720, BYTES = 9.2e6, BEST = 7e6, LEAST = 1.8e6;   // It should fit into 10 MB, as much as Discord takes, bits/s at most and at least
const SMALL = 384;   // pixels of a picture in the list
export const NOTE = { none: 'This browser cannot save a video, you can only watch it', page: 'A video cannot be saved here, only watched. It works on the page of the game', failed: 'The video did not work out, try it once more', ready: 'The video is ready, press Download once more', saved: 'Saved', declined: 'Not saved' };

export const videoOf = (kind, seconds) => createVideo({ width: WIDE, height: HIGH, kind, bits: max(LEAST, min(BEST, BYTES * 8 / seconds - 160000)) });
// The whole canvas is filled, what does not fit is cut off
function fill(g, canvas, w, h) {
  const { width: a, height: b } = canvas, k = max(w / a, h / b);
  g.imageSmoothingQuality = 'high'; g.drawImage(canvas, (w - a * k) / 2, (h - b * k) / 2, a * k, b * k);
}
export function into(video, canvas, paint, filter = '') {
  video.draw(g => {
    if (filter) g.filter = filter;
    fill(g, canvas, WIDE, HIGH);
    if (filter) g.filter = 'none';
    g.scale(HIGH / 360, HIGH / 360);
    paint(g, WIDE * 360 / HIGH, 360);
  });
}
export function thumbOf(canvas) {
  const c = Object.assign(document.createElement('canvas'), { width: SMALL, height: SMALL * 9 / 16 });
  fill(c.getContext('2d'), canvas, c.width, c.height);
  return c;
}
