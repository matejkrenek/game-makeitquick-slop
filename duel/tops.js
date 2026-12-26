// Tops of the fighter: jumpers, a hoodie, shirts, jackets, suits and a plate carrier. models/top-<cut>.gltf.json, made by tools/blender/tops.py: `shirt` for the man seen from outside, `sleeve` for the hands of first person, both with the same pictures.
//   putTop(figure, 'nordic', colours)    at any time, the old one is worn until the new one is loaded. colours = one or four of a camouflage, only those that are dyed take them
//   putSleeves(arms, 'nordic', colours)  the same on the hands of first person
// cut = the shape and the threads, all skins of a cut share them. The first skin of a cut has its name and is in its model, the others are only another picture of colours
const kinds = {
  commando: ['Commando', 'commando', true], knit: ['Knitted', 'knit', true], cable: ['Cable knit', 'cable', true], hoodie: ['Hoodie', 'hoodie', true], combat: ['Combat shirt', 'combat', true],
  nordic: ['Nordic', 'knit'], reindeer: ['Reindeer', 'knit'], skull: ['Skull', 'knit'], argyle: ['Argyle', 'knit'],
  flames: ['Flames', 'hoodie'], tiger: ['Tiger', 'hoodie'], dye: ['Tie-dye', 'hoodie'], ranger: ['Ranger', 'combat'], highland: ['Highland', 'commando'],
  jersey: ['Contestant', 'jersey'], tuxedo: ['Tuxedo', 'jersey'], muscles: ['Gym bro', 'jersey'], aloha: ['Aloha', 'jersey'],
  puffer: ['Puffer jacket', 'puffer', true], bee: ['Bumblebee', 'puffer'], retro: ['Retro ski', 'puffer'], golden: ['Golden puffer', 'puffer'],
  shark: ['Shark', 'hoodie'], pizza: ['Pizza', 'hoodie'], cash: ['Loaded', 'hoodie'], laser: ['Laser cat', 'knit'], ducks: ['Rubber ducks', 'knit'], crew: ['Show crew', 'combat'],
  agent: ['Agent', 'agent'], pinstripe: ['Pinstripe', 'agent'], tweed: ['Tweed', 'agent'], parade: ['Parade', 'agent'], gala: ['Gala', 'gala'], ivory: ['Ivory dinner jacket', 'gala'],
  jacket: ['Field jacket', 'jacket', true], field: ['Field', 'jacket'], carrier: ['Plate carrier', 'carrier', true], covert: ['Covert', 'carrier'], assault: ['Assault', 'carrier']
};
const file = name => new URL(`../models/top-${name}`, import.meta.url), seen = new Set();
export const tops = Object.entries(kinds).map(([id, [name, cut, dyed = false]]) => {
  const first = !seen.has(cut); seen.add(cut);
  return { id, name, cut, dyed, piece: { model: file(cut + '.gltf.json'), map: first ? null : file(id + '-colour.webp') }, spots: dyed ? file(cut + '-spots.webp') : null };
});
export const topOf = id => tops.find(t => t.id === id) ?? tops[0];
const started = new WeakSet();
function put(on, name, id, colours, how) {
  const top = topOf(id), colour = top.dyed ? colours : null;
  if (!started.has(on)) { started.add(on); on.paint(name, [colour ?? '#2f3032'].flat()[0]); }   // what it has at first is light grey, and seen until the first is loaded
  return how(top, colour);
}
export const putTop = (figure, id, colours) => put(figure, 'shirt', id, colours, (top, colour) => figure.wear('shirt', top.piece, colour, top.spots));
export const putSleeves = (arms, id, colours) => put(arms, 'sleeve', id, colours, (top, colour) => arms.dress('sleeve', top.piece, colour, top.spots));
