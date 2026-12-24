// What the fighter may look like, every piece with its choices, and how it is put on. Kept in ui/settings.js by the same keys, chosen on the character screen of the loadout (ui/wardrobe.js).
//   wear(figure, look)      a figure of the engine made from FIGHTER: the opponent, a friend, the man on the character screen
//   sleeves(arms, look)     hands of first person: the cloth of the shirt and the skin
//   lookOf(settings.now)    only the look of it, goodLook(anything) = the same from another browser, what is not known is as at the start
// No three.js or DOM here, runs in Node too. Gloves are not here, they belong to the hands: `skins` in weapons/glock-19/grips.js
import { boots, bootsOf, putBoots } from './boots.js';
import { NONE, hatOf, hats, putHat } from './hats.js';
import { maskOf, masks, putMask } from './masks.js';
import { putTrousers, trousers, trousersOf } from './trousers.js';

const PLAIN = { '#1d1e20': 'Black', '#2f3032': 'Graphite', '#6d7278': 'Grey', '#3a3c2c': 'Olive', '#a08a66': 'Sand', '#5d4330': 'Brown', '#f2f2ee': 'White', '#a01c18': 'Red', '#24427c': 'Blue', '#d8691a': 'Orange' };
// Four colours of the cloth: the ground, the second, the third and the darkest one
export const CAMO = {
  woodland: ['#5d5743', '#3c4430', '#3c3127', '#191917'], desert: ['#b89f77', '#957850', '#cdbb96', '#6b5236'], urban: ['#8d9196', '#5b5f65', '#b9bcbf', '#26282b'], night: ['#23283a', '#161a28', '#39415a', '#0c0e15'], snow: ['#e4e6e6', '#b4bbc0', '#ffffff', '#71797f']
};
const CAMOS = { woodland: 'Woodland', desert: 'Desert', urban: 'Urban', night: 'Night', snow: 'Snow' };
export const LOOK = {
  mask: Object.fromEntries(masks.map(({ id, name }) => [id, name])),
  hood: { '#1d1e20': 'Black', '#4b4f3a': 'Olive', '#a08a66': 'Sand', '#6d7278': 'Grey', '#f2f2ee': 'White', '#a01c18': 'Red', '#24427c': 'Blue', '#d8691a': 'Orange' },
  hat: { ...Object.fromEntries(hats.map(({ id, name }) => [id, name])), [NONE]: 'No hat' },
  cap: PLAIN,
  shirt: { ...PLAIN, ...CAMOS },
  legs: Object.fromEntries(trousers.map(({ id, name }) => [id, name])),
  trousers: { ...CAMOS, ...PLAIN },
  shoes: Object.fromEntries(boots.map(({ id, name }) => [id, name])),
  boots: { '#1d1e20': 'Black', '#2f3032': 'Graphite', '#5d4330': 'Brown', '#9a7a50': 'Tan', '#4b4f3a': 'Olive', '#f2f2ee': 'White', '#a01c18': 'Red' },
  skin: { '#f0cdb4': 'Porcelain', '#e0ac8c': 'Light', '#c98f6b': 'Warm', '#a86f4b': 'Tan', '#7c4c31': 'Brown', '#4a2d20': 'Dark' }
};
export const START = { mask: 'knit', hood: '#1d1e20', hat: 'cap', cap: '#3a3c2c', shirt: '#2f3032', legs: 'cargo', trousers: 'woodland', shoes: 'combat', boots: '#1d1e20', skin: '#c98f6b' };
// Choices that are not a colour but a thing with its picture
export const THINGS = ['mask', 'hat', 'legs', 'shoes'];
// Which mesh of models/fighter.gltf.json a choice paints. The mask, the hat, the trousers and the boots are models of their own, see masks.js, hats.js, trousers.js and boots.js
const MESHES = { shirt: 'shirt', skin: 'face' };

const SPOTS = new URL('../models/arm-spots.webp', import.meta.url);   // where the colours of a camouflage are on the sleeves of first person

export const coloursOf = id => CAMO[id] ?? id;
// Whether the colour `key` is seen on somebody who wears this
export const shows = (look, key) => key === 'cap' ? !!hatOf(look.hat)?.dyed : key === 'hood' ? maskOf(look.mask).dyed : key === 'trousers' ? trousersOf(look.legs).dyed : key === 'boots' ? bootsOf(look.shoes).dyed : true;
export const lookOf = from => Object.fromEntries(Object.keys(LOOK).map(key => [key, from[key]]));
export const goodLook = d => Object.fromEntries(Object.entries(LOOK).map(([key, list]) => [key, typeof d?.[key] === 'string' && Object.hasOwn(list, d[key]) ? d[key] : START[key]]));
export function wear(figure, look) {
  for (const key in MESHES) figure.paint(MESHES[key], coloursOf(look[key]));
  putMask(figure, look.mask, look.hood).catch(console.error);
  putHat(figure, look.hat, look.cap).catch(console.error);
  putBoots(figure, look.shoes, look.boots).catch(console.error);
  putTrousers(figure, look.legs, coloursOf(look.trousers)).catch(console.error);
}
export function sleeves(arms, look) {
  arms.paint('sleeve', coloursOf(look.shirt), SPOTS);
  arms.paint('skin', look.skin);   // only some gloves show it
}
