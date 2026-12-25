// Takes a thing from the collection: a weapon to its slot, a sight on a weapon it fits, a finish over all of a weapon, clothes on the player.
//   use(item); inUse(item)
import { openSkin } from 'engine';
import { isShown } from '../data/shown.js';
import { FITS, loadout, slotOf } from '../range/loadout.js';
import { carried } from '../range/weapons.js';
import { settings } from '../ui/settings.js';
import { skins } from '../weapons/glock-19/grips.js';

const gloves = openSkin(skins);
// A thing goes on a weapon that is taken now, otherwise on any the player has
const weaponFor = ({ takes }) => { const mine = carried.filter(w => takes.includes(w.id) && isShown('weapons', w.id) && loadout.owns('weapon', w.id)), now = loadout.weapons(); return mine.find(w => now.includes(w)) ?? mine[0]; };

export function inUse(item) {
  const { kind, value } = item;
  if (kind === 'weapon') return loadout.weapons().some(w => w.id === value);
  if (kind === 'finish') return carried.some(w => isShown('weapons', w.id) && Object.values(loadout.painted(w.id)).includes(value));
  if (FITS[kind]) return carried.some(w => isShown('weapons', w.id) && loadout.fitted(w.id, kind) === value);
  return kind === 'gloves' ? gloves.now.id === value : settings.now[kind] === value;
}
export function use(item) {
  const { kind, value } = item;
  if (kind === 'weapon') loadout.pick(slotOf(carried.find(w => w.id === value)), value);
  else if (FITS[kind] || kind === 'finish') { const w = weaponFor(item); if (w) { if (kind === 'finish') loadout.paint(w.id, value); else loadout.fit(w.id, kind, value); loadout.pick(slotOf(w), w.id); } }
  else if (kind === 'gloves') gloves.pick(value);
  else settings.set(kind, value);
}
