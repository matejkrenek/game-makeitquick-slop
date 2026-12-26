// Pictures of players on the HUD and the scoreboard: the mask that somebody wears, the same picture as beside the name in the menu (menu/me.js draws it with this too). A picture of an account, such as from Steam, belongs here once there is one
//   avatar(g, faceOf(look), x, y, size, { down })   // look = of a kit or settings.now, down = he fell, the picture is grey and dark. Returns whether the picture was there already
import { maskOf } from '../duel/masks.js';
import { CELLS } from './pictures/gear.js';

const SIDE = 96, made = new Map();   // px of a picture, it is drawn small and in every frame, so each one is cut out only once
let sheet = null;
// The mask with its colour as one word, a mask with colours of its own is only its id. undefined = nobody knows yet what he wears, then it is the one everybody begins with
export const faceOf = look => look && (maskOf(look.mask).dyed ? `${look.mask} ${look.hood}` : look.mask);
function cut(face, down) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), ground = g.createRadialGradient(SIDE / 2, SIDE * 0.4, 0, SIDE / 2, SIDE * 0.4, SIDE * 0.75);
  c.width = c.height = SIDE;
  ground.addColorStop(0, '#8b9382'); ground.addColorStop(1, '#3d4438'); g.fillStyle = ground; g.fillRect(0, 0, SIDE, SIDE);
  const [mask, colour] = String(face).split(' '), [x, y, w, h] = CELLS['mask-' + mask] ?? CELLS['mask-knit'];
  const one = document.createElement('canvas'), m = one.getContext('2d'), put = () => m.drawImage(sheet, x, y, w, h, 0, 0, SIDE, SIDE);
  one.width = one.height = SIDE; m.imageSmoothingQuality = 'high'; put();
  if (colour) { m.globalCompositeOperation = 'multiply'; m.fillStyle = colour; m.fillRect(0, 0, SIDE, SIDE); m.globalCompositeOperation = 'destination-in'; put(); }   // the picture is of a white one
  g.drawImage(one, 0, 0);
  if (down) { g.globalCompositeOperation = 'saturation'; g.fillStyle = '#000'; g.fillRect(0, 0, SIDE, SIDE); g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(8,8,8,.5)'; g.fillRect(0, 0, SIDE, SIDE); }
  return c;
}
export function avatar(g, face = 'knit #1d1e20', x, y, size, { down = false } = {}) {
  if (!sheet) { sheet = new Image(); sheet.src = new URL('./pictures/gear.webp', import.meta.url).href; }
  if (!sheet.complete || !sheet.naturalWidth) { g.fillStyle = '#2c3129'; g.fillRect(x, y, size, size); return false; }
  const key = `${face}|${down}`;
  if (!made.has(key)) made.set(key, cut(face, down));
  g.imageSmoothingQuality = 'high'; g.drawImage(made.get(key), x, y, size, size);
  return true;
}
