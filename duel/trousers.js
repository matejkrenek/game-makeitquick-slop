// Trousers of the fighter: models/trousers-<id>.gltf.json, made by tools/blender/trousers.py. dyed = light grey, the colour or camouflage the player chose is given to it. The others have colours of their own.
//   putTrousers(figure, 'jeans', '#1d1e20')    at any time, the old ones are worn until the new ones are loaded. Four colours = camouflage
const kinds = {
  cargo: ['Combat', true], operator: ['Operator', true], joggers: ['Joggers', true],
  digital: ['Digital camo'], tiger: ['Tiger stripe'], hunter: ['Hunter'], jeans: ['Jeans'], ripped: ['Ripped jeans'], track: ['Tracksuit'], bones: ['Skeleton'], flames: ['Flames'], tartan: ['Tartan'], nordic: ['Nordic']
};
export const trousers = Object.entries(kinds).map(([id, [name, dyed = false]]) => ({ id, name, dyed, model: new URL(`../models/trousers-${id}.gltf.json`, import.meta.url) }));
export const TROUSER_SPOTS = new URL('../models/trousers-spots.webp', import.meta.url);   // where the colours of a camouflage are, the same for all of them
export const trousersOf = id => trousers.find(t => t.id === id) ?? trousers[0];
export function putTrousers(figure, id, colour) {
  const { model, dyed } = trousersOf(id);
  return figure.wear('trousers', model, dyed ? colour : null, TROUSER_SPOTS);
}
