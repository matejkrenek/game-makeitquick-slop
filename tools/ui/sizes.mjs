// Two sizes of a picture of the game, for maps.mjs, zombie-maps.mjs and modes.mjs: <folder>/big/<id>.webp for the whole screen and a small one beside that folder, so that they never differ, or only the small one. Never published
import { mkdirSync, writeFileSync } from 'node:fs';

// The picture is as large as a 4K screen. It is drawn in one and a half times as many pixels and made smaller, so that edges and surfaces are as sharp as they can be, for browser.newPage(SCREEN). One picture needs about 4 GB of memory, so take them one after another
export const SCREEN = { viewport: { width: 3840, height: 2160 }, deviceScaleFactor: 1.5 };

// Runs in the page, right after the picture was drawn. small = [width, height], type of the small one
export function sizes(canvas, small, type, bigType = 'image/webp') {
  const made = (from, width, height) => {
    const to = document.createElement('canvas'), g = to.getContext('2d');
    to.width = width; to.height = height;
    g.imageSmoothingQuality = 'high';
    g.drawImage(from, 0, 0, width, height);
    return to;
  };
  const big = made(canvas, innerWidth, innerHeight), soft = made(big, innerWidth, innerHeight), g = big.getContext('2d'), s = soft.getContext('2d');
  // What differs from its surroundings differs a little more, up to a limit, so that nothing gets a rim
  s.filter = 'blur(2px)';
  s.drawImage(big, 0, 0);
  const picture = g.getImageData(0, 0, big.width, big.height), a = picture.data, b = s.getImageData(0, 0, big.width, big.height).data;
  for (let i = 0; i < a.length; i++) if (i % 4 < 3) a[i] += Math.max(-14, Math.min(14, (a[i] - b[i]) * 0.7));
  g.putImageData(picture, 0, 0);
  return { big: big.toDataURL(bigType, 0.84), small: made(big, ...small).toDataURL(type, 0.86) };
}
export function write(folder, id, { big, small }) {
  const at = new URL(`../../${folder}/`, import.meta.url), bytes = url => Buffer.from(url.split(',')[1], 'base64');
  if (big) { mkdirSync(new URL('big/', at), { recursive: true }); writeFileSync(new URL(`big/${id}.webp`, at), bytes(big)); }
  writeFileSync(new URL(`${id}.${small.startsWith('data:image/webp') ? 'webp' : 'jpg'}`, at), bytes(small));
}
