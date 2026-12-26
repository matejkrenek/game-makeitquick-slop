// The way between floors of a map that has a lift, see arena/maps/lift.js: its doors, the ride and what is made meanwhile. The cabin stands at the same place on every floor, so the player only stands in it while everything around is changed behind closed doors.
// With more players all who stand have to be in it, or it goes with those who are after PATIENCE and takes the rest along. led() = another game says when it goes: then this one only waits behind the shut doors for go()
//   const journey = createJourney({ people: () => [person], others: () => enemies.live, build: seed => a promise of the next floor, arrive: async floor => {}, say, onFloor: n => {} });
//   journey.begin(place);  journey.start(ride);  journey.call();  journey.go(floor, seed);  journey.update(dt);  journey.open = it waits for the player;  journey.busy = the next wave has to wait
import { SOUTH } from './maps/plan.js';

const { min, max, sin, PI } = Math;
export const DOORS = 1.15, RIDE = 4.2, LINGER = 1.2, PATIENCE = 40;   // s the doors take, the shortest ride, s they stay open after the player left, s the lift waits for everybody
export const AT = [0, 1.25, SOUTH];   // where the player is shown the way to
const smooth = k => k * k * (3 - 2 * k);

export function createJourney({ people, led = () => false, others, build, arrive, say, onFloor = () => {}, onRide = () => {}, may = () => true }) {
  let lift = null, number = null, state = 'none', k = 1, t = 0, called = false, asked = 0, floor = 1, next = null, hum = 0, turn = 0;   // k = how far the doors are open
  const at = { x: AT[0], y: AT[1], z: AT[2] }, set = v => { k = v; lift.open = smooth(k); }, inside = () => people().some(p => lift.inside(p.position)), between = () => people().some(p => lift.between(p.position)), ready = () => { const all = people(), n = all.filter(p => lift.inside(p.position)).length; return n > 0 && (n === all.length || asked > PATIENCE); };
  const move = to => { if (state === to) return; state = to; t = 0; if (to === 'opening' || to === 'closing') say('lift-door', { way: to === 'opening' ? 'open' : 'close' }, at); };
  async function ride(seed = 1 + Math.floor(Math.random() * 1e9)) {
    const mine = ++turn;
    state = 'ride'; t = 0; hum = 0; onRide(floor, seed);
    say('lift-start', { force: 1 }, at);
    try {
      const it = await build(seed);
      if (mine !== turn) { it?.leave?.(); return; }
      next = it;
    } catch (e) { console.error(e); if (mine === turn) next = 'here'; }   // the same floor again is better than a lift that never opens
  }
  async function land() {
    const it = next, mine = turn; next = null; state = 'landing';
    if (it !== 'here') await arrive(it);
    if (mine !== turn) return;
    number.show(String(floor)); lift.call(false);
    say('lift-bell', { force: 1 }, at);
    onFloor(floor);
    move('opening');
  }
  const journey = {
    get there() { return !!lift; }, get floor() { return floor; }, get state() { return state; },
    get open() { return called && (state === 'open' || state === 'opening'); },
    get busy() { return !!lift && (called || state === 'ride' || state === 'landing'); },
    get riding() { return state === 'ride' || state === 'landing'; },
    // Another place around the player. Zombies look for their ways while the doors are open, so whoever calls this does it before enemies.enter()
    begin(place) {
      lift = place.made?.lift ?? null; number = place.made?.number ?? null;
      if (!lift) { state = 'none'; called = false; turn++; return; }
      set(state === 'landing' ? 0 : 1);
    },
    // For the time of f() the doors are open for whoever looks for ways
    opened(f) { if (!lift) return f(); const was = k; set(1); f(); set(was); },
    // A new game: the player stands in the lift. ride = to a floor that nobody has seen yet, otherwise the doors only open
    start(go) {
      turn++; floor = 1; called = false; next = null;
      if (!lift) return;
      set(0); number.show('1'); lift.call(false);
      if (go) ride(); else { state = 'shut'; t = 0; move('opening'); }
    },
    // Up at once, whoever stands where: to the floor `n` that is made from `seed`, which is what onRide(n, seed) said to somebody else
    go(n, seed) { if (!lift) return; floor = n; called = false; next = null; set(0); ride(seed); },
    // This player comes to others who are on the floor `n` already
    land(n) { floor = n; if (lift) number.show(String(n)); },
    // Before a game it only stands there, open
    rest() { turn++; called = false; next = null; if (lift) { set(1); state = 'none'; lift.call(false); } },
    // The boss is dead: up
    call() { if (!lift) return; called = true; asked = 0; lift.call(true); say('lift-bell', { force: 1 }, at); move('opening'); },
    update(dt) {
      if (!lift || state === 'none') return;
      t += dt; if (called) asked += dt;
      if (state === 'shut' && !called && inside()) move('opening');   // somebody who came later
      if (state === 'opening') { set(min(1, k + dt / DOORS)); if (k === 1) move('open'); }
      else if (state === 'open') {
        const free = !between() && !others().some(o => lift.inside(o.position) || lift.between(o.position));
        if (called ? may() && ready() && free && t > 0.5 : !inside() && free && t > LINGER) move('closing');
        else if (!called && inside()) t = 0;
      } else if (state === 'closing') {
        if (between() || (called ? !ready() : inside())) { move('opening'); return; }
        set(max(0, k - dt / DOORS));
        if (k) return;
        if (called) { if (led()) return; called = false; floor++; ride(); } else move('shut');
      } else if (state === 'ride') {
        // The number changes on the way and the cabin hums
        if ((hum -= dt) < 0) { hum = 0.9; say('lift-hum', { force: min(1, t) }, at); }
        number.show(t % 0.5 < 0.25 ? '↑' : String(floor));
        if (next && t > RIDE) land();
      }
      if (journey.riding) lift.light.intensity = lift.dim * (0.9 + 0.1 * sin(t * 2 * PI * 7));
    }
  };
  return journey;
}
