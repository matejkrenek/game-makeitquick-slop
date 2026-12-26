// Trousers of the fighter: models/trousers-cut-<cut>.gltf.json with the colours trousers-<id>-colour.webp, made by tools/blender/trousers.py. Skins of a cut share its model. dyed = light grey, the colour or camouflage the player chose is given to it. The others have colours of their own.
//   putTrousers(figure, 'jeans', '#1d1e20')    at any time, the old ones are worn until the new ones are loaded. Four colours = camouflage
const kinds = {
  cargo: ['Combat', 'cargo', true], operator: ['Operator', 'operator', true], joggers: ['Joggers', 'joggers', true],
  digital: ['Digital camo', 'cargo'], tiger: ['Tiger stripe', 'cargo'], hunter: ['Hunter', 'operator'], jeans: ['Jeans', 'denim'], ripped: ['Ripped jeans', 'denim'], track: ['Tracksuit', 'joggers'], bones: ['Skeleton', 'joggers'], flames: ['Flames', 'joggers'], tartan: ['Tartan', 'joggers'], nordic: ['Nordic', 'joggers'],
  contestant: ['Contestant', 'operator'], grandprix: ['Grand Prix', 'operator'], hologram: ['Hologram', 'operator'], caution: ['Do not cross', 'cargo'], cardboard: ['Cardboard box', 'cargo'], disco: ['Disco ball', 'denim'],
  cow: ['Cow', 'joggers'], ducks: ['Rubber ducks', 'joggers'], banana: ['Banana', 'joggers'], arcade: ['Arcade carpet', 'joggers'], cash: ['Cash', 'joggers'], pizza: ['Pizza', 'joggers'], bare: ['No trousers', 'joggers'],
  suit: ['Suit', 'suit', true], agent: ['Agent', 'suit'], pinstripe: ['Pinstripe', 'suit'], tweed: ['Tweed', 'suit'], gala: ['Gala', 'suit'], parade: ['Parade', 'suit'], field: ['Field', 'cargo'], covert: ['Covert', 'operator']
};
const file = name => new URL(`../models/trousers-${name}`, import.meta.url);
export const trousers = Object.entries(kinds).map(([id, [name, cut, dyed = false]]) => ({ id, name, cut, dyed, piece: { model: file(`cut-${cut}.gltf.json`), map: file(id + '-colour.webp') } }));
export const TROUSER_SPOTS = file('spots.webp');   // where the colours of a camouflage are, the same for all of them
export const trousersOf = id => trousers.find(t => t.id === id) ?? trousers[0];
export function putTrousers(figure, id, colour) {
  const { piece, dyed } = trousersOf(id);
  return figure.wear('trousers', piece, dyed ? colour : null, TROUSER_SPOTS);
}
