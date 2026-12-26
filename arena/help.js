// Somebody on the ground is got up: whoever stands next to them goes down on a knee, puts the free hand on them and takes them by the arm when they rise. Nothing of it goes over the network, every game sees who is near whom.
//   const help = createHelp(stage, shooter);  every picture, before the weapons move: help.update(dt, me, others)   me and others = { person, one: the puppet, shooter, down }
// Only the own knees are bent here, others say it by themselves. Walking, shooting and aiming go first, the hand and the knee come back when there is time again
import { RISES } from './waves.js';

const LIFTS = 0.8, STILL = 0.35, SLOW = 0.4, PRESS = 0.018, BEAT = 5.2, { hypot, abs, sin, max } = Math;   // s the hand goes up with them, s without moving before the knee bends, m/s that count as standing, m and rad/s the hand presses
// Where the hand goes: the chest, unless something else is this much nearer (m), and how high over the joint it lies. Whoever rises is held by the chest or an arm
const PLACES = { chest: [0, 0.12], arm_L: [0.2, 0.07], arm_R: [0.2, 0.07], fore_L: [0.25, 0.06], fore_R: [0.25, 0.06], shin_L: [0.4, 0.08], shin_R: [0.4, 0.08] };
export function placeOn(parts, p, rises = false) {
  let best = 'chest', least = Infinity;
  for (const [id, [more]] of Object.entries(PLACES)) {
    if (rises && id.startsWith('shin')) continue;
    const d = hypot(parts[id].x - p.x, parts[id].z - p.z) + more;
    if (d < least) { best = id; least = d; }
  }
  return best;
}
const BUSY = ['fire', 'aim', 'run', 'up', 'down', 'left', 'right', 'jump'];

// Whom somebody at p helps: the nearest one who lies there, or who has just been got up by them
export function whomHelps(p, all, last = null) {
  let near = null, least = RISES.near;
  for (const o of all) {
    if (!o.down) continue;
    const q = o.person.position, d = hypot(q.x - p.x, q.z - p.z);
    if (d < least && abs(q.y - p.y) < 1.5) { near = o; least = d; }
  }
  return near ?? all.find(o => o.person === last && o.person.tumble?.wakes) ?? null;
}

export function createHelp(stage, shooter) {
  const hands = new Map();   // by persons who help: { whom, on: a key of PLACES, t: s it goes on, lifts: s since that one rises, at: what the weapon is told, see `tends` in range/shooter.js }
  let still = 0, knees = false, refused = false;
  function reach(dt, { person, shooter, down }, all) {
    const h = hands.get(person), one = down || person.tumble ? null : whomHelps(person.position, all.filter(o => o.person !== person), h?.whom);
    const lifts = one && !one.down ? (h?.lifts ?? 0) + dt : 0;
    if (!one || lifts > LIFTS) { hands.delete(person); shooter.tends = null; return null; }
    const p = person.position, { parts } = one.one, next = h?.whom === one.person ? h : { whom: one.person, on: placeOn(parts, p), t: 0, lifts: 0, at: { tends: true } };
    if (lifts && !next.lifts) next.on = placeOn(parts, p, true);
    next.lifts = lifts; next.t += dt;
    const { x, y, z } = parts[next.on], far = hypot(x - p.x, z - p.z) || 1;
    Object.assign(next.at, { x, y: y + PLACES[next.on][1] - (one.down ? PRESS * max(0, sin(next.t * BEAT)) : 0), z, dx: (x - p.x) / far, dz: (z - p.z) / far });
    hands.set(person, next); shooter.tends = next.at;
    return one;
  }
  return {
    update(dt, me, others) {
      const all = [me, ...others], { person } = stage;
      for (const who of hands.keys()) if (!all.some(o => o.person === who)) hands.delete(who);
      const mine = reach(dt, me, all);
      for (const o of others) reach(dt, o, all);
      // The own knee. The key of crouching gets up for the rest of this help
      still = person.speed < SLOW && !BUSY.some(k => stage.input.down(k)) && !person.held && !person.airborne ? still + dt : 0;
      if (knees && !person.crouching) { knees = false; refused = still > 0; }
      if (!mine) refused = false;
      const kneels = !!mine?.down && still > STILL && !refused;
      if (kneels && !knees && !person.crouching && !person.lying && !person.striking) person.crouching = knees = true;
      else if (knees && (!mine?.down || !still)) person.crouching = knees = false;
    }
  };
}
