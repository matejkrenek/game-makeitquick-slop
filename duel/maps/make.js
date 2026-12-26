// A map of the duel as a place of the engine, made in small steps: const { map, place, kit, surfaces } = await makeMap(id, { calm })
// calm() = the wait between two pieces of the work, null = somebody waits for it, so more is done at once. load(id) = from another list of maps, such as arena/maps/list.js. spotter = createSpotter() of the engine, it finds the things of the map
import { Box3 } from 'three';
import { breath, createPlace, gradually } from 'engine';
import { createKit } from '../../arena/kit.js';
import { loadMap } from './list.js';

export async function makeMap(id, { calm = null, load = loadMap, spotter = null } = {}) {
  const map = await load(id), surfaces = map.surfaces && await gradually(map.surfaces, calm ? { calm, spend: 3 } : { spend: 12 });   // more at once for somebody who waits, hardly anything while the picture has to be smooth
  let kit = null;
  await (calm ?? breath)();
  const place = await createPlace({ room: 'arena', ground: 'concrete', ...map, build: s => { if (spotter) { s.scene.userData.spotter = spotter; spotter.watch(s.scene); } return map.build(s, kit = createKit(s), surfaces); } });
  kit.crumble.join();
  return { map, place, kit, surfaces };
}

// What of a map bullets and cases hit, asked for once and then given to every weapon
export function surroundOf(surround) {
  const hits = [], stops = [];
  surround({ target(...a) { hits.push(a); return a[0]; }, solid(o, surface) { stops.push([o.isObject3D ? new Box3().setFromObject(o) : o, surface]); return o; } });
  // Nothing in a map moves unless it says so, so marks on all of it are drawn at once
  return { old: hits.map(([o]) => o), surround(gun) { for (const [o, surface, options] of hits) gun.target(o, surface, { still: true, ...options }); for (const a of stops) gun.solid(...a); } };
}
