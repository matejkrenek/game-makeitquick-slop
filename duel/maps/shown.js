// Maps of the duel and those with zombies for the Maps view of the engine. All of it but the names is loaded when somebody opens the view
import { LOOK } from '../../game/look.js';
import * as zombies from '../../arena/maps/list.js';
import * as duels from './list.js';

const all = [duels, zombies];
export const maps = all.flatMap((list, i) => Object.entries(list.MAPS).map(([id, { name }]) => ({ id, name, folder: ['Duels', 'Zombies'][i], picture: list.pictureOf(id), look: LOOK, load: () => showMap(id, list.loadMap) })));

// A folder of the Objects view for every map, with all that stands on it. A new map has one by itself, and so has whatever is new on a map, see found.js
export const mapObjects = all.flatMap(list => Object.entries(list.MAPS).map(([id, { name }]) => ({ id: 'map-' + id, folder: 'Map: ' + name, load: () => import('./found.js').then(m => m.thingsOf(id, list.loadMap, 'map-' + id)) })));

async function showMap(id, from) {
  const { show } = await import('./show.js');
  return show(id, from);
}
