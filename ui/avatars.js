// Pictures of players on the HUD and the scoreboard: the mask that somebody wears, the same picture as beside the name in the menu (menu/me.js). A picture of an account, such as from Steam, belongs here once there is one
//   avatar(g, mask, x, y, size, { down })   // mask = its id as in the look of a kit, down = he fell, the picture is grey and dark
import { CELLS } from './pictures/gear.js';

const SIDE = 96, made = new Map();   // px of a picture, it is drawn small and in every frame, so each one is cut out only once
let sheet = null;
function cut(mask, down) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), ground = g.createRadialGradient(SIDE / 2, SIDE * 0.4, 0, SIDE / 2, SIDE * 0.4, SIDE * 0.75);
  c.width = c.height = SIDE;
  ground.addColorStop(0, '#6b7263'); ground.addColorStop(1, '#2c3129'); g.fillStyle = ground; g.fillRect(0, 0, SIDE, SIDE);
  const [x, y, w, h] = CELLS['mask-' + mask] ?? CELLS['mask-knit'];
  g.imageSmoothingQuality = 'high'; g.drawImage(sheet, x, y, w, h, 0, 0, SIDE, SIDE);
  if (down) { g.globalCompositeOperation = 'saturation'; g.fillStyle = '#000'; g.fillRect(0, 0, SIDE, SIDE); g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(8,8,8,.5)'; g.fillRect(0, 0, SIDE, SIDE); }
  return c;
}
export function avatar(g, mask, x, y, size, { down = false } = {}) {
  if (!sheet) { sheet = new Image(); sheet.src = new URL('./pictures/gear.webp', import.meta.url).href; }
  if (!sheet.complete || !sheet.naturalWidth) { g.fillStyle = '#2c3129'; g.fillRect(x, y, size, size); return; }
  const key = `${mask}|${down}`;
  if (!made.has(key)) made.set(key, cut(mask, down));
  g.imageSmoothingQuality = 'high'; g.drawImage(made.get(key), x, y, size, size);
}
