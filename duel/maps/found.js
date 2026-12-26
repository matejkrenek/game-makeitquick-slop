// Everything that stands on a map, one by one, for the Objects view. Nobody keeps a list of it: the map is built once and createSpotter() of the engine sees which functions draw it, so a new `crane(kit)` is there by itself and is called Crane.
// Where a map draws lots, not everything stands on it every time. Such a map has things(one, kit, rnd, round): it draws all that may ever come, each as one(id, () => ...), and is asked a few times for different looks
//   const objects = await thingsOf('tower', loadMap, 'map-tower');
import * as THREE from 'three';
import { createSpotter, showThing } from 'engine';
import { HOSPITAL } from '../../arena/maps/hospital-exhibit.js';
import { createKit, dice } from './large/kit.js';
import { makeMap } from './make.js';

const ROUNDS = 4, nothing = () => {};
// Functions that draw a part of the building, or only put other things somewhere. They are off in the list, the switch under it shows them
const BUILDING = new Set(['wall', 'lay', 'side', 'inside', 'hung', 'front', 'fill', 'frame', 'step', 'place', 'piece', 'deck', 'ledge', 'platform', 'slope', 'rim', 'core', 'posts', 'railing', 'darkRoom', 'sprayedAround', 'hole', 'tubes', 'rod', 'bar', 'wheel', 'litter', 'beam', 'leg', 'long', 'short', 'fascia', 'downlight', 'ceiling', 'upper', 'slab', 'lintel', 'pier', 'grille', 'cyl', 'pipe', 'bare', 'clip', 'band', 'leaf', 'tube', 'sleeve', 'border', 'sprayed', 'torn', 'plate', 'cast', 'patch', 'ring', 'weight', 'worn', 'flat', 'about', 'rows', 'shell', 'aged', 'mark', 'cap', 'archStones']);
// Parts of a thing that is in the list whole, and helpers that draw any round shape: never shown
const PARTS = new Set(['chassis', 'lathe']);
// Those that have a folder with nicer names already
const KNOWN = { hospital: new Set(Object.values(HOSPITAL).flatMap(kinds => Object.values(kinds).flatMap(Object.keys))) };

export async function thingsOf(id, load, prefix) {
  const spotter = createSpotter(), { map, place, kit: base, surfaces } = await makeMap(id, { load, spotter }), materials = { ...base.m, ...surfaces }, known = KNOWN[id];
  spotter.whole(place.scene);
  if (map.things) {
    const scene = new THREE.Scene(), bare = { hide: nothing, panes: { add: nothing, hit: nothing, join: nothing }, crumble: { add: nothing, shred: nothing, hit: nothing } };
    scene.userData.spotter = spotter;
    const kit = createKit({ scene, person: { solid: ({ min, max }) => ({ min: new THREE.Vector3(...min), max: new THREE.Vector3(...max) }) } }, materials, bare);
    for (let round = 0; round < ROUNDS; round++) map.things((id, draw) => { if (!known?.has(id)) spotter.within(draw, id); }, kit, dice(7919 * (round + 1)), round);
  }
  return spotter.things().filter(o => !known?.has(o.id) && !PARTS.has(o.id)).map(thing => ({ id: `${prefix}-${thing.id}`, name: thing.name, off: !thing.named && BUILDING.has(thing.id), side: 'Front', live: () => showThing(thing, materials) }));
}
