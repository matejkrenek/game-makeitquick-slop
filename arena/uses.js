// Things of a map that a player works with a key, such as a door: the nearest one in reach says what the key does, and all games see the same. No three.js here, runs in Node
//   A map returns `uses` from its build(), a list of { at: [x, z], reach: m along the ground, state: a whole number up to 9, says(): 'Open' = what the key does now, set(state, quick): quick = at once and without a sound,
//     may(person)? = false: not now, next()? = the state after a press, otherwise 0 and 1 take turns, forced(dt, zombies, people)? = a state somebody else brought it to or null, asked only in the game that moves the zombies,
//     opened(on)? = the way through it is free while zombies look for theirs }. What moves is moved by update() of the map, also its walls
//   const uses = createUses({ list: () => place.made?.uses, tell: (i, to) => {} });   uses.near(person) = the thing or null;   uses.press(thing);   uses.watch(dt, zombies, people);   uses.hear(i, to);   uses.states;   uses.follow(states of the host, quick)
const { cos, hypot, sin } = Math, AHEAD = 0.45, CLOSE = 0.75, TRUST = 1.5;   // how far to the side it may be from where one looks, m within which that does not matter, s after a change here before the states of the host count for that thing

export function createUses({ list, tell = () => {} }) {
  const all = () => list() ?? [], fresh = new Map(), first = new WeakMap();
  const turn = (thing, to, quick = false) => { if (!first.has(thing)) first.set(thing, thing.state); if (thing.state !== to) thing.set(to, quick); };
  const change = (thing, to) => { if (thing.state === to) return; turn(thing, to); fresh.set(thing, TRUST); tell(all().indexOf(thing), to); };
  return {
    near(person) {
      const { position: p, yaw } = person;
      let best = null, least = Infinity;
      for (const thing of all()) {
        const x = thing.at[0] - p.x, z = thing.at[1] - p.z, far = hypot(x, z);
        if (far > thing.reach || far >= least || far > CLOSE && (-sin(yaw) * x - cos(yaw) * z) / far < AHEAD || thing.may?.(person) === false) continue;
        best = thing; least = far;
      }
      return best;
    },
    press(thing) { change(thing, thing.next?.() ?? (thing.state ? 0 : 1)); },
    watch(dt, zombies, people) { for (const thing of all()) { const to = thing.forced?.(dt, zombies, people) ?? null; if (to !== null) change(thing, to); } },
    // Somebody else did it
    hear(i, to) { const thing = all()[i]; if (!thing) return; turn(thing, to); fresh.set(thing, TRUST); },
    get states() { return all().map(thing => thing.state); },
    follow(states, quick = false) { all().forEach((thing, i) => { if (Number.isInteger(states[i]) && (quick || !fresh.has(thing))) turn(thing, states[i], quick); }); },
    update(dt) { for (const [thing, left] of fresh) if (left > dt) fresh.set(thing, left - dt); else fresh.delete(thing); },
    // As it was made, for a new game
    reset() { fresh.clear(); for (const thing of all()) if (first.has(thing)) turn(thing, first.get(thing), true); },
    // For the time of f() the ways through all of them are free
    opened(f) { const mine = all().filter(thing => thing.opened); for (const thing of mine) thing.opened(true); f(); for (const thing of mine) thing.opened(false); }
  };
}
