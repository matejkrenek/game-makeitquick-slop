// What the player takes into the game: one long weapon and one pistol, each with its sight, a thing on the muzzle, a grip under the handguard and a finish, the skin of the weapon. Chosen in the menu (ui/loadout.js), remembered in this browser and the same in every place.
//   loadout.pick('pistol', 'cz-p10c'); loadout.fit('cz-p10c', 'muzzle', 'suppressor'); loadout.weapons()   // [the long one, the pistol], in the order of the keys 1 and 2
//   loadout.on(() => ...)   // after every change
// Weapons and what fits them come from weapons.js, so a new one is there by itself. Only what the player has can be taken, see collection/: at first that is one pistol, so the long weapon may be null. No DOM here
import { collection } from '../collection/own.js';
import { offered, onShown } from '../data/shown.js';
import { carried } from './weapons.js';

const KEY = 'loadout';
export const SLOTS = { long: 'Long weapon', pistol: 'Pistol' };
export const FITS = { sight: 'sights', muzzle: 'muzzles', grip: 'grips' };   // what can be put on a weapon: the list of it in weapons.js
export const KEPT = { ...FITS, finish: 'finishes' };           // all that is chosen for each weapon on its own, its paint too
export const slotOf = kind => kind.slot ?? 'pistol';

export function createLoadout(all = carried, store = globalThis.localStorage, owns = () => true, shown = () => true) {
  const heard = new Set(), lists = Object.fromEntries(Object.keys(SLOTS).map(slot => [slot, all.filter(w => slotOf(w) === slot)])), find = id => all.find(w => w.id === id);
  const list = slot => lists[slot].filter(w => shown('weapon', w.id)), mine = slot => list(slot).filter(w => owns('weapon', w.id));   // a hidden weapon or attachment (data/shown.js) is not taken, but the choice of it stays
  const now = { weapons: {}, fits: {} };   // { slot: id of the weapon }, { id of a weapon: { sight, muzzle, grip, finish: id of the option } }, what is missing is as the weapon was made
  const fits = (id, what, option) => !!find(id)?.[KEPT[what]]?.some(o => o.id === option);
  // What was kept may name a weapon or a thing that is not there any more
  try {
    const kept = JSON.parse(store.getItem(KEY)) ?? {};
    for (const slot in SLOTS) if (lists[slot].some(w => w.id === kept.weapons?.[slot])) now.weapons[slot] = kept.weapons[slot];
    for (const [id, on] of Object.entries(kept.fits ?? {})) for (const what in KEPT) if (fits(id, what, on?.[what])) (now.fits[id] ??= {})[what] = on[what];
  } catch {}
  const changed = () => { try { store.setItem(KEY, JSON.stringify(now)); } catch {} for (const f of heard) f(); };
  const loadout = {
    list, owns,
    // What is offered for a weapon, also what the player does not have yet
    options: (id, what) => (find(id)?.[KEPT[what]] ?? []).filter(o => shown(what, o.id)),
    may: (what, option) => shown(what, option) && owns(what, option),
    weapon: slot => mine(slot).find(w => w.id === now.weapons[slot]) ?? mine(slot)[0] ?? null,
    weapons: () => Object.keys(SLOTS).map(loadout.weapon).filter(Boolean),
    pick(slot, id) {
      if (!mine(slot).some(w => w.id === id) || loadout.weapon(slot).id === id) return;
      now.weapons[slot] = id; changed();
    },
    // Id of what is on the weapon, null = nothing. Every weapon keeps its own
    fitted(id, what) { const on = now.fits[id]?.[what]; return on && loadout.may(what, on) ? on : null; },
    fit(id, what, option = null) {
      if (option !== null && !(fits(id, what, option) && loadout.may(what, option)) || loadout.fitted(id, what) === option) return;
      (now.fits[id] ??= {})[what] = option ?? undefined; changed();
    },
    changed() { for (const f of heard) f(); },
    on(f) { heard.add(f); return () => heard.delete(f); }
  };
  return loadout;
}
export const loadout = createLoadout(carried, globalThis.localStorage, collection.owns, offered);
onShown(() => loadout.changed());
collection.on(() => loadout.changed());   // the first long weapon is taken at once
