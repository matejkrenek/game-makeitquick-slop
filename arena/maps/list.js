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
// Some maps are different every time: their `default` makes one from a number. The same number is the same map. storey = how many times the lift went up, what is seen from windows lies lower
export async function loadMap(id, seed, storey) { const it = (await MAPS[id].load()).default; return { id, ...typeof it === 'function' ? it(seed, storey) : it }; }
