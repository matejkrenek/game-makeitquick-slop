// Everything a crate can hold, made from the lists the game already has. No DOM or three.js here.
//   itemsOf({ weapons, look, start, gloves })   // [{ id: 'gloves:viper', kind, value, name, of, tier, takes }]
// of = what it is in words, tier = number in TIERS, takes = ids of weapons a sight, a thing on the muzzle or a finish fits, on(kind, id, weapon) = false where it does not count. What everybody has from the start is not in the list: START of duel/wardrobe.js, the first pistol, the first gloves, no hat and every skin
import { RARE, TIERS } from './tiers.js';

const NAMES = { mask: 'Ski mask', hood: 'Mask colour', hat: 'Hat', cap: 'Hat colour', top: 'Top', shirt: 'Top colour', legs: 'Trousers', trousers: 'Trouser colour', shoes: 'Boots', boots: 'Boots colour', gloves: 'Gloves', sight: 'Sight', muzzle: 'Muzzle', grip: 'Grip', rail: 'Laser or light', finish: 'Weapon skin', weapon: 'Pistol' };
const FREE = ['hat:none'], OWN = ['skin'];   // the skin is who the player is, not a prize
export const LISTS = { sight: 'sights', muzzle: 'muzzles', grip: 'grips', rail: 'rails', finish: 'finishes' };
export const idOf = (kind, value) => `${kind}:${value}`;

const placed = new Map(Object.entries(RARE).flatMap(([kind, tiers]) => Object.entries(tiers).flatMap(([tier, ids]) => ids.split(' ').map(id => [idOf(kind, id), TIERS.findIndex(t => t.id === tier)]))));
// Number of the tier. What is not in RARE is a colour, or somebody forgot it
export const tierOf = (kind, value) => placed.get(idOf(kind, value)) ?? (value.startsWith('#') ? 0 : 1);
export const isPlaced = (kind, value) => placed.has(idOf(kind, value));

export function itemsOf({ weapons, look, start, gloves, on = () => true }) {
  const items = [], add = (kind, value, name, more) => items.push({ id: idOf(kind, value), kind, value, name, of: NAMES[kind], tier: tierOf(kind, value), ...more });
  const first = weapons.find(w => w.slot !== 'long');
  for (const w of weapons) if (w !== first) add('weapon', w.id, w.name, w.slot === 'long' ? { of: 'Long weapon' } : {});
  // The same sight for more weapons is one thing
  for (const [kind, list] of Object.entries(LISTS)) {
    const takes = new Map();
    for (const w of weapons) for (const { id, name } of w[list] ?? []) if (on(kind, id, w.id)) takes.set(id, { name, by: [...takes.get(id)?.by ?? [], w.id] });
    for (const [id, { name, by }] of takes) add(kind, id, name, { takes: by });
  }
  gloves.slice(1).forEach(({ id, name }) => add('gloves', id, name));
  for (const [kind, list] of Object.entries(look)) if (!OWN.includes(kind)) for (const [value, name] of Object.entries(list)) if (value !== start[kind] && !FREE.includes(idOf(kind, value))) add(kind, value, name);
  return items;
}
