// What the opponent on the computer looks like: every match somebody else. Clothes, gloves and the paint of his pistol by chance, out of all there are, also those the player does not have yet. Only looks, so he is as strong as ever.
//   foe.dress(disguise())   // the same as the kit of a friend, see opponent.js
import { carried } from '../range/weapons.js';
import { skins } from '../weapons/glock-19/grips.js';
import { allOver } from '../weapons/finishes.js';
import { LOOK } from './wardrobe.js';

export function disguise(random = Math.random) {
  const one = list => list[Math.floor(random() * list.length)], [pistol] = carried;
  return {
    held: pistol.id, gloves: one(skins).id,
    look: Object.fromEntries(Object.entries(LOOK).map(([key, list]) => [key, one(Object.keys(list))])),
    weapons: [{ id: pistol.id, sight: null, muzzle: null, grip: null, rail: null, finish: allOver(one(pistol.finishes).id) }]
  };
}
