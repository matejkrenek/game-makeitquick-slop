// With three in a match: whom somebody on the computer fights now. Whoever it sees and is the nearest, but it does not turn from one to the other all the time. No three.js, runs in Node.
//   const aims = createAims(ground.sight); aims.pick(dt, me, others) = one of the others or null when none of them stands; aims.now, aims.reset(); aims.move(ground.sight) = another map
// me = { x, z, eye, yaw }, others = [{ x, z, eye, chest, down }], always the same objects
import { clear, round } from './brain.js';

const EVERY = 0.12, SIDE = 1.15, FEELS = 2.5, NEARER = 0.6, LOST = 0.7;   // s between two looks, rad to each side it sees, m from which it knows about everybody, how much nearer another one has to be, s without seeing the one it fights before it takes another

export function createAims(sight, random = Math.random) {
  let now = null, wait = 0, lost = 0;
  const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const sees = (me, o) => {
    const eyes = [me.x, me.eye, me.z], d = far(me, o);
    return (d < FEELS || Math.abs(round(Math.atan2(me.x - o.x, me.z - o.z) - me.yaw)) < SIDE) && (clear(eyes, [o.x, o.eye, o.z], sight) || clear(eyes, [o.x, o.chest, o.z], sight));
  };
  return {
    get now() { return now; },
    reset() { now = null; wait = EVERY * random(); lost = 0; },
    move(boxes) { sight = boxes; now = null; },
    pick(dt, me, others) {
      if (now?.down) now = null;
      if ((wait -= dt) > 0 && now) return now;
      const since = EVERY - wait;
      wait = EVERY;
      const up = others.filter(o => !o.down);
      if (!up.length) return now = null;
      const seen = up.filter(o => sees(me, o)).sort((a, b) => far(me, a) - far(me, b)), [best] = seen;
      lost = seen.includes(now) ? 0 : lost + since;
      if (!now) now = best ?? up[Math.floor(random() * up.length)];
      else if (best && best !== now && (lost ? lost > LOST : far(me, best) < far(me, now) * NEARER)) { now = best; lost = 0; }
      return now;
    }
  };
}
