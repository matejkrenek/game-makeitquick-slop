// Ski masks of the fighter: models/mask-<id>.gltf.json, made by tools/blender/masks.py. dyed = light grey, the colour the player chose is given to it. The others have colours of their own.
//   putMask(figure, 'skull', '#1d1e20')    at any time, the old one is worn until the new one is loaded
const kinds = {
  knit: ['Knitted', true], three: ['Sewn mouth', true], operator: ['Operator', true],
  skull: ['Skull'], shark: ['Shark'], demon: ['Demon'], tiger: ['Tiger'], woodland: ['Woodland'], tartan: ['Tartan'], nordic: ['Nordic'], reindeer: ['Reindeer']
};
export const masks = Object.entries(kinds).map(([id, [name, dyed = false]]) => ({ id, name, dyed, model: new URL(`../models/mask-${id}.gltf.json`, import.meta.url) }));
export const maskOf = id => masks.find(m => m.id === id) ?? masks[0];
// The colour for paint(): null = only its own
export const colourOf = (mask, colour) => mask.dyed ? colour : null;
const masked = new WeakSet();
export function putMask(figure, id, colour) {
  const mask = maskOf(id);
  if (!masked.has(figure)) { masked.add(figure); figure.paint('mask', colour); }   // the one of the fighter is white, and seen until the first is loaded
  return figure.wear('mask', mask.model, colourOf(mask, colour));
}
