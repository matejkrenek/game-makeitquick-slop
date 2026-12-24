// Hats of the fighter: models/hat-cut-<cut>.gltf.json with the colours hat-<id>-colour.webp, made by tools/blender/hats.py. Skins of a cut share its model. dyed = light grey, the colour the player chose is given to it. The others have colours of their own. Each fits over every ski mask of masks.js.
//   putHat(figure, 'beret', '#a01c18')    at any time, the old one is worn until the new one is loaded. 'none' = no hat
const kinds = {
  cap: ['Cap', 'cap', true], turned: ['Cap backwards', 'turned', true], trucker: ['Trucker cap', 'trucker', true], beanie: ['Beanie', 'beanie', true], boonie: ['Boonie hat', 'boonie', true], beret: ['Beret', 'beret', true], ushanka: ['Ushanka', 'ushanka', true],
  woodland: ['Woodland cap', 'cap'], flames: ['Flames', 'cap'], rat: ['Rat trucker', 'trucker'], tartan: ['Tartan cap', 'turned'], desert: ['Desert boonie', 'boonie'], skulls: ['Skull beanie', 'beanie'], nordic: ['Nordic pompom', 'pompom'], santa: ['Santa', 'santa']
};
export const NONE = 'none';
const file = name => new URL(`../models/hat-${name}`, import.meta.url);
export const hats = Object.entries(kinds).map(([id, [name, cut, dyed = false]]) => ({ id, name, cut, dyed, piece: { model: file(`cut-${cut}.gltf.json`), map: file(id + '-colour.webp') } }));
export const hatOf = id => id === NONE ? null : hats.find(h => h.id === id) ?? hats[0];
export function putHat(figure, id, colour) {
  const hat = hatOf(id);
  figure.body.part('cap').visible = !!hat;
  return hat ? figure.wear('cap', hat.piece, hat.dyed ? colour : null) : Promise.resolve(true);
}
