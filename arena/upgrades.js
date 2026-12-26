// What the player gets better at during one game with zombies: the table of it, what is offered and what it all makes together. Only data and arithmetic, runs in Node.
//   const upgrades = createUpgrades(); upgrades.offer(3, 'small'); upgrades.take('fire'); upgrades.sum('fire'); upgrades.harm; upgrades.reset();
// What they do is asked for where it happens, every time anew, so nothing has to be put back after a game. Those that act by themselves are in powers.js
// A new one = an entry here, its texts in lang/cs.js, and somebody who asks for its number, and a picture made by tools/blender/upgrades

const { max } = Math;
// A small offer comes for a level and has common ones, a big one for five waves and a boss and has the rest, so whatever changes how one plays is not common
// gives = numbers one piece of it adds, most = how many pieces there are, rarity = how often it is offered, needs(upgrades) = only offered then, odds = how often it comes next to the others of its rarity, 1 without it, once = used up at once. Weapons and things on them are not here, the merchant sells them, see shop.js. The group cash is about what he is paid with, learn about levels, melee about strikes from near
export const UPGRADES = {
  'hollow-points': { group: 'weapon', rarity: 'common', most: 8, name: 'Hollow points', text: '+10 % weapon damage', gives: { harm: 0.1 } },
  'quick-hands': { group: 'weapon', rarity: 'common', most: 5, name: 'Quick hands', text: 'Reload 10 % faster', gives: { reload: 0.1 } },
  'extended-magazine': { group: 'weapon', rarity: 'common', most: 5, name: 'Extended magazine', text: '+20 % rounds in magazines', gives: { rounds: 0.2 } },
  'steady-grip': { group: 'weapon', rarity: 'common', most: 5, name: 'Steady grip', text: '15 % less recoil', gives: { steady: 1 } },
  'deep-pockets': { group: 'weapon', rarity: 'common', most: 4, name: 'Deep pockets', text: 'Carry 25 % more rounds', gives: { carry: 0.25 } },
  'thrifty-hands': { group: 'weapon', rarity: 'common', most: 2, name: 'Thrifty hands', text: 'Reloading keeps half of the rounds left', gives: { thrift: 0.5 } },
  'full-crates': { group: 'weapon', rarity: 'common', most: 4, name: 'Full crates', text: 'Boxes have 25 % more rounds', gives: { box: 0.25 } },
  'supply-line': { group: 'weapon', rarity: 'common', most: 4, name: 'Supply line', text: 'Boxes of rounds come 20 % sooner', gives: { sooner: 0.2 } },
  'scrounger': { group: 'weapon', rarity: 'common', most: 5, name: 'Scrounger', text: '6 % of zombies you kill have rounds', gives: { loot: 0.06 } },
  'headhunter': { group: 'weapon', rarity: 'common', most: 3, name: 'Headhunter', text: 'Killing by a head shot saves a round', gives: { heads: 1 } },
  'resupply': { group: 'weapon', rarity: 'common', most: 20, odds: 2, once: true, name: 'Resupply', text: 'All your rounds back, once', gives: { stock: 1 }, needs: up => up.poor },
  'lucky-chamber': { group: 'weapon', rarity: 'rare', most: 3, name: 'Lucky chamber', text: '10 % of shots cost no round', gives: { free: 0.1 } },
  'last-word': { group: 'weapon', rarity: 'rare', most: 1, name: 'Last word', text: 'The last round in a weapon hurts 3× more', gives: { last: 2 } },
  'air-drop': { group: 'weapon', rarity: 'rare', most: 2, name: 'Air drop', text: 'Two magazines after every wave', gives: { drop: 2 } },
  'looter': { group: 'weapon', rarity: 'rare', most: 2, name: 'Looter', text: 'Killing by hand or foot gives rounds', gives: { looting: 0.3 } },
  'piercing': { group: 'weapon', rarity: 'rare', most: 3, name: 'Piercing rounds', text: 'Bullets go through zombies', gives: { pierce: 1 } },

  'fire': { group: 'ammo', rarity: 'rare', most: 3, name: 'Incendiary rounds', text: 'Shots set zombies on fire', gives: { fire: 1 } },
  'shock': { group: 'ammo', rarity: 'rare', most: 3, name: 'Electric rounds', text: 'Shots jump to one more zombie', gives: { shock: 1 } },
  'blast': { group: 'ammo', rarity: 'epic', most: 3, name: 'Explosive rounds', text: 'Some shots explode', gives: { blast: 1 } },

  'thick-skin': { group: 'body', rarity: 'common', most: 8, name: 'Thick skin', text: '+10 health', gives: { health: 10 } },
  'padding': { group: 'body', rarity: 'common', most: 5, name: 'Padding', text: 'Zombies hurt you 5 % less', gives: { armour: 0.05 } },
  'second-wind': { group: 'body', rarity: 'common', most: 4, name: 'Second wind', text: '25 % of health back after every wave', gives: { mends: 0.25 } },
  'patch-up': { group: 'body', rarity: 'common', most: 20, odds: 2, once: true, name: 'Patch up', text: 'All your health back, once', gives: { cure: 1 }, needs: up => up.wounded },
  'medic': { group: 'body', rarity: 'common', most: 4, name: 'Medic', text: 'First aid heals 25 % more', gives: { aid: 0.25 } },
  'riot-vest': { group: 'body', rarity: 'rare', most: 2, name: 'Riot vest', text: 'Stops one hit in every wave', gives: { shield: 1 } },
  'second-chance': { group: 'body', rarity: 'epic', most: 1, name: 'Second chance', text: 'Get up once when they kill you', gives: { lives: 1 } },

  'light-feet': { group: 'move', rarity: 'common', most: 4, name: 'Light feet', text: 'Move 5 % faster', gives: { speed: 0.05 } },
  'wall-runner': { group: 'move', rarity: 'common', most: 3, name: 'Wall runner', text: 'Run along walls 20 % longer', gives: { wall: 1 } },
  'low-sweep': { group: 'move', rarity: 'rare', most: 1, name: 'Low sweep', text: 'Sliding knocks zombies down', gives: { sweep: 1 } },
  'rebound': { group: 'move', rarity: 'rare', most: 1, name: 'Rebound', text: 'Jumping off a wall loads your weapons', gives: { rebound: 1 } },
  'shockwave': { group: 'move', rarity: 'rare', most: 2, name: 'Shockwave', text: 'Landing a flip throws zombies away', gives: { wave: 1 } },

  'showman': { group: 'style', rarity: 'common', most: 4, name: 'Showman', text: 'Moves protect you half a second longer', gives: { combo: 0.5 } },
  'flow': { group: 'style', rarity: 'common', most: 5, name: 'Flow', text: 'Focus fills 15 % faster', gives: { focus: 0.15 } },
  'steel-toe': { group: 'style', rarity: 'rare', most: 1, name: 'Steel toe', text: 'One kick kills weaker zombies', gives: { boot: 1 } },

  'lucky-charm': { group: 'luck', rarity: 'common', most: 3, name: 'Lucky charm', text: 'Rare upgrades come more often', gives: { luck: 1 } },
  'second-look': { group: 'luck', rarity: 'common', most: 3, name: 'Second look', text: 'Change the offer one more time', gives: { rerolls: 1 } },
  'team-player': { group: 'luck', rarity: 'common', most: 4, name: 'Team player', text: 'Friends get 25 % of the boxes you take', gives: { gift: 0.25 }, needs: up => up.friends },
  'scavenger': { group: 'luck', rarity: 'common', most: 4, name: 'Scavenger', text: '+10 % brass', gives: { brass: 0.1 } },

  'bounty': { group: 'cash', rarity: 'common', most: 5, name: 'Bounty', text: '+15 % cash for zombies', gives: { cash: 0.15 } },
  'skull-money': { group: 'cash', rarity: 'common', most: 4, name: 'Skull money', text: 'Kills by a head shot pay 25 % more', gives: { skulls: 0.25 } },
  'payday': { group: 'cash', rarity: 'common', most: 5, name: 'Payday', text: '+$75 after every wave', gives: { payday: 75 } },
  'haggler': { group: 'cash', rarity: 'common', most: 4, name: 'Haggler', text: 'The merchant is 8 % cheaper', gives: { haggle: 0.08 } },
  'savings': { group: 'cash', rarity: 'rare', most: 2, name: 'Savings', text: '+10 % cash after every wave, $300 at most', gives: { saves: 0.1 } },
  'prize-fighter': { group: 'cash', rarity: 'rare', most: 1, name: 'Prize fighter', text: 'Kills by hand or foot pay double', gives: { fists: 1 } },
  'trophy-hunter': { group: 'cash', rarity: 'rare', most: 2, name: 'Trophy hunter', text: 'Bosses pay twice as much', gives: { trophy: 1 } },

  'quick-learner': { group: 'learn', rarity: 'common', most: 5, name: 'Quick learner', text: '+10 % XP', gives: { xp: 0.1 } },
  'head-count': { group: 'learn', rarity: 'common', most: 4, name: 'Head count', text: 'Kills by a head shot give 20 % more XP', gives: { headxp: 0.2 } },
  'hard-knocks': { group: 'learn', rarity: 'common', most: 4, name: 'Hard knocks', text: 'Kills by hand or foot give 30 % more XP', gives: { fistxp: 0.3 } },
  'homework': { group: 'learn', rarity: 'rare', most: 2, name: 'Homework', text: '30 % of a level after every wave', gives: { homework: 0.3 } },

  'heavy-hands': { group: 'melee', rarity: 'common', most: 6, name: 'Heavy hands', text: '+20 % damage by hand and foot', gives: { blows: 0.2 } },
  'sledgehammer': { group: 'melee', rarity: 'common', most: 3, name: 'Sledgehammer', text: 'Your blows throw zombies 25 % further', gives: { throws: 0.25 } },
  'close-guard': { group: 'melee', rarity: 'common', most: 4, name: 'Close guard', text: '10 % less harm for 3 s after your blow', gives: { guard: 0.1 } },
  'bloodthirst': { group: 'melee', rarity: 'rare', most: 3, name: 'Bloodthirst', text: 'Kills by hand or foot heal 5 health', gives: { drinks: 5 } },
  'adrenaline': { group: 'melee', rarity: 'rare', most: 2, name: 'Adrenaline', text: '+40 % weapon damage 4 s after a melee kill', gives: { fury: 0.4 } },
  'butcher': { group: 'melee', rarity: 'rare', most: 1, name: 'Butcher', text: 'Blows hurt zombies under half health 2× more', gives: { finish: 1 } },
  'wrecking-ball': { group: 'melee', rarity: 'epic', most: 2, name: 'Wrecking ball', text: 'A kill by hand or foot knocks others down', gives: { wreck: 1 } },

  'glass-cannon': { group: 'curse', rarity: 'epic', most: 1, name: 'Glass cannon', text: 'Double damage, half the health', gives: { glass: 1 } },
  'dinner-bell': { group: 'curse', rarity: 'epic', most: 2, name: 'Dinner bell', text: '40 % more zombies, 50 % more points', gives: { crowd: 0.4, points: 0.5 } }
};
// Shares of the offer, and how many times more of it one piece of luck makes
export const RARITY = { common: { odds: 60, luck: 1 }, rare: { odds: 30, luck: 1.35 }, epic: { odds: 10, luck: 1.6 } };
export const SIZES = { small: ['common'], big: ['rare', 'epic'] };
export const FINDS = 0.08;   // chance for each piece of luck that a card of a small offer is one of a big one
export const REROLLS = 1;   // how many times the offer can be changed without any luck

// health = of the player without any of it, wounded() = there is something to heal now, poor() = few rounds are left, friends() = somebody else is in the game
export function createUpgrades({ random = Math.random, health = () => 100, wounded = () => true, poor = () => true, friends = () => true, table = UPGRADES } = {}) {
  const has = new Map();
  let used = 0, last = [];   // rerolls that are gone, ids of the offer that is shown
  const sum = what => { let all = 0; for (const [id, n] of has) all += (table[id].gives?.[what] ?? 0) * n; return all; };
  const levelOf = id => has.get(id) ?? 0, free = id => levelOf(id) < table[id].most && (table[id].needs?.(upgrades) ?? true);
  const card = id => { const { name, text, group, rarity, most } = table[id]; return { id, name, text, group, rarity, level: levelOf(id) + 1, most }; };
  const one = (list, share) => { let r = random() * list.reduce((all, o) => all + share(o), 0); return list.find(o => (r -= share(o)) < 0) ?? list[0]; };
  // The rarity first, then one of it. Whatever is in `without`, and then what belongs to the other size, only when there is nothing else
  function draw(n, size, without = []) {
    const list = [];
    while (list.length < n) {
      const left = Object.keys(table).filter(id => free(id) && !list.includes(id)), kinds = SIZES[size === 'small' && random() < FINDS * sum('luck') ? 'big' : size], fits = id => kinds.includes(table[id].rarity), fresh = id => !without.includes(id);
      const from = [left.filter(id => fits(id) && fresh(id)), left.filter(fits), left].find(l => l.length) ?? [];
      if (!from.length) break;
      const some = Object.entries(RARITY).map(([id, { odds, luck }]) => ({ of: from.filter(k => table[k].rarity === id), odds: odds * luck ** sum('luck') })).filter(r => r.of.length);
      const { of } = one(some, r => r.odds);
      list.push(one(of, id => table[id].odds ?? 1));
    }
    last = list;
    return list.map(card);
  }
  const upgrades = {
    // [{ id, name, text, group, rarity, level: the one the player would have, most }], fewer than n when there is not enough left. size = 'small' or 'big'
    offer: (n = 3, size = 'small') => draw(n, size),
    get rerolls() { return max(0, REROLLS + sum('rerolls') - used); },
    // Another offer, null = it cannot be changed any more
    reroll(n = 3, size = 'small') { if (upgrades.rerolls < 1) return null; used++; return draw(n, size, last); },
    take(id) { if (!table[id] || !free(id)) return false; has.set(id, levelOf(id) + 1); upgrades.onTake?.(id, levelOf(id)); return true; },
    // One piece less, for testing
    drop(id) { const n = levelOf(id); if (!n) return false; if (n > 1) has.set(id, n - 1); else has.delete(id); upgrades.onTake?.('', 0); return true; },
    // The whole table as cards, level = how many the player has, free = it can be taken now. For testing
    get all() { return Object.keys(table).map(id => ({ ...card(id), level: levelOf(id), free: free(id) })); },
    onTake: null,   // (id, how many of it there are now)
    has: levelOf, sum,
    // What the player has as cards, level = how many of it. Without what is used up at once
    get taken() { return [...has].filter(([id]) => !table[id].once).map(([id, level]) => ({ ...card(id), level })); },
    // The same of somebody else in this game, have = { id: how many }
    cards: have => Object.entries(have).filter(([id]) => Object.hasOwn(table, id)).map(([id, level]) => ({ ...card(id), level })),
    reset() { has.clear(); used = 0; last = []; upgrades.onTake?.('', 0); },
    // What it makes together
    get points() { return 1 + sum('points'); },                          // times the points of a kill
    get xp() { return 1 + sum('xp'); },                                  // times the points on the way to a level, the score stays
    get harm() { return (1 + sum('harm')) * 2 ** sum('glass'); },        // times the harm of weapons
    get health() { return Math.round((health() + sum('health')) * 0.5 ** sum('glass')); },
    get hurts() { return 1 - sum('armour'); },                           // share of the harm the player gets
    get reload() { return 1 + sum('reload'); },
    get rounds() { return 1 + sum('rounds'); },
    get wounded() { return wounded(); },
    get friends() { return friends(); }, get poor() { return poor(); },
    get mends() { return sum('mends'); },                                // part of the whole health that comes back after a wave
    get carry() { return 1 + sum('carry'); },                            // times as many rounds beside the weapons
    get box() { return 1 + sum('box'); },                                // times what is in a box of rounds
    get sooner() { return 1 + sum('sooner'); },                          // times as often boxes of rounds come
    get thrift() { return sum('thrift'); },                              // share of the rounds left in a magazine that a reload keeps
    get gift() { return Math.min(1, sum('gift')); },                     // part of a box that the others get too
    get aid() { return 1 + sum('aid'); },                                // times what first aid heals
    get steady() { return 0.85 ** sum('steady'); },                      // share of the recoil that is left
    get speed() { return 1 + sum('speed'); },
    get focus() { return 1 + sum('focus'); },
    get brass() { return 1 + sum('brass'); },
    get crowd() { return 1 + sum('crowd'); }                             // times as many zombies
  };
  return upgrades;
}
