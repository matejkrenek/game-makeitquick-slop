// Ski masks of the fighter: models/mask-cut-<cut>.gltf.json with the colours mask-<id>-colour.webp, made by tools/blender/masks.py. Skins of a cut share its model. dyed = light grey, the colour the player chose is given to it. The others have colours of their own.
//   putMask(figure, 'skull', '#1d1e20')    at any time, the old one is worn until the new one is loaded
const kinds = {
  knit: ['Knitted', 'knit', true], three: ['Sewn mouth', 'three', true], operator: ['Operator', 'operator', true],
  skull: ['Skull', 'fleece'], shark: ['Shark', 'fleece'], demon: ['Demon', 'fleece'], tiger: ['Tiger', 'fleece'], woodland: ['Woodland', 'operator'], tartan: ['Tartan', 'fleece'], nordic: ['Nordic', 'knit'], reindeer: ['Reindeer', 'deer'],
  gas: ['Gas mask', 'gas', true], agent: ['Agent', 'shades'], covert: ['Covert gas mask', 'gas'], field: ['Field', 'operator'], winter: ['Winter', 'operator']
};
const file = name => new URL(`../models/mask-${name}`, import.meta.url);
export const masks = Object.entries(kinds).map(([id, [name, cut, dyed = false]]) => ({ id, name, cut, dyed, piece: { model: file(`cut-${cut}.gltf.json`), map: file(id + '-colour.webp') } }));
export const maskOf = id => masks.find(m => m.id === id) ?? masks[0];
// The colour for paint(): null = only its own
export const colourOf = (mask, colour) => mask.dyed ? colour : null;
const masked = new WeakSet();
export function putMask(figure, id, colour) {
  const mask = maskOf(id);
  if (!masked.has(figure)) { masked.add(figure); figure.paint('mask', colour); }   // the one of the fighter is white, and seen until the first is loaded
  return figure.wear('mask', mask.piece, colourOf(mask, colour));
}
