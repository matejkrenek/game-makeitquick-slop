// Weapons and things on them among the upgrades of the zombie mode: entries for the table of upgrades.js made of what the pack may get.
//   createUpgrades({ table: { ...UPGRADES, ...gearOf(pack, carried, { ready: kind => shooter.fetch([kind]) }) } })
// A weapon is a big card, a thing on a weapon a small one. Only what data/shown.js shows and the player does not have is offered, and for one place on a weapon only until something is there. A new weapon or thing is there by itself, a line in GUNS says more about it. Runs in Node
import { tr } from '../lang/index.js';
import { FITS, slotOf } from '../range/loadout.js';
import { BASE } from './pack.js';

const GUNS = {
  'pump-shotgun': { rarity: 'rare', text: 'Nine pellets at once, best up close' },
  'mac-10': { rarity: 'rare', text: 'Thirty rounds in no time' },
  'desert-eagle': { rarity: 'rare', text: 'A much stronger pistol instead of yours' },
  'r8-revolver': { rarity: 'rare', text: 'A strong revolver instead of your pistol' },
  'ssg10': { rarity: 'rare', text: 'One hard shot goes through more of them' },
  'svd': { rarity: 'epic', text: 'Hard shots, one after another' },
  'ak-47': { rarity: 'epic', text: 'Automatic rifle, goes through zombies' }
};
const OTHER = { rarity: 'rare', text: 'A new weapon' };
export const ODDS = { gun: 2, thing: 0.3 };   // how often a card comes next to the others of its rarity: there are many things and one is as good as another

// ready(kind) = this weapon is offered, so it can be loaded before it is wanted, say(option, data of the weapon) = what a thing does in words, '' = nothing that can be counted
export function gearOf(pack, all, { ready = () => {}, say = () => '' } = {}) {
  const table = {}, held = kind => pack.weapon(slotOf(kind))?.id === kind.id, shown = pack.shown;
  for (const kind of all) {
    if (kind.id !== BASE) table[`weapon:${kind.id}`] = { group: 'gear', most: 1, odds: ODDS.gun, name: kind.name, ...OTHER, ...GUNS[kind.id], needs: () => shown('weapon', kind.id) && !held(kind), ready: () => ready(kind), take: () => pack.give(kind.id), there: () => held(kind) };
    for (const what in FITS) for (const option of kind[FITS[what]] ?? []) table[`${what}:${option.id}:${kind.id}`] = {
      group: 'gear', rarity: 'common', most: 1, odds: ODDS.thing, name: option.name,
      get text() { return tr('On the {0}: {1}', kind.name, say(option, kind.data) || (what === 'sight' ? tr('easier to aim') : what === 'rail' ? tr('light in the dark') : tr('steadier'))); },
      needs: () => held(kind) && shown(what, option.id) && !pack.has(what, option.id) && !pack.fitted(kind.id, what),   // what was won already can be put on another weapon by hand
      take: () => pack.add(kind.id, what, option.id)
    };
  }
  return table;
}
