// Small things both screens of the loadout draw: pictures made from the models by tools/ui/gear.mjs, small texts, which card is under the mouse
import { silhouette, write } from './draw.js';
import { CELLS } from './pictures/gear.js';

const INK = '#f1efe9', { min, max } = Math;
// The number of the box with the point p, box(i) = { x, w }, -1 = none
export const under = (box, p, n) => { for (let i = 0; i < n; i++) { const { x, w } = box(i); if (p[0] >= x && p[0] < x + w) return i; } return -1; };

let sheet = null;
export function picture(g, id, x, y, w, h) {
  if (!sheet) { sheet = new Image(); sheet.src = new URL('./pictures/gear.webp', import.meta.url).href; }
  const cell = CELLS[id];
  if (!cell) return silhouette(g, id, x + w / 2, y + h / 2, w * 0.9, h * 0.8, 0.5);
  if (!sheet.complete || !sheet.naturalWidth) return;
  const [sx, sy, sw, sh] = cell, k = min(w / sw, h / sh);
  g.imageSmoothingQuality = 'high';
  g.drawImage(sheet, sx, sy, sw, sh, x + (w - sw * k) / 2, y + (h - sh * k) / 2, sw * k, sh * k);
}
export function small(g, text, x, y, { color = INK, align = 0, wide = 1e3 } = {}) {
  g.font = '500 11.5px "Barlow Condensed"';
  const k = min(0.74, wide / max(1, g.measureText(text).width));
  g.save(); g.translate(x, y); g.scale(k, k); write(g, text, 0, 0, { font: 'menu', color, align }); g.restore();
}
