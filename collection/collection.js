// What the player has: brass, the money of the game, and things from crates. Remembered in this browser. Nothing here is ever for real money.
//   collection.owns('gloves', 'viper'); collection.earn(30); const item = collection.open()   // null when there is not enough brass or nothing is left
//   collection.on(() => ...)   // after every change
// A crate is paid and its thing is kept at once, before anything is shown, so nothing is lost when the page is closed meanwhile. A thing the player already has may come again, then it is paid back with some brass (AGAIN in tiers.js)
import { idOf } from './items.js';
import { AGAIN, CRATE, SURE, TIERS, WEIGHT } from './tiers.js';

const KEY = 'collection', whole = n => Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;

// shown(kind, value) = false for a weapon or an attachment: no crate has it, nor what fits only hidden weapons. Who has it keeps it
export function createCollection(items, store = globalThis.localStorage, shown = () => true) {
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

  // What may come now: nothing for a weapon the player does not have. waiting = what of it is new
  const has = id => !known.has(id) || own.has(id), offered = i => shown(i.kind, i.value) && (!i.takes || i.takes.some(w => shown('weapon', w))), coming = () => items.filter(i => offered(i) && (!i.takes || i.takes.some(w => shown('weapon', w) && has(idOf('weapon', w))))), waiting = () => coming().filter(i => !own.has(i.id));
  // A tier by its odds. One with nothing in it gives its share to the nearest one, rather to the better. null = the player has everything, so a crate would only cost brass
  function draw(random) {
    if (!waiting().length) return null;
    const all = coming(), full = TIERS.map((t, n) => all.some(i => i.tier === n));
    const least = dry + 1 >= SURE.within && full.some((yes, n) => yes && n >= SURE.tier) ? SURE.tier : 0, from = TIERS.slice(least);
    let at = random() * from.reduce((sum, t) => sum + t.odds, 0), tier = least;
    while (tier < TIERS.length - 1 && (at -= TIERS[tier].odds) >= 0) tier++;
    const near = [...TIERS.keys()].filter(n => full[n] && n >= least).sort((a, b) => Math.abs(a - tier) - Math.abs(b - tier) || b - a)[0];
    const list = all.filter(i => i.tier === near), weight = i => (WEIGHT[i.kind] ?? 1) * (own.has(i.id) ? AGAIN.odds : 1);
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
    // Everything crates hold, without what is hidden. Some of it comes only to who has the weapon for it
    get inside() { return items.filter(offered); },
    // How many of a tier: [has, all], without what is hidden
    count(tier) { const all = items.filter(i => i.tier === tier && offered(i)); return [all.filter(i => own.has(i.id)).length, all.length]; },
    earn(n) { if (!(n = whole(n))) return 0; read(); brass += n; changed(); return n; },
    // What came: an item and again = the player already had it, back = brass that was paid for it then
    open(random = Math.random) {
      read();
      const item = brass >= CRATE.price ? draw(random) : null;
      if (!item) return null;
      const again = own.has(item.id), back = again ? AGAIN.pays : 0;
      brass += back - CRATE.price; opened++; dry = item.tier >= SURE.tier ? 0 : dry + 1; own.add(item.id);
      changed();
      return { ...item, again, back };
    },
    give(id) { if (!known.has(id) || own.has(id)) return; read(); own.add(id); changed(); },   // for tests and tools
    // Everything that is kept, for the debug menu: { brass, opened, dry, own: ids }. put() changes what it gets, the rest stays
    get all() { return { brass, opened, dry, own: [...own] }; },
    put(next) { read(); ({ brass, opened, dry } = { brass, opened, dry, ...next }); if (next.own) own = new Set(next.own); changed(); },
    on(f) { heard.add(f); return () => heard.delete(f); }
  };
}
