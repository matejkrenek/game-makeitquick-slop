// Cash of one game with zombies and the merchant who takes it: what a kill pays, what is sold for how much, and what the player has bought already. Weapons and things on them come only from here. Only data and arithmetic, runs in Node. The room he stands in is planShop() of maps/plan.js, his figure merchant.js, the page menu/merchant.js
//   const shop = createShop({ pack, all: carried, own: loadout, upgrades });   shop.earns(kind, { how: 'head' });   shop.after();   shop.reset();
//   shop.goods('weapon')   // [{ id, name, price, mine, on, text }] of this shelf for the chosen weapon;   shop.deal('weapon', 'ak-47')   // 'bought', 'on', 'off', or '' = not enough cash
// What was bought stays until the end of the game: another weapon or thing in its place costs nothing to change back. Skins are those the player owns in the collection, they cost nothing and stay on after the game too.
// What data/shown.js hides is not sold. A new weapon or thing is there by itself, its price by how rare it is (collection/tiers.js), a line in GUNS says another one and what it is good for
import { tierOf } from '../collection/items.js';
import { FITS, SLOTS, slotOf } from '../range/loadout.js';
import { BASE } from './pack.js';

export const GUNS = {
  [BASE]: { price: 0, text: 'The one you came with' },
  'pump-shotgun': { price: 1200, text: 'Nine pellets at once, best up close' },
  'mac-10': { price: 1400, text: 'Thirty rounds in no time' },
  'mp5': { price: 1500, text: 'Calm bursts that land in heads' },
  'colt-1911': { price: 800, text: 'Seven shots, each harder than of a Glock' },
  'desert-eagle': { price: 1300, text: 'A much stronger pistol instead of yours' },
  'r8-revolver': { price: 1200, text: 'A strong revolver instead of your pistol' },
  'ssg10': { price: 1600, text: 'One hard shot goes through more of them' },
  'm79': { price: 3000, text: 'One grenade blows up a crowd, stand back' },
  'm249': { price: 3600, text: 'A hundred rounds before you reload' },
  'svd': { price: 3000, text: 'Hard shots, one after another' },
  'saiga-12': { price: 2400, text: 'Eight shells without pumping, clears a hall' },
  'ak-47': { price: 2200, text: 'Automatic rifle, goes through zombies' },
  'm4': { price: 2200, text: 'Quick automatic rifle, steady and accurate' }
};
const OTHER = [600, 700, 900, 1500, 2200, 3000], THINGS = [200, 300, 450, 700, 900, 1200];   // $ by the tier of a weapon that is not in GUNS, and of a thing on one
export const CASH = { helped: 0.5, step: 10, saves: 300 };   // share for a zombie somebody else killed, prices are whole tens, $ that savings bring at most after one wave
const SHELVES = { weapon: 'Weapons', sight: 'Sight', muzzle: 'Muzzle', grip: 'Grip', rail: 'Laser & light', finish: 'Skin' };
const { min, round } = Math;

// own = the loadout with the skins, say(option, data of the weapon) = what a thing does in words, fits() = the hands have to put on what is chosen now
export function createShop({ pack, all, own, upgrades, say = () => '', fits = () => {} }) {
  let cash = 0, earned = 0;
  const get = n => { cash += n; earned += n; return n; };
  const price = (what, id) => { const base = what === 'finish' ? 0 : what === 'weapon' ? GUNS[id]?.price ?? OTHER[tierOf(what, id)] : THINGS[tierOf(what, id)]; return CASH.step * round(base * (1 - min(0.6, upgrades.sum('haggle'))) / CASH.step); };
  const shop = {
    gun: BASE,   // the weapon things and skins go on
    get cash() { return cash; }, get earned() { return earned; },   // now, and in the whole game
    // A zombie is down: how = 'head', 'melee' or whatever else finishOf() says, helped = somebody else finished it. Returns how much it was
    earns({ points, boss = false }, { how = '', helped = false } = {}) {
      const more = 1 + upgrades.sum('cash') + (how === 'head' ? upgrades.sum('skulls') : 0) + (how === 'melee' ? upgrades.sum('fists') : 0) + (boss ? upgrades.sum('trophy') : 0);
      return get(round(points * more * (helped ? CASH.helped : 1)));
    },
    // After a wave
    after() { return get(upgrades.sum('payday') + round(min(CASH.saves, cash * upgrades.sum('saves')))); },
    gift: n => get(n),
    // The weapons in the hands, one of them is the one things go on
    get guns() { return pack.weapons(); },
    get kind() { return shop.guns.find(w => w.id === shop.gun) ?? shop.guns[0]; },
    // What he has for this player now: [{ id, name }]
    get shelves() { return Object.entries(SHELVES).filter(([what]) => what === 'weapon' || shop.goods(what).length).map(([id, name]) => ({ id, name })); },
    goods(what) {
      if (what === 'weapon') return Object.keys(SLOTS).flatMap(slot => all.filter(w => slotOf(w) === slot && (w.id === BASE || pack.shown('weapon', w.id)))).map(w => ({ what, id: w.id, name: w.name, picture: w.id, price: price(what, w.id), mine: pack.has(what, w.id), on: pack.weapon(slotOf(w))?.id === w.id, text: GUNS[w.id]?.text ?? 'A new weapon' }));
      const gun = shop.kind;
      if (what === 'finish') {
        const now = Object.values(own.painted(gun.id)), some = own.options(gun.id, what).filter(o => own.may(what, o.id));
        return !some.length ? [] : [{ id: null, name: 'Factory' }, ...some].map(({ id, name }) => ({ what, id, name, picture: id && `finish-${id}`, price: 0, mine: true, on: now.every(on => on === id), text: '' }));
      }
      return pack.options(gun.id, what).map(o => ({ what, id: o.id, name: o.name, picture: `${what}-${o.id}`, price: price(what, o.id), mine: pack.has(what, o.id), on: pack.fitted(gun.id, what) === o.id, text: say(o, gun.data) || (what === 'sight' ? 'Easier to aim' : what === 'rail' ? 'Light in the dark' : 'Steadier') }));
    },
    // The only thing one does with something on a shelf: buys it, takes it or puts it on, or takes it off
    deal(what, id) {
      const one = shop.goods(what).find(o => o.id === id);
      if (!one || one.on && (what === 'weapon' || what === 'finish')) return '';
      if (what === 'finish') { own.paint(shop.kind.id, id); fits(); return 'on'; }
      if (one.on) { pack.fit(shop.kind.id, what, null); fits(); return 'off'; }
      if (!one.mine && one.price > cash) return '';
      if (!one.mine) cash -= one.price;
      if (what === 'weapon') { pack.give(id); shop.gun = id; } else pack.add(shop.kind.id, what, id);
      return one.mine ? 'on' : 'bought';
    },
    // For testing: as if it had been paid
    free(what, id) { const one = shop.goods(what).find(o => o.id === id); if (one && !one.on) { cash += one.mine ? 0 : one.price; shop.deal(what, id); } },
    reset() { cash = earned = 0; shop.gun = BASE; }
  };
  return shop;
}
