// The way between floors of a map that has a lift, see arena/maps/lift.js: its doors, the ride and what is made meanwhile. The cabin stands at the same place on every floor, so the player only stands in it while everything around is changed behind closed doors.
// With more players all who stand have to be in it, or it goes with those who are after PATIENCE and takes the rest along. led() = another game says when it goes: then this one only waits behind the shut doors for go()
//   const journey = createJourney({ people: () => [person], others: () => enemies.live, build: seed => a promise of the next floor, arrive: async floor => {}, say, onFloor: n => {} });
// Between two floors it may stop somewhere else: stop() = the number that place is made from, 0 = the next floor. That one has no number of its own, and there the lift does not take along who is still busy: PATIENCE runs only while somebody waits in it
// pick(n) = the number a new n-th floor is made from
//   journey.begin(place);  journey.start(ride);  journey.call();  journey.go(floor, seed);  journey.update(dt);  journey.open = it waits for the player;  journey.high = it stands too high for the first floor of a new game;  journey.busy = the next wave has to wait
import { SOUTH, isShop } from './maps/plan.js';

const SPEED = 2.7, SOFT = 1, BRAKE = 1.5, STOREY = 3.6;   // m/s of the ride, s until it goes that fast, s it takes to stop, m between floors, SHAFT in arena/maps/lift.js

const { min, max, sin, PI } = Math;
export const DOORS = 1.15, RIDE = 4.2, LINGER = 1.2, PATIENCE = 40, SHOPPING = 60;   // s the doors take, the shortest ride, s they stay open after the player left, s the lift waits for everybody, and for those who are busy at a stop
export const AT = [0, 1.25, SOUTH];   // where the player is shown the way to
const smooth = k => k * k * (3 - 2 * k);

export function createJourney({ people, led = () => false, others, build, arrive, say, feel = () => {}, onFloor = () => {}, onRide = () => {}, may = () => true, stop = () => 0, pick = () => 1 + Math.floor(Math.random() * 1e9) }) {
  let lift = null, number = null, state = 'none', k = 1, t = 0, called = false, asked = 0, floor = 1, next = null, hum = 0, turn = 0, gone = 0, brake = null, scare = 0, stopped = false;   // k = how far the doors are open
  const at = { x: AT[0], y: AT[1], z: AT[2] }, set = v => { k = v; lift.open = smooth(k); }, inside = () => people().some(p => lift.inside(p.position)), between = () => people().some(p => lift.between(p.position)), ready = () => { const all = people(), n = all.filter(p => lift.inside(p.position)).length; return n > 0 && (n === all.length || asked > (stopped ? SHOPPING : PATIENCE)); };
  const show = () => number.show(stopped ? '$' : String(floor));
  const move = to => { if (state === to) return; state = to; t = 0; if (to === 'opening' || to === 'closing') say('lift-door', { way: to === 'opening' ? 'open' : 'close' }, at); };
  async function ride(seed = pick(floor)) {
    const mine = ++turn;
    state = 'ride'; t = 0; hum = 0; gone = 0; brake = null; scare = 1.5 + Math.random() * 1.2; stopped = isShop(seed); onRide(floor, seed); feel(1);
    say('lift-start', { force: 1 }, at);
    try {
      const it = await build(seed);
      if (mine !== turn) { it?.leave?.(); return; }
      next = it;
    } catch (e) { console.error(e); if (mine === turn) next = 'here'; }   // the same floor again is better than a lift that never opens
  }
  async function land() {
    const it = next, mine = turn; next = null; state = 'landing'; feel(0.8);
    if (it !== 'here') await arrive(it);
    if (mine !== turn) return;
    show(); lift.call(false); lift.ride?.(null); lift.shine?.(1);
    say('lift-bell', { force: 1 }, at);
    onFloor(floor);
    move('opening');
  }
  const journey = {
    get there() { return !!lift; }, get floor() { return floor; }, get high() { return !!lift?.high; }, get state() { return state; },
    get open() { return called && (state === 'open' || state === 'opening'); },
    get busy() { return !!lift && (called || state === 'ride' || state === 'landing'); },
    get out() { return !!lift && people().some(p => !lift.inside(p.position) && !lift.between(p.position)); },   // somebody left the cabin
    get riding() { return state === 'ride' || state === 'landing'; },
    // Another place around the player. Zombies look for their ways while the doors are open, so whoever calls this does it before enemies.enter()
    begin(place) {
      lift?.ride?.(null); lift = place.made?.lift ?? null; number = place.made?.number ?? null;
      if (!lift) { state = 'none'; called = false; turn++; return; }
      set(state === 'landing' ? 0 : 1);
    },
    // For the time of f() the doors are open for whoever looks for ways
    opened(f) { if (!lift) return f(); const was = k; set(1); f(); set(was); },
    // A new game: the player stands in the lift. ride = to a floor that nobody has seen yet, otherwise the doors only open
    start(go) {
      turn++; floor = 1; called = stopped = false; next = null;
      if (!lift) return;
      set(0); number.show('1'); lift.call(false); lift.ride?.(null);
      if (go) ride(); else { state = 'shut'; t = 0; move('opening'); }
    },
    // Up at once, whoever stands where: to the floor `n` that is made from `seed`, which is what onRide(n, seed) said to somebody else
    go(n, seed) { if (!lift) return; floor = n; called = false; next = null; set(0); ride(seed); },
    // This player comes to others who are on the floor `n` already
    land(n, at = 0) { floor = n; stopped = isShop(at); if (lift) show(); },
    // Before a game it only stands there, open
    rest() { turn++; called = false; next = null; if (lift) { set(1); state = 'none'; lift.call(false); lift.ride?.(null); lift.shine?.(1); } },
    // The boss is dead: up
    call() { if (!lift) return; called = true; asked = 0; lift.call(true); say('lift-bell', { force: 1 }, at); move('opening'); },
    update(dt) {
      if (!lift || state === 'none') return;
      t += dt; if (called && (!stopped || inside())) asked += dt;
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
        if (called) { if (led()) return; called = false; const at = stop(); if (at) ride(at); else { floor++; ride(); } } else move('shut');
      } else if (state === 'ride') {
        // The number changes on the way and the cabin hums
        if ((hum -= dt) < 0) { hum = 0.9; say('lift-hum', { force: min(1, t) }, at); feel(0.12); }
        number.show(t % 0.5 < 0.25 ? '↑' : stopped ? '$' : String(floor));
        // What goes by behind the windows of the doors. When the next floor is ready it stops just where a floor of the shaft is
        if (next && !brake && t > RIDE - BRAKE) brake = { from: gone, at: t, to: STOREY * Math.ceil((gone + 0.4 * SPEED * BRAKE) / STOREY) };
        if (brake) { const q = min(1, (t - brake.at) / BRAKE), way = brake.to - brake.from, v = SPEED * BRAKE; gone = brake.from + v * q * (1 - q) ** 2 + way * q * q * (3 - 2 * q); } else gone += dt * SPEED * min(1, t / SOFT);
        lift.ride?.(gone, floor === 1 && !stopped, brake?.to);
        // Once on the way it jerks and the light goes out for a moment
        const dark = t - scare;
        if (dark >= 0 && dark - dt < 0) { say('lift-start', { force: 0.7 }, at); feel(1.3); }
        lift.shine?.(dark > 0 && dark < 0.34 ? 0.02 : dark > 0 && dark < 1.1 ? (sin(dark * 61) + sin(dark * 37) > 0 ? 0.9 : 0.12) : 0.94 + 0.06 * sin(t * 2 * PI * 7));
        if (brake && t >= brake.at + BRAKE) land();
      }
    }
  };
  return journey;
}
