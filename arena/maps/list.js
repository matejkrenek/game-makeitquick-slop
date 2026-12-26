// Maps of the zombie mode. A new one = a file beside this one and a line here, the menu then offers it. No three.js here, runs in Node too
//   id: { name: in the menu, load: () => import('./file.js') }   // the file has `export default { ... }` like a map of the duel, and `yaw` and `gates`, see README, Maps with zombies
export const MAPS = {
  cemetery: { name: 'Cemetery', load: () => import('./cemetery.js') },
  hospital: { name: 'Hospital', load: () => import('./hospital.js') },
  station: { name: 'Gas station', load: () => import('./station.js') },
  tower: { name: 'Skyscraper', load: () => import('./tower.js') }
};
// What the menu shows of a map
export const pictureOf = id => new URL(`./pictures/${id}.jpg`, import.meta.url).href;
// Some maps are different every time: their `default` makes one from a number. The same number is the same map. storey = how many times the lift went up, from how high the city is seen. Without a seed it is a new one: `pick(storey)` of the file, if it has any, knows which numbers suit that storey
const any = () => 1 + Math.floor(Math.random() * 1e9);
export async function loadMap(id, seed, storey = 1) { const { default: it, pick = any } = await MAPS[id].load(); seed ??= pick(storey); return { id, pick, ...typeof it === 'function' ? it(seed, storey) : it }; }
