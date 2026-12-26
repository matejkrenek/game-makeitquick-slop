// Photographed surfaces of the maps, from Poly Haven and ambientCG (CC0). photo('timber', { tone: [r, g, b], ... }), the rest is as in photoSurface() of the engine. Made small by tools/photo-surfaces.py
import { photoSurface } from 'engine';
import { PHOTOS } from './photos.js';

export function photo(name, more = {}) {
  const { metres, mean } = PHOTOS[name];
  return photoSurface({ metres, mean, sheet: new URL(`./${name}.webp`, import.meta.url).href, ...more });
}
