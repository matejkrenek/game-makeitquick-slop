// Large posters of the skyscraper: zombies and the player in advertisements, six in one picture (posters3.webp, made by tools/posters from big.html), 3 in a row, squeezed into a square
//   kit.put('pasted', poster('hugs', 1.8, 2.4), at, { uv: 'own' });   3 : 4, w x h metres
import * as THREE from 'three';
import { photo } from '../../../duel/maps/surfaces/photo.js';

export const POSTERS = ['mayor', 'hugs', 'puppy', 'perfume', 'flip', 'fashion'];   // in the order of the picture
export const pasted = () => photo('posters3', { vertexColors: true, alphaTest: 0.5, sharp: 16 });
export function poster(name, w, h = w * 4 / 3) {
  const i = POSTERS.indexOf(name), g = new THREE.PlaneGeometry(w, h), { uv } = g.attributes;
  for (let k = 0; k < uv.count; k++) uv.setXY(k, (i % 3 + 0.002 + uv.getX(k) * 0.996) / 3, 1 - (Math.floor(i / 3) + 0.998 - uv.getY(k) * 0.996) / 2);
  return g;
}
// All of them in another order
export function mixed(rnd) { return POSTERS.map(name => [rnd(), name]).sort((a, b) => a[0] - b[0]).map(p => p[1]); }
