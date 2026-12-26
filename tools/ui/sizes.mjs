// Two sizes of a picture of the game, for maps.mjs, zombie-maps.mjs and modes.mjs: <folder>/big/<id>.webp as large as it was taken and a small one beside that folder, so that they never differ. Never published
import { mkdirSync, writeFileSync } from 'node:fs';

// Runs in the page, right after the picture was drawn. small = [width, height], type of the small one
export function sizes(canvas, small, type) {
  const to = document.createElement('canvas'), g = to.getContext('2d');
  [to.width, to.height] = small;
  g.imageSmoothingQuality = 'high';
  g.drawImage(canvas, 0, 0, ...small);
  return { big: canvas.toDataURL('image/webp', 0.8), small: to.toDataURL(type, 0.86) };
}
export function write(folder, id, { big, small }) {
  const at = new URL(`../../${folder}/`, import.meta.url), bytes = url => Buffer.from(url.split(',')[1], 'base64');
  mkdirSync(new URL('big/', at), { recursive: true });
  writeFileSync(new URL(`big/${id}.webp`, at), bytes(big));
  writeFileSync(new URL(`${id}.${small.startsWith('data:image/webp') ? 'webp' : 'jpg'}`, at), bytes(small));
}
