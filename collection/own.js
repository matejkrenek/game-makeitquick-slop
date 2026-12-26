// The collection of this player. Putting its things on is in use.js
import { openSkin } from 'engine';
import { isShown, offered } from '../data/shown.js';
import { LOOK, START } from '../duel/wardrobe.js';
import { carried } from '../range/weapons.js';
import { settings } from '../ui/settings.js';
import { skins } from '../weapons/glock-19/grips.js';
import { createCollection } from './collection.js';
import { itemsOf } from './items.js';

export const collection = createCollection(itemsOf({ weapons: carried, look: LOOK, start: START, gloves: skins, on: (kind, id, weapon) => isShown('attachments', `${kind}-${id}@${weapon}`) }), globalThis.localStorage, offered);
const gloves = openSkin(skins);
// Clothes and gloves chosen when they were free, or in the Objects view, go back to those from the start. The loadout does the same with weapons by itself
export function undress() {
  for (const key in LOOK) if (!collection.owns(key, settings.now[key])) settings.set(key, START[key]);
  if (!collection.owns('gloves', gloves.now.id)) gloves.pick(skins[0].id);
}
