// Maps of the duel. A new one = a file beside this one and a line here, the menu then offers it. No three.js here, runs in Node too
//   id: { name: in the menu, load: () => import('./file.js') }   // the file has `export default { ... }`, see README, Maps of the duel
export const MAPS = {
  hall: { name: 'Hall', load: () => import('./hall.js') },
  sand: { name: 'Desert town', load: () => import('./sand.js') },
  christmas: { name: 'Christmas square', load: () => import('./christmas.js') },
  garage: { name: 'Garage', load: () => import('./garage.js') }
};
export const loadMap = async id => ({ id, ...(await MAPS[id].load()).default });
