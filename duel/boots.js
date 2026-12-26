// Boots of the fighter: models/boots-cut-<cut>.gltf.json with the colours boots-<id>-colour.webp, made by tools/blender/boots.py. Skins of a cut share its model. dyed = the colour the player chose is given to its leather, rubber, laces and metal have `rest`. The others have colours of their own.
//   putBoots(figure, 'croc', '#1d1e20')    at any time, the old ones are worn until the new ones are loaded
const file = name => new URL(`../models/boots-${name}`, import.meta.url);
// id: name, cut and, for those in the colour of the player, the colours of rubber, laces with thread, and metal with the inside
const kinds = {
  combat: ['Combat', 'combat', ['#131313', '#1c1b19', '#4a4a4a']],
  tactical: ['Light', 'tactical', ['#121212', '#1a1a1a', '#333333']],
  high: ['Canvas', 'high', ['#c9c6be', '#cfccc4', '#8a8a8a']],
  oxford: ['Oxford', 'oxford', ['#141210', '#1a1a1c', '#1a1a1c']],
  oxblood: ['Oxblood', 'combat'], croc: ['Crocodile', 'croc'], desert: ['Desert', 'tactical'], woodland: ['Woodland', 'tactical'], neon: ['Neon', 'tactical'], checker: ['Checker', 'high'], flames: ['Flames', 'high'], splash: ['Paint splash', 'high'], snow: ['Winter', 'winter'], santa: ['Santa', 'winter'],
  hazard: ['Hazard', 'tactical'], leopard: ['Leopard', 'combat'], pizza: ['Pizza', 'high'], contestant: ['Contestant', 'show'], cashout: ['Cashout', 'show'], glitch: ['Glitch', 'show'],
  toon: ['Cartoon', 'toon'], clown: ['Clown', 'toon'], cow: ['Cow', 'toon'], melon: ['Watermelon', 'toon'], bunny: ['Bunny slippers', 'bunny'], duck: ['Duck slippers', 'duck'],
  agent: ['Agent', 'oxford'], brogue: ['Brogue', 'oxford'], spectator: ['Two-tone', 'oxford'], roller: ['High roller', 'oxford'],
  field: ['Field', 'tactical'], covert: ['Covert', 'tactical'], jungle: ['Jungle', 'combat'], parade: ['Parade', 'combat'], veteran: ['Veteran', 'combat'], arctic: ['Arctic', 'winter']
};
export const boots = Object.entries(kinds).map(([id, [name, cut, rest]]) => ({ id, name, cut, dyed: !!rest, piece: { model: file(`cut-${cut}.gltf.json`), map: file(id + '-colour.webp') }, spots: rest ? file(`cut-${cut}-spots.webp`) : null, rest }));
export const bootsOf = id => boots.find(b => b.id === id) ?? boots[0];
// The colours for paint(): null = only their own
export const bootColours = (pair, colour) => pair.dyed ? [colour, ...pair.rest] : null;
export const putBoots = (figure, id, colour) => { const pair = bootsOf(id); return figure.wear('boots', pair.piece, bootColours(pair, colour), pair.spots ?? undefined); };
