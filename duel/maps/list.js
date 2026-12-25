// Maps of the duel. A new one = a file beside this one and a line here, the menu then offers it. No three.js here, runs in Node too
//   id: { name: in the menu, load: () => import('./file.js') }   // the file has `export default { ... }`, see README, Maps of the duel
export const MAPS = {
  hall: { name: 'Hall', load: () => import('./hall.js') },
  sand: { name: 'Desert town', load: () => import('./sand.js') },
  christmas: { name: 'Christmas square', load: () => import('./christmas.js') },
  garage: { name: 'Garage', load: () => import('./garage.js') },
  sawmill: { name: 'Sawmill', load: () => import('./sawmill.js') },
  port: { name: 'Night port', load: () => import('./port.js') },
  hotel: { name: 'Grand hotel', load: () => import('./hotel.js') },
  rooftop: { name: 'Rooftop', load: () => import('./rooftop.js') },
  mall: { name: 'Mall', load: () => import('./mall.js') },
  park: { name: 'Park', load: () => import('./park.js') }
};
// What the menu shows before the map is ready, taken by tools/ui/maps.mjs from where the eyes of `show` are, without the fighter
export const pictureOf = id => new URL(`./pictures/${id}.jpg`, import.meta.url).href;
export const loadMap = async id => ({ id, ...(await MAPS[id].load()).default });
