// Levels of one run in the zombie mode: points fill them, each one brings a choice of one of three small upgrades after the wave, a boss one of three big ones. Only data and arithmetic, runs in Node.
//   const levels = createLevels({ upgrades }); levels.update(score); levels.gain(20); levels.prize(); levels.open(); levels.pick(0); levels.swap(); levels.reset();
// What is offered and what it does is up to `upgrades` (arena/upgrades.js): offer(n, size: 'small' or 'big') = [{ id, name, text, rarity, level, most }, ...], take(id), reroll(n, size) = another offer or null, rerolls = how many are left, xp = times as much of the points counts here, 1 without it

// Points from level 1 to 2, and how many more each next one wants. The first wave brings one level even without a combo or a shot into the head, the later ones one or two
export const LEVELS = { first: 150, more: 55, offers: 3 };
export const needOf = level => LEVELS.first + LEVELS.more * (level - 1);

// onUp(level), onOffer(offer) = there is something to choose from, onTake(one)
export function createLevels({ upgrades, onUp = () => {}, onOffer = () => {}, onTake = () => {} }) {
  let level = 1, from = 0, score = 0, seen = 0, extra = 0, small = 0, big = 0, size = 'small', offer = null, age = 0, up = Infinity, done = null;   // score = points of the run and `extra`, which upgrades add to them only here, from = score with which this level began, age = s the offer is seen, up = s since the last level, done = what was taken last
  const show = list => { offer = list?.length ? list : null; age = 0; if (offer) onOffer(offer); else small = big = 0; };   // the player has everything
  const levels = {
    get level() { return level; },
    get share() { return Math.min(1, (score - from) / needOf(level)); },   // 0 to 1, how much of this level is done
    get waiting() { return small + big; },   // how many upgrades are to be chosen
    get offer() { return offer; },       // null, or what can be chosen now
    get size() { return size; },         // of that offer, 'small' or 'big'
    get swaps() { return upgrades.rerolls ?? 0; },
    get taken() { return upgrades.taken ?? []; },
    get done() { return done; },         // { one, i, of } = the upgrade taken last, which card of how many it was
    get age() { return age; }, get up() { return up; },
    // The whole score of this run, dt = s since the last time
    update(points, dt = 0) {
      extra += Math.max(0, points - seen) * ((upgrades.xp ?? 1) - 1); seen = points;
      score = points + extra; age += dt; up += dt;
      while (score - from >= needOf(level)) { from += needOf(level); level++; small++; up = 0; onUp(level); }
    },
    // So many points more that only levels count, the next update() adds them
    gain(n) { extra += n; },
    // Somebody comes to others who are further: so many small upgrades at once
    lend(n) { small += n; },
    // Levels without points, for testing
    raise(n = 1) { for (let i = 0; i < n; i++) { from = score; level++; small++; up = 0; onUp(level); } },
    // A boss is down: one big upgrade more, it is chosen before the small ones
    prize() { big++; },
    // The fight is over for a while: asks for what was earned. true = something can be chosen
    open() { if (!offer && small + big) { size = big ? 'big' : 'small'; show(upgrades.offer(LEVELS.offers, size)); } return !!offer; },
    pick(i) {
      const one = offer?.[i];
      if (!one) return false;
      done = { one, i, of: offer.length }; offer = null;
      if (size === 'big') big--; else small--;
      upgrades.take(one.id); onTake(one);
      return true;
    },
    // Others instead of these, false = none are left
    swap() {
      const other = offer && levels.swaps > 0 ? upgrades.reroll(LEVELS.offers, size) : null;
      if (!other?.length) return false;
      show(other);
      return true;
    },
    reset() { level = 1; from = score = seen = extra = small = big = age = 0; offer = done = null; up = Infinity; }
  };
  return levels;
}
