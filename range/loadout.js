// What the player takes into the game: one long weapon and one pistol, each with its sight and a thing on the muzzle. Chosen in the menu (ui/loadout.js), remembered in this browser and the same in every place.
//   loadout.pick('pistol', 'cz-p10c'); loadout.fit('cz-p10c', 'muzzle', 'suppressor'); loadout.weapons()   // [the long one, the pistol], in the order of the keys 1 and 2
//   loadout.on(() => ...)   // after every change
// Weapons and what fits them come from weapons.js, so a new one is there by itself. No DOM here, runs in Node too
import { carried } from './weapons.js';

const KEY = 'loadout';
export const SLOTS = { long: 'Long weapon', pistol: 'Pistol' };
export const FITS = { sight: 'sights', muzzle: 'muzzles' };   // what can be put on a weapon: the list of it in weapons.js
export const slotOf = kind => kind.slot ?? 'pistol';

export function createLoadout(all = carried, store = globalThis.localStorage) {
  const heard = new Set(), lists = Object.fromEntries(Object.keys(SLOTS).map(slot => [slot, all.filter(w => slotOf(w) === slot)])), find = id => all.find(w => w.id === id);
  const now = { weapons: {}, fits: {} };   // { slot: id of the weapon }, { id of a weapon: { sight, muzzle: id of the option } }, what is missing is as the weapon was made
  const fits = (id, what, option) => !!find(id)?.[FITS[what]]?.some(o => o.id === option);
  // What was kept may name a weapon or a thing that is not there any more
  try {
    const kept = JSON.parse(store.getItem(KEY)) ?? {};
    for (const slot in SLOTS) if (lists[slot].some(w => w.id === kept.weapons?.[slot])) now.weapons[slot] = kept.weapons[slot];
    for (const [id, on] of Object.entries(kept.fits ?? {})) for (const what in FITS) if (fits(id, what, on?.[what])) (now.fits[id] ??= {})[what] = on[what];
  } catch {}
  const changed = () => { try { store.setItem(KEY, JSON.stringify(now)); } catch {} for (const f of heard) f(); };
  const loadout = {
    list: slot => lists[slot],
    weapon: slot => lists[slot].find(w => w.id === now.weapons[slot]) ?? lists[slot][0] ?? null,
    weapons: () => Object.keys(SLOTS).map(loadout.weapon).filter(Boolean),
    pick(slot, id) {
      if (!lists[slot].some(w => w.id === id) || loadout.weapon(slot).id === id) return;
      now.weapons[slot] = id; changed();
    },
    // Id of what is on the weapon, null = nothing. Every weapon keeps its own
    fitted: (id, what) => now.fits[id]?.[what] ?? null,
    fit(id, what, option = null) {
      if (option !== null && !fits(id, what, option) || loadout.fitted(id, what) === option) return;
      (now.fits[id] ??= {})[what] = option ?? undefined; changed();
    },
    on(f) { heard.add(f); return () => heard.delete(f); }
  };
  return loadout;
}
export const loadout = createLoadout();
