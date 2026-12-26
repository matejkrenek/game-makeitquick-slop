// The pictures of the mall: posters, signs, banners and everything printed on goods, all of it made up. Three sheets drawn by tools/mall (see README there and in the game), art.js says where each picture is in them
import * as THREE from 'three';
import { ART } from './art.js';

const FILES = { posters: new URL('../surfaces/mall-posters.webp', import.meta.url), signs: new URL('../surfaces/mall-signs.webp', import.meta.url), goods: new URL('../surfaces/mall-goods.webp', import.meta.url) }, sheets = {};
export const SPINES = 32, COVERS = 8, TOYS = 8, CASES = 8, CANS = 5, SHOES = 4, POSTERS = ['fizz', 'kick', 'white', 'slid', 'eyes', 'ratos', 'couple', 'roof'];
export const sheet = name => sheets[name] ??= Object.assign(new THREE.TextureLoader().load(FILES[name].href), { colorSpace: THREE.SRGBColorSpace, anisotropy: 8 });

// Moves the uv of a shape, 0 to 1 over the whole picture, onto the picture `id` of a sheet. part = [u0, v0, u1, v1] of it
export function onto(g, name, id, [u0, v0, u1, v1] = [0, 0, 1, 1]) {
  const [x, y, w, h] = ART[name][id], [W, H] = ART[name].size, uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + 0.5 + (u0 + (u1 - u0) * uv.getX(i)) * (w - 1)) / W, 1 - (y + 0.5 + (1 - v0 - (v1 - v0) * uv.getY(i)) * (h - 1)) / H);
  return g;
}
export const flat = (name, id, w, h, part) => onto(new THREE.PlaneGeometry(w, h), name, id, part);
export const tall = (name, id) => ART[name][id][3] / ART[name][id][2];   // height of a picture for a width of 1
// The name of a shop, w x h m: more of the plain colour is cut off on both sides
export const signOf = (id, w, h) => { const half = Math.min(0.5, w / h / 16); return flat('signs', id, w, h, [0.5 - half, 0, 0.5 + half, 1]); };
// A box with the picture on its front, the rest of it has the colour that is in the picture at `side` [u, v]. both = on its back too
export function printed(name, id, w, h, d, { side = [0.03, 0.5], both = false } = {}) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;   // sides of a box: +x, -x, +y, -y, +z, -z, four corners each
  for (let i = 0; i < 24; i++) if (i < 16 || (i >= 20 && !both)) uv.setXY(i, ...side);
  return onto(g, name, id);
}
