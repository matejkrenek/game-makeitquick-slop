// What the player gets better at during one game with zombies: the table of it, what is offered and what it all makes together. Only data and arithmetic, runs in Node.
//   const upgrades = createUpgrades(); upgrades.offer(3); upgrades.take('fire'); upgrades.sum('fire'); upgrades.harm; upgrades.reset();
// What they do is asked for where it happens, every time anew, so nothing has to be put back after a game. Those that act by themselves are in powers.js
// A new one = an entry here, its texts in lang/cs.js, and somebody who asks for its number

const { max, min, floor } = Math;
// gives = numbers one piece of it adds, most = how many pieces there are, rarity = how often it is offered, needs(upgrades) = only offered then
export const UPGRADES = {
  'hollow-points': { group: 'weapon', rarity: 'common', most: 5, name: 'Hollow points', text: '+20 % weapon damage', gives: { harm: 0.2 } },
  'quick-hands': { group: 'weapon', rarity: 'common', most: 4, name: 'Quick hands', text: 'Reload 20 % faster', gives: { reload: 0.2 } },
  'extended-magazine': { group: 'weapon', rarity: 'common', most: 4, name: 'Extended magazine', text: '+30 % rounds in magazines', gives: { rounds: 0.3 } },
  'steady-grip': { group: 'weapon', rarity: 'common', most: 3, name: 'Steady grip', text: '25 % less recoil', gives: { steady: 1 } },
  'piercing': { group: 'weapon', rarity: 'rare', most: 3, name: 'Piercing rounds', text: 'Bullets go through zombies', gives: { pierce: 1 } },

  'fire': { group: 'ammo', rarity: 'rare', most: 3, name: 'Incendiary rounds', text: 'Shots set zombies on fire', gives: { fire: 1 } },
  'shock': { group: 'ammo', rarity: 'rare', most: 3, name: 'Electric rounds', text: 'Shots jump to one more zombie', gives: { shock: 1 } },
  'blast': { group: 'ammo', rarity: 'epic', most: 3, name: 'Explosive rounds', text: 'Some shots explode', gives: { blast: 1 } },

  'thick-skin': { group: 'body', rarity: 'common', most: 5, name: 'Thick skin', text: '+20 health', gives: { health: 20 } },
  'padding': { group: 'body', rarity: 'common', most: 4, name: 'Padding', text: 'Zombies hurt you 10 % less', gives: { armour: 0.1 } },
  'riot-vest': { group: 'body', rarity: 'rare', most: 2, name: 'Riot vest', text: 'Stops one hit in every wave', gives: { shield: 1 } },
  'second-chance': { group: 'body', rarity: 'epic', most: 1, name: 'Second chance', text: 'Get up once when they kill you', gives: { lives: 1 } },

  'light-feet': { group: 'move', rarity: 'common', most: 3, name: 'Light feet', text: 'Move 10 % faster', gives: { speed: 0.1 } },
  'wall-runner': { group: 'move', rarity: 'common', most: 2, name: 'Wall runner', text: 'Run along walls 40 % longer', gives: { wall: 1 } },
  'low-sweep': { group: 'move', rarity: 'rare', most: 1, name: 'Low sweep', text: 'Sliding knocks zombies down', gives: { sweep: 1 } },
  'rebound': { group: 'move', rarity: 'rare', most: 1, name: 'Rebound', text: 'Jumping off a wall loads your weapons', gives: { rebound: 1 } },
  'shockwave': { group: 'move', rarity: 'rare', most: 2, name: 'Shockwave', text: 'Landing a flip throws zombies away', gives: { wave: 1 } },

  'showman': { group: 'style', rarity: 'common', most: 3, name: 'Showman', text: 'One more second to continue a combo', gives: { combo: 1 } },
  'flow': { group: 'style', rarity: 'common', most: 3, name: 'Flow', text: 'Focus fills 30 % faster', gives: { focus: 0.3 } },
  'steel-toe': { group: 'style', rarity: 'rare', most: 1, name: 'Steel toe', text: 'One kick kills weaker zombies', gives: { boot: 1 } },

  'lucky-charm': { group: 'luck', rarity: 'common', most: 3, name: 'Lucky charm', text: 'Rare upgrades come more often', gives: { luck: 1 } },
  'second-look': { group: 'luck', rarity: 'common', most: 3, name: 'Second look', text: 'Change the offer two more times', gives: { rerolls: 2 } },
  'scavenger': { group: 'luck', rarity: 'common', most: 3, name: 'Scavenger', text: '+25 % brass', gives: { brass: 0.25 } },

  'glass-cannon': { group: 'curse', rarity: 'epic', most: 1, name: 'Glass cannon', text: 'Double damage, half the health', gives: { glass: 1 } },
  'dinner-bell': { group: 'curse', rarity: 'epic', most: 2, name: 'Dinner bell', text: '40 % more zombies, 50 % more points', gives: { crowd: 0.4, points: 0.5 } }
};
// Shares of the offer, and how many times more of it one piece of luck makes
export const RARITY = { common: { odds: 60, luck: 1 }, rare: { odds: 30, luck: 1.35 }, epic: { odds: 10, luck: 1.6 } };
export const REROLLS = 1;   // how many times the offer can be changed without any luck

// health = of the player without any of it
export function createUpgrades({ random = Math.random, health = () => 100, table = UPGRADES } = {}) {
  const has = new Map();
  let used = 0, last = [];   // rerolls that are gone, ids of the offer that is shown
  const sum = what => { let all = 0; for (const [id, n] of has) all += (table[id].gives?.[what] ?? 0) * n; return all; };
  const levelOf = id => has.get(id) ?? 0, free = id => levelOf(id) < table[id].most && (table[id].needs?.(upgrades) ?? true);
  const card = id => { const { name, text, group, rarity, most } = table[id]; return { id, name, text, group, rarity, level: levelOf(id) + 1, most }; };
  // The rarity first, then one of it. Whatever is in `without` only when there is nothing else
  function draw(n, without = []) {
    const list = [];
    while (list.length < n) {
      const left = Object.keys(table).filter(id => free(id) && !list.includes(id)), fresh = left.filter(id => !without.includes(id)), from = fresh.length ? fresh : left;
      if (!from.length) break;
      const some = Object.entries(RARITY).map(([id, { odds, luck }]) => ({ of: from.filter(k => table[k].rarity === id), odds: odds * luck ** sum('luck') })).filter(r => r.of.length);
      let r = random() * some.reduce((all, { odds }) => all + odds, 0);
      const { of } = some.find(({ odds }) => (r -= odds) < 0) ?? some[0];
      list.push(of[min(of.length - 1, floor(random() * of.length))]);
    }
    last = list;
    return list.map(card);
  }
  const upgrades = {
    // [{ id, name, text, group, rarity, level: the one the player would have, most }], fewer than n when there is not enough left
    offer: (n = 3) => draw(n),
    get rerolls() { return max(0, REROLLS + sum('rerolls') - used); },
    // Another offer, null = it cannot be changed any more
    reroll(n = 3) { if (upgrades.rerolls < 1) return null; used++; return draw(n, last); },
    take(id) { if (!table[id] || !free(id)) return false; has.set(id, levelOf(id) + 1); upgrades.onTake?.(id, levelOf(id)); return true; },
    onTake: null,   // (id, how many of it there are now)
    has: levelOf, sum,
    get taken() { return [...has].map(([id, level]) => ({ id, name: table[id].name, level })); },
    reset() { has.clear(); used = 0; last = []; upgrades.onTake?.('', 0); },
    // What it makes together
    get points() { return 1 + sum('points'); },                          // times the points of a kill
    get harm() { return (1 + sum('harm')) * 2 ** sum('glass'); },        // times the harm of weapons
    get health() { return Math.round((health() + sum('health')) * 0.5 ** sum('glass')); },
    get hurts() { return 1 - sum('armour'); },                           // share of the harm the player gets
    get reload() { return 1 + sum('reload'); },
    get rounds() { return 1 + sum('rounds'); },
    get steady() { return 0.75 ** sum('steady'); },                      // share of the recoil that is left
    get speed() { return 1 + sum('speed'); },
    get focus() { return 1 + sum('focus'); },
    get brass() { return 1 + sum('brass'); },
    get crowd() { return 1 + sum('crowd'); }                             // times as many zombies
  };
  return upgrades;
}
