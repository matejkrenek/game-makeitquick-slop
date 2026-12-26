// Pictures of the upgrades of the zombie mode, made from models by tools/blender/upgrades.
//   upgradeIcon(g, { id }, x, y, w, h)
// A new upgrade of arena/upgrades.js needs a model in tools/blender/upgrades/models.py, see README.md. No DOM until something is drawn
import { CELLS, SIZE } from './pictures/upgrades.js';

const { ceil, min } = Math, ready = new Map(), MOST = 300;   // small copies, each made once for its size on the screen, so that a corner full of them costs nothing
let sheet = null;
export function loadIcons() { if (!sheet) { sheet = new Image(); sheet.src = new URL('./pictures/upgrades.webp', import.meta.url).href; } return sheet; }

function copy(id, size) {
  const key = id + size;
  if (!ready.has(key)) {
    if (ready.size >= MOST) ready.clear();
    const c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = c.height = size; g.imageSmoothingQuality = 'high'; g.drawImage(sheet, ...CELLS[id], SIZE, SIZE, 0, 0, size, size);
    ready.set(key, c);
  }
  return ready.get(key);
}
export function upgradeIcon(g, { id }, x, y, w, h) {
  loadIcons();
  if (!CELLS[id] || !sheet.complete || !sheet.naturalWidth) return;
  const side = min(w, h), pixels = min(SIZE, ceil(side * g.getTransform().a));
  if (pixels > 0) g.drawImage(copy(id, pixels), x + (w - side) / 2, y + (h - side) / 2, side, side);
}
