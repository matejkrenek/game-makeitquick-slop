// What the player has: brass, the money of the game, and things from crates. Remembered in this browser. Nothing here is ever for real money.
//   collection.owns('gloves', 'viper'); collection.earn(30); const item = collection.open()   // null when there is not enough brass or nothing is left
//   collection.on(() => ...)   // after every change
// A crate is paid and its thing is kept at once, before anything is shown, so nothing is lost when the page is closed meanwhile. Nothing comes twice
import { idOf } from './items.js';
import { CRATE, SURE, TIERS, WEIGHT } from './tiers.js';

const KEY = 'collection', whole = n => Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;

export function createCollection(items, store = globalThis.localStorage) {
  const known = new Map(items.map(i => [i.id, i])), heard = new Set();
  let brass = 0, opened = 0, dry = 0, own = new Set();   // dry = crates since the last epic or better one
  // Before every change too: the game may be open twice
  function read() {
    let kept = null;
    try { kept = JSON.parse(store.getItem(KEY)); } catch {}
    if (!kept || typeof kept !== 'object') return;
    brass = whole(kept.brass); opened = whole(kept.opened); dry = whole(kept.dry);
    own = new Set(Array.isArray(kept.own) ? kept.own.filter(id => typeof id === 'string') : []);   // also what this version does not know, another one may
  }
  function changed() { try { store.setItem(KEY, JSON.stringify({ brass, opened, dry, own: [...own] })); } catch {} for (const f of heard) f(); }
  read();

  // What may come now: not what the player has, and nothing for a weapon he does not have
  const has = id => !known.has(id) || own.has(id), waiting = () => items.filter(i => !own.has(i.id) && (!i.takes || i.takes.some(w => has(idOf('weapon', w)))));
  // A tier by its odds. One with nothing left gives its share to the nearest one, rather to the better
  function draw(random) {
    const left = waiting(), full = TIERS.map((t, n) => left.some(i => i.tier === n));
    if (!left.length) return null;
    const least = dry + 1 >= SURE.within && full.some((yes, n) => yes && n >= SURE.tier) ? SURE.tier : 0, from = TIERS.slice(least);
    let at = random() * from.reduce((sum, t) => sum + t.odds, 0), tier = least;
    while (tier < TIERS.length - 1 && (at -= TIERS[tier].odds) >= 0) tier++;
    const near = [...TIERS.keys()].filter(n => full[n] && n >= least).sort((a, b) => Math.abs(a - tier) - Math.abs(b - tier) || b - a)[0];
    const list = left.filter(i => i.tier === near), weight = i => WEIGHT[i.kind] ?? 1;
    at = random() * list.reduce((sum, i) => sum + weight(i), 0);
    return list.find(i => (at -= weight(i)) < 0) ?? list.at(-1);
  }
  return {
    items, get price() { return CRATE.price; },
    get brass() { return brass; }, get opened() { return opened; },
    get crates() { return Math.floor(brass / CRATE.price); },   // for how many there is brass
    get sure() { return Math.max(1, SURE.within - dry); },   // in how many crates epic or better comes at the latest
    get done() { return !waiting().length; },
    item: (kind, value) => known.get(idOf(kind, value)) ?? null,
    // What no crate holds everybody has
    owns: (kind, value) => has(idOf(kind, value)),
    // How many of a tier: [has, all]
    count(tier) { const all = items.filter(i => i.tier === tier); return [all.filter(i => own.has(i.id)).length, all.length]; },
    earn(n) { if (!(n = whole(n))) return 0; read(); brass += n; changed(); return n; },
    open(random = Math.random) {
      read();
      const item = brass >= CRATE.price ? draw(random) : null;
      if (!item) return null;
      brass -= CRATE.price; opened++; dry = item.tier >= SURE.tier ? 0 : dry + 1; own.add(item.id);
      changed();
      return item;
    },
    give(id) { if (!known.has(id) || own.has(id)) return; read(); own.add(id); changed(); },   // for tests and tools
    // Everything that is kept, for the debug menu: { brass, opened, dry, own: ids }. put() changes what it gets, the rest stays
    get all() { return { brass, opened, dry, own: [...own] }; },
    put(next) { read(); ({ brass, opened, dry } = { brass, opened, dry, ...next }); if (next.own) own = new Set(next.own); changed(); },
    on(f) { heard.add(f); return () => heard.delete(f); }
  };
}
