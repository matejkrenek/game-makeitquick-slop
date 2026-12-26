// A zombie that has caught somebody: it holds them, bites, and when nobody gets it off in time it pulls them down on the back. Numbers are GRIP in waves.js. No three.js here, runs in Node too.
//   const hold = createHold({ person, live, preys, blocked, tell, hurt, onHold, onDown });  in every frame hold.update(dt), then for each zombie hold.step(one, dt) = true: it holds somebody and does nothing else
// Who is caught decides it in the own game and the others are told ('grip' in party.js), so in every game one.data.holds = null or { who: the person, mine: it is this player, t: s since it began, next: s when it bites, pulls }.
// It ends when the zombie is struck away, falls, dies or has no arms left, so whatever does that needs no word here. one.hold = 0 to 1 is for how it looks
import { GRIP } from './waves.js';

const { hypot, atan2, min, exp, PI, sin } = Math;
const turnTo = (a, b) => { const d = b - a; return d - Math.round(d / (2 * PI)) * 2 * PI; };
const armsOf = one => ['L', 'R'].filter(s => !one.gone.has('fore_' + s) && !one.gone.has('arm_' + s)).length;
// Whether somebody stands so that they can be caught or thrown over. Who jumps, slides, dodges or lies there cannot
export const stands = p => !(p.airborne || p.sliding || p.dodging || p.stunting || p.vault || p.climbing || p.wallrun || p.tumble || p.lying || p.thrown || p.focus || p.led);

// live = the zombies, preys() = persons who may be caught, blocked(x, z, y) = something is there, tell(net, on) = the others should know, hurt(share, one) = harm to this player, share of its strike,
// strike(one, 'bite' or 'pull') = it begins to do that and calls lands() when it is there, onHold(one or null) = this player is caught, or free again, onDown(one, x, z) = pulled down that way, led() = somebody else moves them
export function createHold({ person, live, preys, blocked = () => false, tell = () => {}, hurt, strike, onHold = () => {}, onDown = () => {}, led = () => false }) {
  let mine = null, rest = 0;   // the one that holds this player, s before the next one may

  function put(one, who, own) { one.data.holds = { who, mine: own, t: 0, next: GRIP.first, pulls: false }; one.data.charge = null; }
  function drop(one, say = true) {
    const { holds } = one.data;
    one.data.holds = null; one.data.wait = Math.max(one.data.wait ?? 0, GRIP.after);
    if (!holds?.mine) return;
    mine = person.held = null; rest = GRIP.rest;
    if (say) tell(one.data.net, false);
    onHold(null);
  }
  const hold = {
    get one() { return mine; },
    get left() { return mine ? Math.max(0, GRIP.lasts - mine.data.holds.t) : 0; },
    get rests() { return rest > 0; }, rested() { rest = GRIP.rest; },   // after a hold or a fall there is a while without another one
    // Its hands have reached this player: true = it holds on
    take(one) {
      if (mine || rest > 0 || one.data.holds || !armsOf(one) || Math.abs(person.position.y - one.position.y) > GRIP.high || !stands(person)) return false;
      put(one, person, true); mine = one;
      person.held = { x: one.position.x, z: one.position.z, vx: 0, vz: 0 };
      tell(one.data.net, true); onHold(one);
      return true;
    },
    // Somebody else was caught or is free, as their game says. who = null: nobody
    others(one, who) { if (one.data.holds?.mine) return; if (who) put(one, who, false); else if (one.data.holds) drop(one); },
    // Off with it, throws = m/s it flies in the direction `way`. false = it did not hold this player
    free(one = mine, { way = null, throws = 0 } = {}) {
      if (!one || one !== mine) return false;
      drop(one);
      if (way && throws) { one.vx = way.x * throws; one.vz = way.z * throws; one.data.thrown = GRIP.stun; }
      return true;
    },
    clear() { if (mine) drop(mine, false); rest = 0; },
    update(dt) { rest -= dt; if (mine && !live.includes(mine)) drop(mine); },
    step(one, dt) {
      const d = one.data, h = d.holds;
      one.hold = (one.hold ?? 0) + ((h ? 1 : 0) - (one.hold ?? 0)) * (1 - exp(-dt * 9));
      if (!h) return false;
      const at = one.position, p = h.who.position, dx = at.x - p.x, dz = at.z - p.z, far = hypot(dx, dz) || 1e-6;
      h.t += dt;
      if (d.thrown > 0 || one.down || d.calm || !armsOf(one) || !preys().includes(h.who) || h.t > GRIP.lasts + GRIP.late || h.t > 0.6 && far > GRIP.far || h.mine && (person.tumble || person.airborne && h.t > 0.3)) { drop(one); return false; }
      if (h.mine) { const sway = sin(h.t * 4.2) * GRIP.drags; Object.assign(person.held, { x: at.x, z: at.z, vx: -dz / far * sway, vz: dx / far * sway }); }
      if (!one.striking && !h.pulls) { if (h.t > GRIP.lasts) { h.pulls = true; strike(one, 'pull'); } else if (h.t > h.next) { h.next = h.t + GRIP.every; strike(one, 'bite'); } }
      one.reach = 1;
      if (led()) return true;
      // It hangs on whoever it holds, breast to breast
      const near = GRIP.near * one.scale, vx = (p.x + dx / far * near - at.x) * 9, vz = (p.z + dz / far * near - at.z) * 9, k = min(1, 3.2 / (hypot(vx, vz) || 1));
      if (blocked(at.x + vx * k * dt, at.z + vz * k * dt, at.y)) one.move(0, 0, dt); else one.move(vx * k, vz * k, dt);
      one.yaw += turnTo(one.yaw, atan2(dx, dz)) * (1 - exp(-dt * 12));
      one.look = 0;
      return true;
    },
    // A bite or the pull has reached. Only who is held here is hurt here
    lands(one, what) {
      const { holds: h } = one.data;
      if (!h?.mine) return;
      if (what === 'bite') { hurt(GRIP.bite, one); return; }
      const dx = person.position.x - one.position.x, dz = person.position.z - one.position.z, far = hypot(dx, dz) || 1;
      drop(one);
      onDown(one, dx / far, dz / far);
      hurt(GRIP.falls, one);
    }
  };
  return hold;
}
