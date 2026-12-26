// What the player has against the zombies: every game begins with the bare Glock, everything else is won in it and gone with it. It answers createShooter() the same as the loadout, `pack` there, and the skins are those of the loadout.
//   pack.give('ak-47'); pack.add('glock-19', 'muzzle', 'suppressor'); pack.has('weapon', 'ak-47'); pack.reset()
//   pack.on(id => ...)   // something was won or all of it is gone, id = the new weapon, null = something else
// A weapon goes to its slot instead of the one that was there, that one can be given again. Things on it are ids from weapons.js, `what` = sight, muzzle, grip or rail. What data/shown.js hides is not given, but for what it names in FOR_ZOMBIES. No DOM here
import { offeredDead } from '../data/shown.js';
import { createLoadout, loadout, slotOf } from '../range/loadout.js';
import { carried } from '../range/weapons.js';

export const BASE = 'glock-19';

export function createPack(all = carried, own = loadout, shown = offeredDead) {
  const heard = new Set(), won = new Set(), key = (kind, id) => `${kind}:${id}`, has = (kind, id) => kind === 'weapon' && id === BASE || won.has(key(kind, id));
  const empty = () => createLoadout(all, null, has, (kind, id, weapon) => kind === 'weapon' && id === BASE || shown(kind, id, weapon));   // not kept anywhere
  let now = empty();
  const tell = id => { for (const f of heard) f(id); };
  return {
    has, shown,
    weapon: slot => now.weapon(slot), weapons: () => now.weapons(), options: (id, what) => now.options(id, what), may: (what, id, weapon) => now.may(what, id, weapon), fitted: (id, what) => now.fitted(id, what),
    painted: id => own.painted(id),
    fit: (id, what, option) => now.fit(id, what, option),   // the player takes on or off what was won already, the hands do it
    // false = there is no such weapon, or the player holds it already
    give(id) {
      const kind = all.find(w => w.id === id), slot = kind && slotOf(kind);
      if (!kind || id !== BASE && !shown('weapon', id) || now.weapon(slot)?.id === id) return false;
      won.add(key('weapon', id)); now.pick(slot, id);
      tell(id);
      return true;
    },
    // Puts it on the weapon at once. false = it does not fit, or it is there already
    add(id, what, option) {
      if (!now.options(id, what).some(o => o.id === option) || now.fitted(id, what) === option) return false;
      won.add(key(what, option)); now.fit(id, what, option);
      tell(null);
      return true;
    },
    reset() {
      if (!won.size) return;
      won.clear(); now = empty();
      tell(null);
    },
    on(f) { heard.add(f); return () => heard.delete(f); }
  };
}
