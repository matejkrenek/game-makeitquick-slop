// A map of the duel as a place of the engine, made in small steps: const { map, place, kit, surfaces } = await makeMap(id, { calm })
// calm() = the wait between two pieces of the work, null = somebody waits for it, so more is done at once. load(id) = from another list of maps, such as arena/maps/list.js
import { breath, createPlace, gradually } from 'engine';
import { createKit } from '../../arena/kit.js';
import { loadMap } from './list.js';

export async function makeMap(id, { calm = null, load = loadMap } = {}) {
  const map = await load(id), surfaces = map.surfaces && await gradually(map.surfaces, calm ? { calm, spend: 3 } : { spend: 12 });   // more at once for somebody who waits, hardly anything while the picture has to be smooth
  let kit = null;
  await (calm ?? breath)();
  const place = await createPlace({ room: 'arena', ground: 'concrete', ...map, build: s => map.build(s, kit = createKit(s), surfaces) });
  kit.crumble.join();
  return { map, place, kit, surfaces };
}
