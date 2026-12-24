// Boots of the fighter: models/boots-<id>.gltf.json, made by tools/blender/boots.py. dyed = the colour the player chose is given to its leather, rubber, laces and metal have `rest`. The others have colours of their own.
//   putBoots(figure, 'croc', '#1d1e20')    at any time, the old ones are worn until the new ones are loaded
const model = name => new URL(`../models/boots-${name}`, import.meta.url);
// id: name and, for those in the colour of the player, their cut and the colours of rubber, laces with thread, and metal with the inside
const kinds = {
  combat: ['Combat', 'combat', ['#131313', '#1c1b19', '#4a4a4a']],
  tactical: ['Light', 'tactical', ['#121212', '#1a1a1a', '#333333']],
  high: ['Canvas', 'high', ['#c9c6be', '#cfccc4', '#8a8a8a']],
  oxblood: ['Oxblood'], croc: ['Crocodile'], desert: ['Desert'], woodland: ['Woodland'], neon: ['Neon'], checker: ['Checker'], flames: ['Flames'], splash: ['Paint splash'], snow: ['Winter'], santa: ['Santa']
};
export const boots = Object.entries(kinds).map(([id, [name, cut, rest]]) => ({ id, name, dyed: !!cut, model: model(id + '.gltf.json'), spots: cut ? model(`cut-${cut}-spots.webp`) : null, rest }));
export const bootsOf = id => boots.find(b => b.id === id) ?? boots[0];
// The colours for paint(): null = only their own
export const bootColours = (pair, colour) => pair.dyed ? [colour, ...pair.rest] : null;
export const putBoots = (figure, id, colour) => { const pair = bootsOf(id); return figure.wear('boots', pair.model, bootColours(pair, colour), pair.spots ?? undefined); };
