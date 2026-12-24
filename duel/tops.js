// Tops of the fighter: jumpers, a hoodie and a shirt. models/top-<cut>.gltf.json, made by tools/blender/tops.py: `shirt` for the man seen from outside, `sleeve` for the hands of first person, both with the same pictures.
//   putTop(figure, 'nordic', colours)    at any time, the old one is worn until the new one is loaded. colours = one or four of a camouflage, only those that are dyed take them
//   putSleeves(arms, 'nordic', colours)  the same on the hands of first person
// cut = the shape and the threads, all skins of a cut share them. The first skin of a cut is in its model, the others are only another picture of colours
const kinds = {
  commando: ['Commando', 'commando', true], knit: ['Knitted', 'knit', true], cable: ['Cable knit', 'cable', true], hoodie: ['Hoodie', 'hoodie', true], combat: ['Combat shirt', 'combat', true],
  nordic: ['Nordic', 'knit'], reindeer: ['Reindeer', 'knit'], skull: ['Skull', 'knit'], argyle: ['Argyle', 'knit'],
  flames: ['Flames', 'hoodie'], tiger: ['Tiger', 'hoodie'], dye: ['Tie-dye', 'hoodie'], ranger: ['Ranger', 'combat'], highland: ['Highland', 'commando']
};
const file = name => new URL(`../models/top-${name}`, import.meta.url), seen = new Set();
export const tops = Object.entries(kinds).map(([id, [name, cut, dyed = false]]) => {
  const first = !seen.has(cut); seen.add(cut);
  return { id, name, cut, dyed, piece: { model: file(cut + '.gltf.json'), map: first ? null : file(id + '-colour.webp') }, spots: dyed ? file(cut + '-spots.webp') : null };
});
export const topOf = id => tops.find(t => t.id === id) ?? tops[0];
const worn = new WeakMap();   // what each figure and each pair of arms has on
async function put(on, name, id, colours, how) {
  const top = topOf(id), colour = top.dyed ? colours : null;
  if (worn.get(on) === top) { on.paint(name, colour, top.spots); return true; }
  if (!worn.has(on)) on.paint(name, [colour ?? '#2f3032'].flat()[0]);   // what it has at first is light grey, and seen until the first is loaded
  return how(top, colour).then(done => { if (done) worn.set(on, top); return done; });
}
export const putTop = (figure, id, colours) => put(figure, 'shirt', id, colours, (top, colour) => figure.wear('shirt', top.piece, colour, top.spots));
export const putSleeves = (arms, id, colours) => put(arms, 'sleeve', id, colours, (top, colour) => arms.dress('sleeve', top.piece, colour, top.spots));
