// Rounds the player has with them against zombies and when boxes of rounds and first aid come. Only numbers, runs in Node. Where the boxes lie and how they look is in boxes.js
//   const supply = shooter.supply = createSupply();   supply.left(kind); supply.set(kind, n); supply.add([kind, other]); supply.reset();   kind = an entry of range/weapons.js
//   const need = createNeed();   need.killed(health);   for (const { what, near } of need.update(dt, {...})) ...   // a box should appear now
// A new weapon needs nothing here: everything is counted in its magazines, and it comes with its first ones by itself. One with very large ones says in its `supply` how many it gets
const { min, max, round } = Math;

export const SUPPLY = {
  start: 3, box: 2, most: 6,   // magazines beside the weapon at the start, in a box, and the most the player can carry
  share: 0.5,                   // part of a box that a weapon gets which is not in the hand
  every: 1500,                  // health of dead zombies after which another box of rounds comes, so tougher waves bring more of them
  out: 2,                       // boxes of rounds that lie on the map at most
  heals: 0.4, rest: 60          // part of the whole health in a first aid kit, s at least between two of them, also when a new wave begins
};
const LOW = 0.5, POOR = 1, SOON = 2;   // health under which another first aid kit comes, magazines for all weapons together under which rounds come at once, s it takes

// Rounds that count as one magazine. A weapon that takes a single one says how many it is instead
export const packOf = ({ full, pack = full }) => pack;

export function createSupply() {
  const has = new Map(), of = (kind, what) => kind.supply?.[what] ?? SUPPLY[what], most = kind => Math.round(of(kind, 'most') * supply.more * packOf(kind));
  const supply = {
    more: 1, box: 1, keeps: 0,   // for upgrades: times as many rounds the player can carry, and as many in a box, share of those left in a magazine that a reload keeps
    left: kind => has.get(kind.id) ?? of(kind, 'start') * packOf(kind),
    set(kind, n) { has.set(kind.id, max(0, n)); },
    room: kind => max(0, most(kind) - supply.left(kind)),
    // A box for these weapons, the first one is in the hand, part = how much of the box. Returns how many rounds each of them got
    add: (kinds, part = 1) => kinds.map((kind, i) => { const n = min(supply.room(kind), round(part * of(kind, 'box') * supply.box * packOf(kind) * (i ? SUPPLY.share : 1))); supply.set(kind, supply.left(kind) + n); return n; }),
    reset() { has.clear(); supply.more = supply.box = 1; supply.keeps = 0; }
  };
  return supply;
}

export function createNeed() {
  let dead = 0, poor = 0, calm = 0, begun = false;
  const need = {
    sooner: 1,   // times as often boxes of rounds come, for upgrades
    killed(health) { dead += health * need.sooner; },
    // on = a wave goes on, magazines = all rounds of the player in magazines, health = 0 to 1, ammo and aid = boxes of each that lie there. Returns [{ what: 'ammo' or 'aid', near: it is wanted at once }]
    update(dt, { on, magazines, health, ammo, aid }) {
      const list = [];
      calm = max(0, calm - dt);
      if (on && !begun) { if (!ammo) list.push({ what: 'ammo', near: false }); if (!aid && !calm) { list.push({ what: 'aid', near: false }); calm = SUPPLY.rest; } }
      begun = on;
      if (dead >= SUPPLY.every) { dead -= SUPPLY.every; if (ammo + list.length < SUPPLY.out) list.push({ what: 'ammo', near: false }); }
      // Nobody is left without a round: another box comes as long as none lies there
      poor = magazines < POOR && !ammo && !list.length ? poor + dt : 0;
      if (poor > SOON) { poor = 0; list.push({ what: 'ammo', near: true }); }
      if (on && health < LOW && !aid && !calm && !list.some(p => p.what === 'aid')) { calm = SUPPLY.rest; list.push({ what: 'aid', near: false }); }
      return list;
    },
    reset() { dead = poor = calm = 0; begun = false; need.sooner = 1; }
  };
  return need;
}

// A place on the floor for a box: free on all sides, the player can walk there, not behind a gate and not beside another one. flow = the way of zombies to the player (createFlow), from it is known how far it is
// gates = those of the map, others = [[x, z], ...], near = the player needs it now. Returns [x, z] or null = none was found, then ask again later
const ROUND = 0.4, APART = 6, TRIES = 90;
export function placeFor(flow, { area: { min: lo, max: hi }, gates = [], others = [], near = false, random = Math.random }) {
  const [from, to] = near ? [6, 16] : [10, 34], behind = (x, z) => gates.some(({ at, way }) => { const dx = x - at[0], dz = z - at[1], ahead = dx * way[0] + dz * way[1]; return ahead < 1.5 && ahead > -8 && Math.abs(dx * way[1] - dz * way[0]) < 3; });
  let best = null, off = Infinity;
  for (let i = 0; i < TRIES; i++) {
    const x = lo[0] + random() * (hi[0] - lo[0]), z = lo[1] + random() * (hi[1] - lo[1]);
    if (![[0, 0], [ROUND, 0], [-ROUND, 0], [0, ROUND], [0, -ROUND]].every(([a, b]) => flow.free(x + a, z + b)) || behind(x, z) || others.some(o => Math.hypot(o[0] - x, o[1] - z) < APART)) continue;
    const far = flow.distance(x, z), wrong = max(from - far, far - to, 0);
    if (far === Infinity || wrong >= off) continue;
    best = [x, z]; off = wrong;
    if (!wrong) break;
  }
  return best;
}
