// Maps of the duel for the Maps view of the engine. All of it but the names is loaded when somebody opens the view
import { LOOK } from '../../game/look.js';
import { MAPS, pictureOf } from './list.js';

export const maps = Object.entries(MAPS).map(([id, { name }]) => ({ id, name, picture: pictureOf(id), look: LOOK, load: () => showMap(id) }));

async function showMap(id) {
  const { show } = await import('./show.js');
  return show(id);
}
