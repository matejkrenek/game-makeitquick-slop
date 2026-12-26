// What the player takes into the game: one long weapon and one pistol, each with its sight, a thing on the muzzle, a grip under the handguard and finishes, the skins of its areas. Chosen in the menu (ui/loadout.js), remembered in this browser and the same in every place.
//   loadout.pick('pistol', 'cz-p10c'); loadout.fit('cz-p10c', 'muzzle', 'suppressor'); loadout.paint('cz-p10c', 'lava', 'barrel'); loadout.weapons()   // [the long one, the pistol], in the order of the keys 1 and 2
//   loadout.on(() => ...)   // after every change
// Weapons and what fits them come from weapons.js, so a new one is there by itself. Only what the player has can be taken, see collection/: at first that is one pistol, so the long weapon may be null. No DOM here
import { collection } from '../collection/own.js';
import { offered, onShown } from '../data/shown.js';
import { AREAS } from '../weapons/finishes.js';
import { carried } from './weapons.js';

const KEY = 'loadout';
export const SLOTS = { long: 'Long weapon', pistol: 'Pistol' };
export const FITS = { sight: 'sights', muzzle: 'muzzles', grip: 'grips', rail: 'rails' };   // what can be put on a weapon: the list of it in weapons.js
export const KEPT = { ...FITS, finish: 'finishes' };           // all that is chosen for each weapon on its own, its paint too, which has an own one for every area
export const slotOf = kind => kind.slot ?? 'pistol';

export function createLoadout(all = carried, store = globalThis.localStorage, owns = () => true, shown = () => true) {
  const heard = new Set(), lists = Object.fromEntries(Object.keys(SLOTS).map(slot => [slot, all.filter(w => slotOf(w) === slot)])), find = id => all.find(w => w.id === id);
  const list = slot => lists[slot].filter(w => shown('weapon', w.id)), mine = slot => list(slot).filter(w => owns('weapon', w.id));   // a hidden weapon or attachment (data/shown.js) is not taken, but the choice of it stays
  const now = { weapons: {}, fits: {}, paints: {} };   // { slot: id of the weapon }, { id of a weapon: { sight, muzzle, grip, rail: id of the option } }, { id of a weapon: { body, barrel, things: id of the finish } }, what is missing is as the weapon was made
  const fits = (id, what, option) => !!find(id)?.[KEPT[what]]?.some(o => o.id === option);
  // What was kept may name a weapon or a thing that is not there any more
  try {
    const kept = JSON.parse(store.getItem(KEY)) ?? {};
    for (const slot in SLOTS) if (lists[slot].some(w => w.id === kept.weapons?.[slot])) now.weapons[slot] = kept.weapons[slot];
    for (const [id, on] of Object.entries(kept.fits ?? {})) for (const what in FITS) if (fits(id, what, on?.[what])) (now.fits[id] ??= {})[what] = on[what];
    // Before areas there was one finish for all of the weapon, `finish` of its fits
    const before = Object.entries(kept.fits ?? {}).filter(([id, on]) => on?.finish && !kept.paints?.[id]).map(([id, { finish }]) => [id, Object.fromEntries(Object.keys(AREAS).map(area => [area, finish]))]);
    for (const [id, on] of [...before, ...Object.entries(kept.paints ?? {})]) for (const area in AREAS) if (fits(id, 'finish', on?.[area])) (now.paints[id] ??= {})[area] = on[area];
  } catch {}
  const changed = () => { try { store.setItem(KEY, JSON.stringify(now)); } catch {} for (const f of heard) f(); };
  const loadout = {
    list, owns,
    // What is offered for a weapon, also what the player does not have yet
    options: (id, what) => (find(id)?.[KEPT[what]] ?? []).filter(o => shown(what, o.id, id)),
    may: (what, option, id = null) => shown(what, option, id) && owns(what, option),   // id = on this weapon
    weapon: slot => mine(slot).find(w => w.id === now.weapons[slot]) ?? mine(slot)[0] ?? null,
    weapons: () => Object.keys(SLOTS).map(loadout.weapon).filter(Boolean),
    pick(slot, id) {
      if (!mine(slot).some(w => w.id === id) || loadout.weapon(slot).id === id) return;
      now.weapons[slot] = id; changed();
    },
    // Id of what is on the weapon, null = nothing. Every weapon keeps its own
    fitted(id, what) { const on = now.fits[id]?.[what]; return on && loadout.may(what, on, id) ? on : null; },
    fit(id, what, option = null) {
      if (option !== null && !(fits(id, what, option) && loadout.may(what, option, id)) || loadout.fitted(id, what) === option) return;
      (now.fits[id] ??= {})[what] = option ?? undefined; changed();
    },
    // Finishes of its areas: { body, barrel, things }, null = as it was made
    painted(id) { const on = now.paints[id]; return Object.fromEntries(Object.keys(AREAS).map(area => [area, on?.[area] && loadout.may('finish', on[area]) ? on[area] : null])); },
    // area = null: all of the weapon
    paint(id, finish = null, area = null) {
      const old = loadout.painted(id), all = area ? [area] : Object.keys(AREAS);
      if (!all.every(a => AREAS[a]) || finish !== null && !(fits(id, 'finish', finish) && loadout.may('finish', finish)) || all.every(a => old[a] === finish)) return;
      for (const a of all) (now.paints[id] ??= {})[a] = finish ?? undefined;
      changed();
    },
    changed() { for (const f of heard) f(); },
    on(f) { heard.add(f); return () => heard.delete(f); }
  };
  return loadout;
}
export const loadout = createLoadout(carried, globalThis.localStorage, collection.owns, offered);
onShown(() => loadout.changed());
collection.on(() => loadout.changed());   // the first long weapon is taken at once
