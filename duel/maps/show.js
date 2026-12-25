// A map of the duel as the Maps view of the engine wants it, format in engine/3d/maps.js
import { carried } from '../../range/weapons.js';
import { FIGHTERS } from '../../range/fighters.js';
import { createGround } from '../ground.js';
import { BODY } from '../opponent.js';
import { makeMap } from './make.js';

// What weapons of the game shoot, the same numbers as in the fight
const bullets = carried.map(({ id, name, data: { mechanics, shooting } }) => {
  const { drag, bullet, body, pellets } = shooting;
  return { id, name, speed: mechanics.bullet.speed / 1000, drag, pellets, mass: body?.bullet ?? 0.008, radius: pellets?.radius ?? (shooting.case?.radius ?? 0.0049) * 0.92, ...bullet };
});

export async function show(id, load) {
  const { map, place, kit, surfaces } = await makeMap(id, { load }), floors = [...map.floors ?? [], ...place.made?.floors ?? []], { crumble, panes, veils, m } = kit;
  const { eye, look: to } = map.show;
  return {
    place, floors, veils, bullets, area: map.area, start: map.start, spawns: map.spawns, ground: map.ground, lines: map.lines,
    materials: { ...m, ...surfaces }, view: { from: eye, to },
    surround: place.made?.surround ?? kit.surround,
    land: () => createGround({ ...map, floors, solids: place.walls, veils }),
    person: { ...BODY, ...FIGHTERS.player, climbs: { within: map.area } },
    update(dt, { person }) { place.made?.update?.(dt); crumble.update(dt); if (person) panes.meet([person], dt); panes.update(dt); },
    clear() { crumble.clear(); panes.clear(); }
  };
}
