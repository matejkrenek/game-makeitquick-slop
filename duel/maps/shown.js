// Maps of the duel and those with zombies for the Maps view of the engine. All of it but the names is loaded when somebody opens the view
import { LOOK } from '../../game/look.js';
import * as zombies from '../../arena/maps/list.js';
import * as duels from './list.js';

const all = [duels, zombies];
export const maps = all.flatMap((list, i) => Object.entries(list.MAPS).map(([id, { name }]) => ({ id, name, folder: ['Duels', 'Zombies'][i], picture: list.pictureOf(id), look: LOOK, load: () => showMap(id, list.loadMap) })));

async function showMap(id, from) {
  const { show } = await import('./show.js');
  return show(id, from);
}
