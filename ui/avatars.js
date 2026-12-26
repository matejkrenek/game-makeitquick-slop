// Pictures of players on the HUD and the scoreboard. Until they come from Steam everybody has one of the four in pictures/avatars.webp: the player the first one, the others one of the rest by their name, so the same one every time
//   avatar(g, name, x, y, size, { me, down })   // down = he fell, the picture is grey and dark
const COUNT = 4, SIDE = 64;
let sheet = null, grey = null;
function load() {
  sheet = new Image();
  sheet.onload = () => {
    grey = document.createElement('canvas'); grey.width = SIDE * COUNT; grey.height = SIDE;
    const g = grey.getContext('2d'); g.drawImage(sheet, 0, 0);
    g.globalCompositeOperation = 'saturation'; g.fillStyle = '#000'; g.fillRect(0, 0, grey.width, SIDE);
    g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(8,8,8,.5)'; g.fillRect(0, 0, grey.width, SIDE);
  };
  sheet.src = new URL('./pictures/avatars.webp', import.meta.url).href;
}
export const faceOf = (name, me = false) => me ? 0 : 1 + [...String(name)].reduce((n, c) => (n * 31 + c.codePointAt(0)) % 9973, 7) % (COUNT - 1);
export function avatar(g, name, x, y, size, { me = false, down = false } = {}) {
  if (!sheet) load();
  g.fillStyle = '#23231f'; g.fillRect(x, y, size, size);
  const from = down ? grey : sheet;
  if (!grey || !from) return;
  g.imageSmoothingQuality = 'high'; g.drawImage(from, faceOf(name, me) * SIDE, 0, SIDE, SIDE, x, y, size, size);
}
