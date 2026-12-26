// The picture of an achievement on the canvas, the same as on its page of the menu (menu/achievements.js): the colour behind it says how rare it is
//   featIcon(g, { icon, rank }, x, y, size)
import { CELLS, SIZE } from './pictures/achievements.js';

const RANKS = { bronze: '#a9683c', silver: '#858f92', gold: '#c98d1c', platinum: '#3f8fa8' };   // as in menu/achievements.css
let sheet = null;
export function featIcon(g, { icon, rank }, x, y, size) {
  if (!sheet) { sheet = new Image(); sheet.src = new URL('./pictures/achievements.webp', import.meta.url).href; }
  const f = g.createRadialGradient(x + size / 2, y + size * 0.42, 0, x + size / 2, y + size * 0.42, size * 0.78);
  f.addColorStop(0, 'rgba(255,255,255,.28)'); f.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = RANKS[rank]; g.fillRect(x, y, size, size); g.fillStyle = f; g.fillRect(x, y, size, size);
  if (!sheet.complete || !sheet.naturalWidth) return;
  const inner = size * 0.9, edge = (size - inner) / 2;
  g.imageSmoothingQuality = 'high'; g.drawImage(sheet, ...CELLS[icon], SIZE, SIZE, x + edge, y + edge, inner, inner);
}
