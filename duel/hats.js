// Hats of the fighter: models/hat-<id>.gltf.json, made by tools/blender/hats.py. dyed = light grey, the colour the player chose is given to it. The others have colours of their own. Each fits over every ski mask of masks.js.
//   putHat(figure, 'beret', '#a01c18')    at any time, the old one is worn until the new one is loaded. 'none' = no hat
const kinds = {
  cap: ['Cap', true], turned: ['Cap backwards', true], trucker: ['Trucker cap', true], beanie: ['Beanie', true], boonie: ['Boonie hat', true], beret: ['Beret', true], ushanka: ['Ushanka', true],
  woodland: ['Woodland cap'], flames: ['Flames'], rat: ['Rat trucker'], tartan: ['Tartan cap'], desert: ['Desert boonie'], skulls: ['Skull beanie'], nordic: ['Nordic pompom'], santa: ['Santa']
};
export const NONE = 'none';
export const hats = Object.entries(kinds).map(([id, [name, dyed = false]]) => ({ id, name, dyed, model: new URL(`../models/hat-${id}.gltf.json`, import.meta.url) }));
export const hatOf = id => id === NONE ? null : hats.find(h => h.id === id) ?? hats[0];
export function putHat(figure, id, colour) {
  const hat = hatOf(id);
  figure.body.part('cap').visible = !!hat;
  return hat ? figure.wear('cap', hat.model, hat.dyed ? colour : null) : Promise.resolve(true);
}
